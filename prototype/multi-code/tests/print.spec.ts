import { test } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { createLetter } from './helpers';

test('saves the example letter for the picture tests', async ({ page }) => {
	test.skip(!process.env.PRINT, 'only on request, see README');
	await mkdir('fixture', { recursive: true });
	const letter = await createLetter(page, 'fixture/letter.pdf');
	await writeFile('fixture/letter.json', JSON.stringify(letter));
});
