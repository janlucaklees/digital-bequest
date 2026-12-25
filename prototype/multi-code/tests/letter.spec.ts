import { expect, test } from '@playwright/test';
import { existsSync } from 'node:fs';
import { example } from '../src/example';
import { createLetter, open, PASSWORD } from './helpers';

test('collects codes opened one after the other, as the normal camera does', async ({
	page,
	context
}) => {
	const { codes } = await createLetter(page);
	expect(codes.length).toBeGreaterThan(1);
	const first = await context.newPage();
	await first.goto(`/#${codes[1]}`);
	await expect(first.getByText('Still missing: code 1')).toBeVisible();
	expect(first.url()).not.toContain(codes[1]);

	for (const [index, code] of codes.entries()) {
		if (index === 1) continue;
		const tab = await context.newPage();
		await tab.goto(`/#${code}`);
	}
	await expect(first.getByText('All codes are here.')).toBeVisible();
	await open(first);
	for (const { title, text } of example) {
		await expect(first.getByRole('heading', { name: title, exact: true })).toBeVisible();
		await expect(first.locator('#letter')).toContainText(text.split('\n').at(-1)!);
	}
});

test('opens the rest when a code is missing and adds it later', async ({ page, context }) => {
	const { codes } = await createLetter(page);
	const reader = await context.newPage();
	await reader.goto(`/#${codes[0]}`);
	await open(reader);
	await expect(reader.locator('#letter')).toContainText('482913');
	await expect(reader.getByText('A part is missing here')).toBeVisible();
	const tab = await context.newPage();
	for (const code of codes.slice(1)) {
		await tab.goto('about:blank');
		await tab.goto(`/#${code}`);
	}
	await expect(reader.getByText('A part is missing here')).toHaveCount(0);
	await expect(reader.locator('#letter')).toContainText('burn them');
});

test('says that a password is wrong or missing', async ({ page }) => {
	const { codes } = await createLetter(page);
	await page.goto('about:blank');
	await page.goto(`/#${codes[0]}`);
	await open(page, '');
	await expect(page.getByText('Please enter the password.')).toBeVisible();
	await open(page, 'something else');
	await expect(
		page.getByText('This does not open the letter. Please check the password.')
	).toBeVisible();
});

test('the link in the PDF brings all answers back', async ({ page }) => {
	const { editPath } = await createLetter(page);
	await page.goto('about:blank');
	await page.goto(editPath);
	await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
	await page.getByRole('button', { name: 'Continue' }).click();
	for (const { title, text } of example)
		await expect(page.getByLabel(title, { exact: true })).toHaveValue(text);
	await page.getByLabel('Phone', { exact: true }).fill('new PIN 1111');
	await page.getByRole('button', { name: 'Create the PDF' }).click();
	await expect(page.getByText(/^Ready:/)).toBeVisible();
});

test('refuses missing text, missing password, too much text and damaged links', async ({
	page
}) => {
	await page.goto('/');
	const create = page.getByRole('button', { name: 'Create the PDF' });
	await create.click();
	await expect(page.getByText('Please enter a password.')).toBeVisible();
	await page.getByLabel('Password', { exact: true }).fill('x');
	await create.click();
	await expect(page.getByText('There is no text yet.')).toBeVisible();
	const long = Array.from({ length: 9000 }, () => Math.random().toString(36).slice(2)).join(' ');
	await page.getByLabel('Phone', { exact: true }).fill(long);
	await create.click();
	await expect(page.getByText('The text is too long.')).toBeVisible();
	await page.goto('about:blank');
	await page.goto('/#AQabc');
	await expect(page.getByText('This link is damaged.')).toBeVisible();
});

test('shows a code that arrives while the letter is being opened', async ({ page, context }) => {
	const { codes } = await createLetter(page);
	const reader = await context.newPage();
	// A slow phone, so the second code surely arrives while the password is being worked on.
	await reader.addInitScript(() => {
		const derive = crypto.subtle.deriveKey.bind(crypto.subtle);
		crypto.subtle.deriveKey = async (...values: Parameters<typeof derive>) => {
			await new Promise((resolve) => setTimeout(resolve, 2500));
			return derive(...values);
		};
	});
	await reader.goto(`/#${codes[0]}`);
	const tab = await context.newPage();
	await open(reader);
	await tab.goto(`/#${codes[1]}`);
	await expect(reader.getByText('✓ Code 2')).toBeVisible();
	await expect(reader.getByText('Opening …')).toBeVisible();
	await expect(reader.locator('#letter')).toContainText('marble-otter');
	await expect(reader.getByText('Still missing: code 3')).toBeVisible();
	await expect(reader.getByText('A part is missing here')).toBeVisible();
});

test('keeps the collected codes when one of another print is scanned', async ({
	page,
	context
}) => {
	const older = await createLetter(page);
	const newer = await createLetter(page);
	const reader = await context.newPage();
	await reader.goto(`/#${newer.codes[0]}`);
	const tab = await context.newPage();
	await tab.goto(`/#${older.codes[0]}`);
	await expect(reader.getByText('Still missing: code 2, 3.')).toBeVisible();
	await expect(tab.getByText('Still missing: code 2, 3.')).toBeVisible();
	// From the older letter there is a way to the newer one, with its codes still there.
	await tab.getByRole('button', { name: /^Go to letter/ }).click();
	const mark = (await reader.getByText(/^Letter /).textContent())!;
	await expect(tab.getByText(mark, { exact: true })).toBeVisible();
	await open(tab);
	await expect(tab.locator('#letter')).toContainText('482913');
	expect(tab.url()).toBe(reader.url());
});

test('replaces a damaged code by scanning it again', async ({ page, context }) => {
	const { codes } = await createLetter(page);
	const reader = await context.newPage();
	const tab = await context.newPage();
	await reader.goto(`/#${codes[0]}`);
	await tab.goto(`/#${codes[1]!.slice(0, 200)}`);
	await open(reader);
	await expect(reader.getByText('Code 2: damaged, scan again')).toBeVisible();
	await tab.goto('about:blank');
	await tab.goto(`/#${codes[1]}`);
	await expect(reader.getByText('✓ Code 2')).toBeVisible();
	await expect(reader.locator('#letter')).toContainText('marble-otter');
});

test('forgets the codes in every tab', async ({ page, context }) => {
	const { codes } = await createLetter(page);
	const one = await context.newPage();
	const two = await context.newPage();
	await one.goto(`/#${codes[0]}`);
	await two.goto(`/#${codes[1]}`);
	await open(one);
	await expect(one.locator('#letter')).toContainText('482913');
	await two.getByRole('button', { name: 'Finished: forget the scanned codes' }).click();
	await expect(one.getByText('The scanned codes are no longer here.')).toBeVisible();
});

test('a reload does not lose the link for changing the letter', async ({ page }) => {
	const { editPath } = await createLetter(page);
	await page.goto('about:blank');
	await page.goto(editPath);
	await page.reload();
	await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
	await page.getByRole('button', { name: 'Continue' }).click();
	await expect(page.getByLabel('Phone', { exact: true })).toHaveValue(example[0]!.text);
});

test('says so when the connection breaks while loading', async ({ page }) => {
	await page.route('**/assets/writer-*.js', (route) => route.abort());
	await page.goto('/');
	await expect(page.getByText('The page could not be loaded completely.')).toBeVisible();
	await page.route('**/assets/*.js', (route) => route.abort());
	await page.goto('/');
	await expect(page.getByText('If nothing happens, please reload this page.')).toBeVisible();
});

test('contacts no other server', async ({ page, baseURL }) => {
	const foreign: string[] = [];
	page.on('request', (request) => {
		if (!new RegExp(`^(${baseURL}|blob:|data:)`).test(request.url())) foreign.push(request.url());
	});
	const { codes } = await createLetter(page);
	await page.goto(`/#${codes[0]}`);
	await open(page);
	expect(foreign).toEqual([]);
});

// Needs the picture and film of a printed letter, see README.
test.describe('with a picture of the printed page', () => {
	test.skip(!existsSync('fixture/camera.mjpeg'), 'no picture of the page');

	for (const way of ['camera', 'photo'])
		test(`reads all codes by ${way}`, async ({ page }) => {
			const { codes } = JSON.parse(
				await import('node:fs/promises').then((fs) => fs.readFile('fixture/letter.json', 'utf8'))
			) as { codes: string[] };
			await page.goto(`/#${codes[1]}`);
			if (way === 'camera')
				await page.getByRole('button', { name: 'Scan the other codes' }).click();
			else await page.locator('input[type=file]').setInputFiles('fixture/desk.png');
			await expect(page.getByText('All codes are here.')).toBeVisible({ timeout: 25_000 });
			await open(page);
			await expect(page.locator('#letter')).toContainText('burn them');
		});
});
