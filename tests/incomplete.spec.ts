import { expect, test, type Page } from '@playwright/test';
import { codesOf, longText, photoOf, TOPICS, unlock, useFewerRounds } from './helpers';

const COMPUTER = longText(2500);
const SEVERAL = { ...TOPICS, Computer: COMPUTER };
const NOTE = '[Hinweis der App: ';

test.beforeEach(async ({ context }) => {
	await context.addInitScript(useFewerRounds);
});

async function openOnly(page: Page, codes: string[]): Promise<void> {
	await page.goto('./');
	await page.evaluate(() => localStorage.clear());
	await page.goto('about:blank');
	await page.goto(`./#${codes.join('.')}`);
}
async function readAsOneText(page: Page): Promise<string> {
	await page.getByRole('button', { name: 'Alles als einen Text zeigen' }).click();
	return (await page.locator('pre').textContent())!;
}

// The codes hold: funeral and phone (1), computer (2, 3 and 4), password manager (4). Without the first
// one nothing is known about what it held, so only the note at the top is left.
test('the text to pass on says itself that parts are missing', async ({ page }) => {
	const codes = await codesOf(page, SEVERAL);
	expect(codes).toHaveLength(4);
	for (const missing of [1, 2, 3, 4]) {
		await openOnly(
			page,
			codes.filter((_, position) => position + 1 !== missing)
		);
		await page.getByRole('button', { name: 'Ohne die fehlenden Codes weiter' }).click();
		await unlock(page);
		const text = await readAsOneText(page);
		expect(text.startsWith(`${NOTE}Diese Notizen sind nicht vollständig`)).toBe(true);
		expect(text).not.toContain('…');
		const lines = text.split('\n').slice(1);
		const notes = lines.filter((line) => line.startsWith(NOTE)).map((line) => line.slice(18, 38));
		expect(notes).toEqual(
			{
				1: [],
				2: ['Hier kann noch etwas', 'Hier fehlt ein Teil,'],
				3: ['Hier fehlt ein Teil,'],
				4: ['Hier kann noch etwas']
			}[missing]
		);
		// The end of the last topic that is there, not the beginning of another one.
		if (missing === 4) expect(lines.at(-1)).toContain('Hier kann noch etwas fehlen');
	}
});

test('a step says that its end may be missing', async ({ page }) => {
	const codes = await codesOf(page, SEVERAL);
	await openOnly(page, codes.slice(0, 1));
	await page.getByRole('button', { name: 'Ohne die fehlenden Codes weiter' }).click();
	await unlock(page);
	await expect(page.getByText('Keine große Feier.')).toBeVisible();
	await expect(page.getByText('Hier kann noch etwas fehlen')).toHaveCount(0);
	await page.getByRole('button', { name: 'Erledigt, weiter' }).click();
	await expect(page.getByText('482915', { exact: true })).toBeVisible();
	await expect(page.getByText('Hier kann noch etwas fehlen')).toBeVisible();
});

test('complete notes carry no note of the app', async ({ page }) => {
	const codes = await codesOf(page, SEVERAL);
	await openOnly(page, codes);
	await unlock(page);
	const text = await readAsOneText(page);
	expect(text).not.toContain('Hinweis der App');
	expect(text).toBe(
		['Beerdigung', 'Handy', 'Computer', 'Passwortmanager']
			.map((title) => `${title}\n${SEVERAL[title as keyof typeof SEVERAL]}`)
			.join('\n\n')
	);
});

for (const count of [1, 4])
	test(`damaged codes can be scanned again: ${count}`, async ({ page }) => {
		const codes = await codesOf(page, count === 1 ? TOPICS : SEVERAL);
		expect(codes).toHaveLength(count);
		await openOnly(
			page,
			codes.map((code) => code.slice(0, -40))
		);
		const again = page.getByRole('button', { name: 'Das Papier noch einmal scannen' });
		await expect(page.getByLabel('Passwort', { exact: true })).toBeVisible();
		await expect(again).toHaveCount(0);
		await unlock(page);
		// The password comes first, because it is the usual reason.
		await expect(page.getByRole('alert')).toHaveText(/^Dieses Passwort passt nicht.*beschädigt/);
		await again.click();

		const progress = (found: number): string => `${found} von ${count} Codes gescannt`;
		await expect(page.getByText(progress(0))).toBeVisible();
		// Longer than the pause after which a complete collection goes on by itself.
		await page.waitForTimeout(1200);
		await expect(page.getByText(progress(0))).toBeVisible();
		for (const [position, code] of codes.entries()) {
			await page.locator('input[type=file]').setInputFiles(await photoOf(code));
			await expect(page.getByText(progress(position + 1))).toBeVisible();
		}
		await unlock(page);
		await expect(page.getByText(`0 von ${count === 1 ? 3 : 4} erledigt.`)).toBeVisible();
		await expect(page.getByText('fehlen Teile')).toHaveCount(0);
	});

test('scanning the same intact codes again leads back to the password', async ({ page }) => {
	const codes = await codesOf(page, TOPICS);
	await openOnly(page, codes);
	await unlock(page, 'ein falsches Passwort');
	await page.getByRole('button', { name: 'Das Papier noch einmal scannen' }).click();
	await page.locator('input[type=file]').setInputFiles(await photoOf(codes[0]!));
	await unlock(page);
	await expect(page.getByText('0 von 3 erledigt.')).toBeVisible();
});
