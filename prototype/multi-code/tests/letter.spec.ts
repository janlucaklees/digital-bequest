import { expect, test } from '@playwright/test';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { example } from '../src/example';
import { createLetter, open, PASSWORD } from './helpers';

// The real number of rounds takes seconds each time. The tests of the printed page and of the link in
// the PDF use it, the others only a thousandth.
test.beforeEach(async ({ context }, { titlePath }) => {
	if (/printed page|link in the PDF/.test(titlePath.join(' '))) return;
	await context.addInitScript(() => {
		const derive = crypto.subtle.deriveKey.bind(crypto.subtle) as (
			algorithm: Pbkdf2Params,
			...rest: unknown[]
		) => Promise<CryptoKey>;
		crypto.subtle.deriveKey = ((algorithm: Pbkdf2Params, ...rest: unknown[]) =>
			derive(
				{ ...algorithm, iterations: algorithm.iterations / 1000 },
				...rest
			)) as typeof crypto.subtle.deriveKey;
	});
});

test('collects codes opened one after the other, as the normal camera does', async ({
	page,
	context
}) => {
	const { codes } = await createLetter(page);
	expect(codes.length).toBeGreaterThan(1);
	const first = await context.newPage();
	await first.goto(`/#${codes[1]}`);
	await expect(first.getByText('1 of 3 codes scanned')).toBeVisible();
	expect(first.url()).not.toContain(codes[1]);

	for (const [index, code] of codes.entries()) {
		if (index === 1) continue;
		const tab = await context.newPage();
		await tab.goto(`/#${code}`);
	}
	await expect(first.getByText('These notes are for you.')).toBeVisible();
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
	await expect(page.getByText('This password does not fit.')).toBeVisible();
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
	await expect(reader.getByText('Opening …')).toBeVisible();
	await expect(reader.locator('#letter')).toContainText('marble-otter');
	await reader.getByRole('button', { name: 'Scan the missing codes' }).click();
	await expect(reader.getByText('2 of 3 codes scanned')).toBeVisible();
	await expect(reader.getByLabel('Code 3: missing')).toBeVisible();
	await reader.getByRole('button', { name: 'Go on without the missing codes' }).click();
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
	await expect(reader.getByText('1 of 3 codes scanned')).toBeVisible();
	await expect(tab.getByText('1 of 3 codes scanned')).toBeVisible();
	// From the older letter there is a way to the newer one, with its codes still there.
	const other = tab.getByRole('button', { name: /^Go to letter/ });
	const newerName = (await other.textContent())!;
	await other.click();
	await expect(other).toBeVisible();
	await expect(other).not.toHaveText(newerName);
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
	await reader.getByRole('button', { name: 'Scan the missing codes' }).click();
	await expect(reader.getByLabel('Code 2: damaged, scan again')).toBeVisible();
	await tab.goto('about:blank');
	await tab.goto(`/#${codes[1]}`);
	await expect(reader.getByLabel('Code 2: scanned')).toBeVisible();
	await reader.getByRole('button', { name: 'Go on without the missing codes' }).click();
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
	await open(two);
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

test('speaks German on a German phone', async ({ page, browser, baseURL }) => {
	const { codes } = await createLetter(page);
	const context = await browser.newContext({ locale: 'de-DE', baseURL, ignoreHTTPSErrors: true });
	const german = await context.newPage();
	await german.goto(`/#${codes[0]}`);
	await expect(german.getByText('1 von 3 Codes gescannt')).toBeVisible();
	await context.close();
});

test('names the way out when there is no camera', async ({ page, browserName }) => {
	test.skip(browserName === 'firefox', 'Firefox waits for an answer to its question');
	const { codes } = await createLetter(page);
	await page.goto(`/#${codes[0]}`);
	await expect(page.getByText('The camera cannot be used here.')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Start the camera' })).toBeVisible();
});

test('a suggested password opens the letter', async ({ page }) => {
	await page.goto('/');
	await page.getByLabel('Phone', { exact: true }).fill('PIN 4711');
	await page.getByRole('button', { name: 'Suggest a password' }).click();
	const suggested = await page.getByLabel('Password', { exact: true }).inputValue();
	await page.getByRole('button', { name: 'Create the PDF' }).click();
	await expect(page.getByText('Ready: 1 code.')).toBeVisible();
	const download = page.waitForEvent('download');
	await page.getByRole('link', { name: 'Save the PDF' }).click();
	const pdf = await readFile(await (await download).path(), 'latin1');
	const code = /#edit\.([\w-]+)/.exec(pdf)![1]!;
	await page.goto('about:blank');
	await page.goto(`/#${code}`);
	await open(page, suggested);
	await expect(page.locator('#letter')).toContainText('PIN 4711');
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
			// The camera starts by itself.
			if (way === 'photo') await page.locator('input[type=file]').setInputFiles('fixture/desk.png');
			await expect(page.getByText('These notes are for you.')).toBeVisible({ timeout: 60_000 });
			// The camera is off again.
			expect(
				await page.locator('video').evaluate((video) => (video as HTMLVideoElement).srcObject)
			).toBeNull();
			await open(page);
			await expect(page.locator('#letter')).toContainText('burn them');
		});
});
