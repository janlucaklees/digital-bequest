import { expect, test } from '@playwright/test';
import { unlock } from './helpers';
import version1Passwords from './papers/version-1-passwords.json' with { type: 'json' };
import version1Cases from './papers/version-1.json' with { type: 'json' };
import version2LongTopic from './papers/version-2-long-topic.json' with { type: 'json' };
import version2Topics from './papers/version-2.json' with { type: 'json' };

// Opens printed papers the way a survivor does, with the real number of rounds. When one of these
// tests fails, the app has to change, never the paper.

const version1 = [...version1Cases, ...version1Passwords];
const version2 = [...version2Topics, ...version2LongTopic];
const topicButton: Record<string, RegExp> = { phone: /^Handy/, money: /^Banken und Geld/ };

// The real number of rounds takes some seconds, on a busy machine a multiple of that.
const OPENING = { timeout: 30_000 };

const squeeze = (text: string): string => text.replace(/\s+/g, '');

for (const { made, what, address, password, text } of version1)
	test(`version 1 opens: ${made}, ${what}`, async ({ page }) => {
		await page.goto(`./${address}`);
		if (password) await unlock(page, password);
		// The page shows "PIN: 4711" as a label, the value and a button.
		const values = text.split('\n').map((line) => squeeze(line.replace(/^[^:]*: /, '')));
		await expect(async () => {
			const shown = squeeze(await page.locator('body').innerText());
			for (const value of values) expect(shown).toContain(value);
		}).toPass({ timeout: 10_000 });
	});

for (const { language, password, letter, texts, codes } of version2) {
	const [name, text] = Object.entries(texts).find(([id]) => id in topicButton)!;
	const what = `${language}, ${codes.length} codes`;
	test(`version 2 opens: ${what}`, async ({ page }) => {
		// All codes but the first arrive in other tabs, as with the normal camera of a phone.
		await page.goto(`./#${codes[0]}`);
		const tab = await page.context().newPage();
		for (const code of codes.slice(1)) {
			await tab.goto('about:blank');
			await tab.goto(`./#${code}`);
			await expect(tab).toHaveURL(/#open=/);
		}
		await tab.close();
		await unlock(page, password);
		await page.getByRole('button', { name: 'Alles als einen Text zeigen' }).click();
		const shown = await page.locator('pre').innerText();
		for (const part of Object.values(texts))
			expect(squeeze(shown).replaceAll('…', '')).toContain(squeeze(part).replaceAll('…', ''));
	});

	test(`version 2 can be changed: ${what}`, async ({ page }) => {
		await page.goto(`./#edit.${codes.join('.')}`);
		await unlock(page, password);
		await expect(page.getByLabel('Dein Brief', { exact: true })).toHaveValue(letter, OPENING);
		await page.getByRole('button', { name: topicButton[name] }).click();
		await expect(page.getByLabel('In deinen Worten')).toHaveValue(text);
	});
}
