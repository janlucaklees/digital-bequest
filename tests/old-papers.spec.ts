import { expect, test } from '@playwright/test';
import { OPENING, unlock } from './helpers';
import version1Passwords from './papers/version-1-passwords.json' with { type: 'json' };
import version1Cases from './papers/version-1.json' with { type: 'json' };
import version2ExactText from './papers/version-2-exact-text.json' with { type: 'json' };
import version2LongTopic from './papers/version-2-long-topic.json' with { type: 'json' };
import version2SuggestedLetter from './papers/version-2-suggested-letter.json' with { type: 'json' };
import version2Topics from './papers/version-2.json' with { type: 'json' };

// Opens printed papers the way a survivor does, with the real number of rounds. When one of these
// tests fails, the app has to change, never the paper.

const version1 = [...version1Cases, ...version1Passwords];
const version2 = [
	...version2Topics,
	...version2LongTopic,
	...version2ExactText,
	...version2SuggestedLetter
];
const topicButton: Record<string, RegExp> = { phone: /^Handy/, money: /^Banken und Geld/ };

for (const { made, what, address, password, text } of version1)
	test(`version 1 opens: ${made}, ${what}`, async ({ page }) => {
		await page.goto(`./${address}`);
		if (password) await unlock(page, password);
		// Every sign counts: a changed one could be part of a password.
		await expect(page.locator('pre')).toBeVisible();
		expect(await page.locator('pre').textContent()).toBe(text);
	});

test('version 1 opens although no password turns it into random signs', async ({ page }) => {
	await page.goto('./?c=U2FsdGVkX1%2FzY66o%2B92VQ9qQkzcmFUEMEOhXxZOw4fs%3D');
	await expect(page.getByText('Nicht lesbar?')).toBeVisible();
	await unlock(page, 'pw-Test1');
	await expect(page.locator('pre')).toHaveText('PIN 4711');
	await expect(page.getByText('Nicht lesbar?')).toHaveCount(0);
});

for (const { made, language, password, letter, texts, codes } of version2) {
	const [name, text] = Object.entries(texts).find(([id]) => id in topicButton)!;
	const what = `${made}, ${language}, ${codes.length} codes`;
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
		const shown = await page.locator('pre').textContent();
		for (const part of Object.values(texts)) expect(shown).toContain(part);
	});

	test(`version 2 can be changed: ${what}`, async ({ page }) => {
		await page.goto(`./#edit.${codes.join('.')}`);
		await unlock(page, password);
		await expect(page.getByLabel('Dein Brief', { exact: true })).toHaveValue(letter, OPENING);
		await page.getByRole('button', { name: topicButton[name] }).click();
		await expect(page.getByLabel('In deinen Worten')).toHaveValue(text);
	});
}
