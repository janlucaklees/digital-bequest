import { expect, test } from '@playwright/test';

const OLD_PAGE = `<!doctype html><html><body><div id="app"></div>
	<script type="module" src="/digital-bequest/assets/index-BLJGtLIX.js"></script></body></html>`;

test('a page kept from the first version turns into the current one', async ({ page }) => {
	let visits = 0;
	await page.route(/\/digital-bequest\/(\?.*)?$/, (route) =>
		visits++ === 0 ? route.fulfill({ contentType: 'text/html', body: OLD_PAGE }) : route.continue()
	);
	await page.goto('./?c=U2FsdGVkX18');
	await expect(page.getByRole('navigation', { name: 'Sprache' })).toBeVisible();
	expect(visits).toBe(2);
	expect(page.url()).toContain('?c=U2FsdGVkX18');
});
