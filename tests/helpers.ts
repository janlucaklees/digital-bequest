import { expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import QRCode from 'qrcode';

export const PASSWORD = 'apfel lampe küste drei wolke';
export const LETTER = 'Liebe Kim, bitte scann das hier.';
export const TOPICS = {
	Handy: 'Schwarzes Pixel 8.\nPIN: 482915\nDer Fingerabdruck geht nicht.',
	Passwortmanager: 'Passwort: seven-quiet-otters-paint',
	Beerdigung: 'Keine große Feier. 猫の写真 🐈'
};

// Text that hardly shrinks when packed, so it needs several codes.
export function longText(length: number): string {
	let state = 7;
	let text = '';
	while (text.length < length) {
		state = (state * 48271) % 2147483647;
		text += state.toString(36) + ' ';
	}
	return text.slice(0, length).trim();
}

export async function fillTopic(page: Page, name: string, text: string): Promise<void> {
	await page.getByRole('button', { name: new RegExp(`^${name}`) }).click();
	await page.getByLabel('In deinen Worten').fill(text);
}

export async function write(page: Page, topics: Record<string, string>): Promise<void> {
	await page.goto('./');
	for (const [name, text] of Object.entries(topics)) await fillTopic(page, name, text);
	await page.getByLabel('Dein Brief', { exact: true }).fill(LETTER);
	await page.getByLabel('Passwort', { exact: true }).fill(PASSWORD);
	await page.getByLabel('Passwort wiederholen').fill(PASSWORD);
}

export type Paper = { codes: string[]; editLink: string };

export async function readPaper(file: string): Promise<Paper> {
	const address = /\/URI \((.*?)\)/.exec(await readFile(file, 'latin1'))?.[1];
	if (!address) throw new Error('no link in the PDF');
	const fragment = address.split('#')[1]!;
	return { codes: fragment.replace('edit.', '').split('.'), editLink: `./#${fragment}` };
}

/** Creates the PDF and reads the codes from its link. */
export async function createPaper(page: Page, saveAs?: string): Promise<Paper> {
	const download = page.waitForEvent('download');
	await page.getByRole('button', { name: 'PDF erstellen' }).click();
	const finished = await download;
	if (saveAs) await finished.saveAs(saveAs);
	return readPaper(await finished.path());
}

/** The codes of a new paper with these topics. */
export async function codesOf(page: Page, topics: Record<string, string>): Promise<string[]> {
	await page.goto('about:blank');
	await write(page, topics);
	return (await createPaper(page)).codes;
}
/** A photo of this code. */
export const photoOf = async (
	code: string
): Promise<{ name: string; mimeType: string; buffer: Buffer }> => ({
	name: 'photo.png',
	mimeType: 'image/png',
	buffer: await QRCode.toBuffer(`https://x.example/#${code}`, { scale: 6 })
});

export async function unlock(page: Page, password = PASSWORD): Promise<void> {
	await page.getByLabel('Passwort', { exact: true }).fill(password);
	await page.getByRole('button', { name: /^(Notizen öffnen|Weiter)$/ }).click();
}

export const expectNoSidewaysScrolling = async (page: Page): Promise<void> =>
	expect(
		await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
	).toBeLessThanOrEqual(0);

/** Runs in the page: makes deriving the key a thousand times faster. */
export function useFewerRounds(): void {
	// Not there on the empty page between two addresses.
	if (!isSecureContext) return;
	const derive = crypto.subtle.deriveKey.bind(crypto.subtle) as (
		algorithm: Pbkdf2Params,
		...rest: unknown[]
	) => Promise<CryptoKey>;
	crypto.subtle.deriveKey = ((algorithm: Pbkdf2Params, ...rest: unknown[]) =>
		derive(
			{ ...algorithm, iterations: algorithm.iterations / 1000 },
			...rest
		)) as typeof crypto.subtle.deriveKey;
}

// The real number of rounds takes some seconds, on a busy machine a multiple of that.
export const OPENING = { timeout: 50_000 };
