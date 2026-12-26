import { expect, test } from '@playwright/test';
import { existsSync } from 'node:fs';
import { createPaper, longText, readPaper, TOPICS, unlock, write } from './helpers';

// Two steps, because the browser container cannot turn a PDF into a picture, see README.md.
const PAPER = 'fixture/paper.pdf';
const PHOTO = 'fixture/photo.png';

test('print a paper for the photo', async ({ page }) => {
	test.skip(!process.env.PRINT, 'only on request');
	await write(page, { ...TOPICS, Computer: longText(2500) });
	expect((await createPaper(page, PAPER)).codes.length).toBeLessThanOrEqual(4);
});

test('a photo of the printed paper opens the notes', async ({ page }) => {
	test.skip(!!process.env.PRINT || !existsSync(PHOTO), 'needs a photo, see README.md');
	const { codes } = await readPaper(PAPER);
	// Starts like the camera of a phone does: with one of the codes.
	await page.goto(`./#${codes[0]}`);
	await page.locator('input[type=file]').setInputFiles(PHOTO);
	await unlock(page);
	await expect(page.getByText('von 4 erledigt.')).toBeVisible({ timeout: 20_000 });
	await expect(page.getByText('fehlen Teile')).toHaveCount(0);
});
