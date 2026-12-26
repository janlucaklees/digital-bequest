import { expect, test, type Page } from '@playwright/test';
import {
	createPaper,
	fillTopic,
	PASSWORD,
	readPaper,
	TOPICS,
	unlock,
	useFewerRounds,
	write
} from './helpers';
import version1 from './papers/version-1.json' with { type: 'json' };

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

test('every space of the notes is kept', async ({ page }) => {
	const text = '  PIN:  1234 \nPasswort: secret ';
	await write(page, { Passwortmanager: text });
	const { codes, editLink } = await createPaper(page);

	await page.goto('about:blank');
	await page.goto(editLink);
	await unlock(page);
	await page.getByRole('button', { name: /^Passwortmanager/ }).click();
	await expect(page.getByLabel('In deinen Worten')).toHaveValue(text);

	await page.goto('about:blank');
	await page.goto(`./#${codes[0]}`);
	await unlock(page);
	await page.getByRole('button', { name: 'Alles als einen Text zeigen' }).click();
	expect(await page.locator('pre').textContent()).toBe(`Passwortmanager\n${text}`);
});

test('a suggestion does not cut off what is already written', async ({ page }) => {
	await page.goto('./');
	const field = page.getByLabel('In deinen Worten');
	const suggestion = page.getByRole('button', { name: 'Bitwarden' });
	await fillTopic(page, 'Passwortmanager', 'Passwort: secret ');
	await suggestion.click();
	await expect(field).toHaveValue(/^Passwort: secret \nIch benutze Bitwarden/);
	// Lines that are already there are used, and spaces alone are no text.
	await field.fill('Passwort: secret\n');
	await suggestion.click();
	await expect(field).toHaveValue(/^Passwort: secret\nIch benutze Bitwarden/);
	await field.fill(' \n');
	await suggestion.click();
	await expect(field).toHaveValue(/^Ich benutze Bitwarden/);
});

test('an old paper that is changed keeps its spaces too', async ({ page }) => {
	const { address, password } = version1.find((paper) => paper.password)!;
	await page.goto(`./${address}`);
	await unlock(page, password);
	const old = (await page.locator('pre').textContent())!;
	await page.getByRole('button', { name: /Dieses Blatt ändern/ }).click();
	await fillTopic(page, 'Alles andere', `${old} `);
	await page.getByLabel('Passwort', { exact: true }).fill(PASSWORD);
	await page.getByLabel('Passwort wiederholen').fill(PASSWORD);
	const { codes } = await createPaper(page);
	await page.goto('about:blank');
	await page.goto(`./#${codes[0]}`);
	await unlock(page);
	await page.getByRole('button', { name: 'Alles als einen Text zeigen' }).click();
	expect(await page.locator('pre').textContent()).toBe(`Alles andere\n${old} `);
});

test('a space around a value is named and can be copied too', async ({ page }) => {
	await page.addInitScript(() => {
		const copied: string[] = [];
		const clipboard = { writeText: (text: string) => Promise.resolve(void copied.push(text)) };
		Object.defineProperty(navigator, 'clipboard', { value: clipboard });
		Object.assign(window, { copied });
	});
	const lastCopied = (): Promise<string | undefined> =>
		page.evaluate(() => (window as unknown as { copied: string[] }).copied.at(-1));
	await write(page, { Handy: 'PIN:  1234\nPasswort: maple \nOrt: Schublade' });
	const { codes } = await createPaper(page);
	await page.goto('about:blank');
	await page.goto(`./#${codes[0]}`);
	await unlock(page);

	const exact = page.getByRole('button', { name: /^Mit Leerzeichen kopieren/ });
	await expect(exact).toHaveCount(2);
	await expect(page.getByText('Vor diesem Wert steht noch ein Leerzeichen.')).toHaveCount(1);
	await expect(page.getByText('Nach diesem Wert steht noch ein Leerzeichen.')).toHaveCount(1);

	await page.getByRole('button', { name: 'Kopieren: Passwort', exact: true }).click();
	expect(await lastCopied()).toBe('maple');
	await exact.last().click();
	expect(await lastCopied()).toBe('maple ');
	await exact.first().click();
	expect(await lastCopied()).toBe(' 1234');
	await page.getByRole('button', { name: 'Kopieren: Ort', exact: true }).click();
	expect(await lastCopied()).toBe('Schublade');
});

test('changing a paper brings back the letter that was printed', async ({ page }) => {
	await page.goto('./');
	await fillTopic(page, 'Handy', 'PIN: 1');
	await page.getByLabel('Passwort', { exact: true }).fill(PASSWORD);
	await page.getByLabel('Passwort wiederholen').fill(PASSWORD);
	// Until then the suggested letter follows the language.
	const german = await page.getByLabel('Dein Brief', { exact: true }).inputValue();
	await page.getByRole('button', { name: 'English' }).click();
	const letter = page.getByLabel('Your letter', { exact: true });
	await expect(letter).not.toHaveValue(german);
	const printed = await letter.inputValue();
	const download = page.waitForEvent('download');
	await page.getByRole('button', { name: 'Create the PDF' }).click();
	const { editLink } = await readPaper(await (await download).path());

	await page.getByRole('button', { name: 'Deutsch' }).click();
	await expect(page.getByLabel('Dein Brief', { exact: true })).toHaveValue(german);
	await page.goto('about:blank');
	await page.goto(editLink);
	await unlock(page);
	await expect(page.getByLabel('Dein Brief', { exact: true })).toHaveValue(printed);
});

test('a paper that would not bring everything back is never handed out', async ({ page }) => {
	// No input leads there today, so this gives the app a mistake: two topics with one name. Their notes
	// open, but both under the same topic.
	await page.route(/\/assets\/.*\.js$/, async (route) => {
		const response = await route.fetch();
		await route.fulfill({
			response,
			body: (await response.text()).replaceAll(/(["'`])Handy\1/g, '$1Computer$1')
		});
	});
	await page.goto('./');
	const topics = page.getByRole('button', { name: /^Computer/ });
	await expect(topics).toHaveCount(2);
	for (const topic of await topics.all()) {
		await topic.click();
		await page.getByLabel('In deinen Worten').fill('PIN: 1234');
	}
	await page.getByLabel('Passwort', { exact: true }).fill(PASSWORD);
	await page.getByLabel('Passwort wiederholen').fill(PASSWORD);
	let downloads = 0;
	page.on('download', () => downloads++);
	await page.getByRole('button', { name: 'PDF erstellen' }).click();
	await expect(page.getByText('Das PDF konnte nicht erstellt werden')).toBeVisible();
	expect(downloads).toBe(0);
});
