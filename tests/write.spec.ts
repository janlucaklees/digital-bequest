import { expect, test, type Page } from '@playwright/test';
import { createPaper, TOPICS, unlock, useFewerRounds, write } from './helpers';

test.beforeEach(async ({ context }) => {
	await context.addInitScript(useFewerRounds);
});

const askedBeforeClosing = (page: Page): Promise<boolean> =>
	page.evaluate(() => {
		const event = new Event('beforeunload', { cancelable: true });
		dispatchEvent(event);
		return event.defaultPrevented;
	});

test('printing the page instead of the PDF gives nothing away and says how to do it', async ({
	page,
	browserName
}) => {
	await write(page, TOPICS);
	await page.getByRole('button', { name: 'Passwort vorschlagen' }).click();
	const hint = page.getByText('Das ist noch nicht dein Blatt');
	const secret = page.getByLabel('In deinen Worten');
	const password = page.getByLabel('Passwort', { exact: true });
	const preview = page.getByRole('img', { name: /^Vorschau/ });
	await expect(hint).toBeHidden();
	await createPaper(page);

	await page.emulateMedia({ media: 'print' });
	await expect(hint).toBeVisible();
	await expect(hint).toContainText('„PDF erstellen“');
	for (const part of [secret, password, preview]) await expect(part).toBeHidden();
	expect((await page.locator('body').innerText()).trim()).toBe(await hint.innerText());
	// Only Chromium can print in a test. One page: nothing hidden leaves empty ones behind.
	if (browserName === 'chromium')
		expect((await page.pdf()).toString('latin1').match(/\/Type \/Page\b/g)).toHaveLength(1);

	await page.emulateMedia({ media: 'screen' });
	for (const part of [secret, password, preview]) await expect(part).toBeVisible();
});

test('the notes can still be printed by those who read them', async ({ page }) => {
	await write(page, TOPICS);
	const { codes } = await createPaper(page);
	await page.goto('about:blank');
	await page.goto(`./#${codes[0]}`);
	await unlock(page);
	await page.getByRole('button', { name: 'Alles als einen Text zeigen' }).click();
	await page.emulateMedia({ media: 'print' });
	await expect(page.locator('pre')).toBeVisible();
});

test('closing the page still asks after a PDF that may not have been saved', async ({
	browser,
	baseURL
}) => {
	const context = await browser.newContext({ acceptDownloads: false, locale: 'de-DE', baseURL });
	await context.addInitScript(useFewerRounds);
	const page = await context.newPage();
	await page.goto('./');
	expect(await askedBeforeClosing(page)).toBe(false);
	await write(page, TOPICS);
	const download = page.waitForEvent('download');
	await page.getByRole('button', { name: 'PDF erstellen' }).click();
	expect(await (await download).failure()).not.toBeNull();
	await expect(page.getByText('Dein PDF ist fertig.')).toBeVisible();
	expect(await askedBeforeClosing(page)).toBe(true);
	await page.getByRole('button', { name: 'PDF noch einmal speichern' }).click();
	expect(await askedBeforeClosing(page)).toBe(true);
	await context.close();
});
