import { expect, test, type Page } from '@playwright/test';
import QRCode from 'qrcode';
import { createPaper, longText, TOPICS, unlock, useFewerRounds, write } from './helpers';

test.beforeEach(async ({ context }) => {
	await context.addInitScript(useFewerRounds);
});

const SEVERAL = { ...TOPICS, Computer: longText(2500) };

async function codesOf(page: Page, topics: Record<string, string>): Promise<string[]> {
	await page.goto('about:blank');
	await write(page, topics);
	return (await createPaper(page)).codes;
}
const photoOf = async (
	code: string
): Promise<{ name: string; mimeType: string; buffer: Buffer }> => ({
	name: 'photo.png',
	mimeType: 'image/png',
	buffer: await QRCode.toBuffer(`https://x.example/#${code}`, { scale: 6 })
});
const storedKeys = (page: Page): Promise<string[]> =>
	page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith('digital-bequest')));
/** Runs in the page: it is the next day there. */
const aDayLater = (): void => {
	const now = Date.now;
	Date.now = () => now() + 25 * 60 * 60 * 1000;
};
const otherPaper = (page: Page): ReturnType<Page['getByRole']> =>
	page.getByRole('button', { name: /^Notizen von einem älteren Blatt/ });

test('expired codes are removed from the device, whatever page is opened', async ({
	page,
	context
}) => {
	const [code] = await codesOf(page, TOPICS);
	for (const address of ['./', './?c=nonsense', '#open=']) {
		const reader = await context.newPage();
		await reader.goto(`./#${code}`);
		await expect(reader).toHaveURL(/#open=/);
		const again = reader.url();
		await reader.goto('./?locale');
		// Codes that are still fresh stay.
		expect(await storedKeys(reader)).not.toEqual([]);

		await reader.addInitScript(aDayLater);
		await reader.goto('about:blank');
		await reader.goto(address === '#open=' ? again : address);
		await expect(reader.getByRole('navigation', { name: 'Sprache' })).toBeVisible();
		if (address === '#open=')
			await expect(reader.getByText('nicht mehr gespeichert')).toBeVisible();
		expect(await storedKeys(reader)).toEqual([]);
		await reader.close();
	}
});

test('open notes stay when their codes expire, and go when they are removed', async ({
	page,
	context
}) => {
	const [code] = await codesOf(page, TOPICS);
	const reader = await context.newPage();
	await reader.goto(`./#${code}`);
	await unlock(reader);
	await expect(reader.getByText('0 von 3 erledigt.')).toBeVisible();

	const later = await context.newPage();
	await later.addInitScript(aDayLater);
	await later.goto('./');
	await expect.poll(() => storedKeys(later)).toEqual([]);
	// Whatever the other page hears about it would have arrived by now.
	await reader.waitForTimeout(500);
	await expect(reader.getByText('0 von 3 erledigt.')).toBeVisible();

	const remover = await context.newPage();
	await remover.goto(`./#${code}`);
	await unlock(remover);
	await remover.getByRole('button', { name: /Notizen von diesem Gerät entfernen/ }).click();
	await expect(reader.getByText('nicht mehr gespeichert')).toBeVisible();
	await expect.poll(() => storedKeys(reader)).toEqual([]);
});

test('a page that is open for more than a day keeps what it has collected', async ({ page }) => {
	const codes = await codesOf(page, SEVERAL);
	await page.goto('about:blank');
	await page.goto(`./#${codes[0]}`);
	await expect(page.getByText('1 von 4 Codes gescannt')).toBeVisible();
	await page.evaluate(aDayLater);
	await page.locator('input[type=file]').setInputFiles(await photoOf(codes[1]!));
	await expect(page.getByText('2 von 4 Codes gescannt')).toBeVisible();
	// The expired one must not take the new one with it at the next start.
	expect(await storedKeys(page)).toEqual([expect.stringContaining(codes[1]!)]);
});

for (const refused of ['everything', 'writing'])
	test(`a browser that stores nothing says how to collect the codes: ${refused}`, async ({
		page,
		browser,
		baseURL
	}) => {
		const codes = await codesOf(page, SEVERAL);
		const other = await codesOf(page, TOPICS);
		const context = await browser.newContext({ locale: 'de-DE', baseURL });
		await context.addInitScript(useFewerRounds);
		await context.addInitScript((what) => {
			const refuse = (): never => {
				throw new DOMException('denied', 'SecurityError');
			};
			if (what === 'everything') Object.defineProperty(window, 'localStorage', { get: refuse });
			else Storage.prototype.setItem = refuse;
		}, refused);
		const reader = await context.newPage();
		await reader.goto(`./#${codes[0]}`);
		await expect(reader.getByText('merkt sich die Codes nicht')).toBeVisible();
		// No camera here, but the way over the phone's own camera would lead nowhere.
		await expect(reader.getByText('Die Kamera lässt sich hier nicht benutzen')).toBeVisible();
		await expect(reader.getByText('Sie werden auf dieser Seite gesammelt')).toHaveCount(0);
		for (const code of codes.slice(1))
			await reader.locator('input[type=file]').setInputFiles(await photoOf(code));
		await unlock(reader);
		await expect(reader.getByText('0 von 4 erledigt.')).toBeVisible();

		// Another paper can be opened all the same.
		await reader.goto('about:blank');
		await reader.goto(`./#${codes[0]}`);
		await reader.locator('input[type=file]').setInputFiles(await photoOf(other[0]!));
		await otherPaper(reader).click();
		await unlock(reader);
		await expect(reader.getByText('0 von 3 erledigt.')).toBeVisible();
		await context.close();
	});

test('a browser that stores the codes does not claim otherwise', async ({ page }) => {
	const codes = await codesOf(page, SEVERAL);
	await page.goto('about:blank');
	await page.goto(`./#${codes[0]}`);
	await expect(page.getByText('1 von 4 Codes gescannt')).toBeVisible();
	await expect(page.getByText('merkt sich die Codes nicht')).toHaveCount(0);
});

test('codes that arrive in several tabs at the same moment are all kept', async ({
	page,
	browser,
	baseURL
}) => {
	const codes = await codesOf(page, { ...TOPICS, Computer: longText(4500) });
	for (let round = 0; round < 3; round++) {
		const context = await browser.newContext({ locale: 'de-DE', baseURL });
		const tabs = await Promise.all(codes.map(() => context.newPage()));
		await Promise.all(tabs.map((tab, position) => tab.goto(`./#${codes[position]}`)));
		// Every tab hears about the codes of the others and goes on by itself.
		for (const tab of tabs) await expect(tab.getByLabel('Passwort', { exact: true })).toBeVisible();
		await context.close();
	}
});

test('another paper can be chosen as soon as one of its codes is there', async ({
	page,
	context
}) => {
	const codes = await codesOf(page, SEVERAL);
	const other = await codesOf(page, TOPICS);
	for (const how of ['photo', 'tab']) {
		const reader = await context.newPage();
		await reader.goto('./');
		await reader.evaluate(() => localStorage.clear());
		await reader.goto('about:blank');
		await reader.goto(`./#${codes[0]}`);
		await expect(reader.getByText('1 von 4 Codes gescannt')).toBeVisible();
		await expect(otherPaper(reader)).toHaveCount(0);
		if (how === 'photo') {
			await reader.locator('input[type=file]').setInputFiles(await photoOf(other[0]!));
			await expect(reader.getByText('gehört zu anderen Notizen')).toBeVisible();
		} else await (await context.newPage()).goto(`./#${other[0]}`);
		await expect(otherPaper(reader)).toHaveCount(1);
		await expect(reader.getByText('1 von 4 Codes gescannt')).toBeVisible();

		await otherPaper(reader).click();
		await unlock(reader);
		await expect(reader.getByText('0 von 3 erledigt.')).toBeVisible();
		expect(reader.url()).not.toContain(other[0]);
		// Removing the notes removes the other paper as well.
		await reader.getByRole('button', { name: /Notizen von diesem Gerät entfernen/ }).click();
		await expect.poll(() => storedKeys(reader)).toEqual([]);
		await reader.close();
	}
});

test('codes in the shared entry of the first days are taken over', async ({ page }) => {
	const codes = await codesOf(page, SEVERAL);
	const letterId = Buffer.from(codes[0]!, 'base64url').subarray(1, 17).toString('base64url');
	await page.evaluate(
		(letters) => localStorage.setItem('digital-bequest:collected', JSON.stringify(letters)),
		{ [letterId]: { savedAt: Date.now(), codes: codes.slice(0, 3) } }
	);
	await page.goto('about:blank');
	await page.goto(`./#open=${letterId}`);
	await expect(page.getByText('3 von 4 Codes gescannt')).toBeVisible();
	expect(await storedKeys(page)).not.toContain('digital-bequest:collected');
});
