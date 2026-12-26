import { expect, test, type Page } from '@playwright/test';

const OLD_PAGE = `<!doctype html><html><body><div id="app"></div>
	<script type="module" src="/digital-bequest/assets/index-BLJGtLIX.js"></script></body></html>`;
const ADDRESS = './?c=U2FsdGVkX18';

/** The browser or the server still gives out the old page this many times. */
async function keepOldPage(page: Page, times: number): Promise<{ visits: number }> {
	const count = { visits: 0 };
	await page.route(/\/digital-bequest\/(\?.*)?$/, (route) =>
		count.visits++ < times
			? route.fulfill({ contentType: 'text/html', body: OLD_PAGE })
			: route.continue()
	);
	return count;
}

test('a page kept from the first version turns into the current one', async ({ page }) => {
	const count = await keepOldPage(page, 1);
	await page.goto(ADDRESS);
	await expect(page.getByRole('navigation', { name: 'Sprache' })).toBeVisible();
	expect(count.visits).toBe(2);
	expect(page.url()).toContain('?c=U2FsdGVkX18');
});

test('a page that stays old says what to do instead of staying blank', async ({ page }) => {
	const count = await keepOldPage(page, 3);
	await page.goto(ADDRESS);
	const hint = page.getByText('Diese Seite wird gerade erneuert.');
	await expect(hint).toBeVisible();
	// It does not go on reloading by itself.
	await page.waitForTimeout(1000);
	expect(count.visits).toBe(2);
	expect(page.url()).toContain('?c=U2FsdGVkX18');

	await page.reload();
	await expect(hint).toBeVisible();
	await page.reload();
	await expect(page.getByRole('navigation', { name: 'Sprache' })).toBeVisible();
	expect(count.visits).toBe(4);
});

for (const [locale, text] of [
	['en-GB', 'This page is being renewed'],
	['ja-JP', 'このページは現在更新中です'],
	['fr-FR', 'This page is being renewed']
] as const)
	test.describe(() => {
		test.use({ locale });
		test(`the old page speaks the language of the browser: ${locale}`, async ({ page }) => {
			await keepOldPage(page, 2);
			await page.goto(ADDRESS);
			await expect(page.getByText(text)).toBeVisible();
		});
	});
