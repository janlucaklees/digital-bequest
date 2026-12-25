import { expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

export type Letter = { editPath: string; codes: string[]; address: string };

export const PASSWORD = 'apfel lampe küste drei wolke';

/** Creates the example letter and returns the addresses of its codes and the edit link. */
export async function createLetter(page: Page, saveAs?: string): Promise<Letter> {
	await page.goto('/');
	await page.getByRole('button', { name: 'Fill in an example' }).click();
	await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
	await page.getByRole('button', { name: 'Create the PDF' }).click();
	await expect(page.getByText(/^Ready:/)).toBeVisible();
	const download = page.waitForEvent('download');
	await page.getByRole('link', { name: 'Save the PDF' }).click();
	const file = await (await download).path();
	if (saveAs) await (await download).saveAs(saveAs);
	const uri = /\/URI \((.*?)\)/.exec(await readFile(file, 'latin1'))?.[1];
	if (!uri) throw new Error('no edit link in the PDF');
	const codes = uri.split('#edit.')[1]!.split('.');
	return { editPath: '/#' + uri.split('#')[1], codes, address: uri.split('#')[0]! };
}

export const open = async (page: Page, password = PASSWORD): Promise<void> => {
	// The page reloads itself when only the part after the # has changed.
	await page.getByRole('heading', { name: 'Digital Bequest' }).waitFor();
	const goOn = page.getByRole('button', { name: 'Go on without the missing codes' });
	if (await goOn.isVisible()) await goOn.click();
	await page.getByLabel('Password', { exact: true }).fill(password);
	await page.getByRole('button', { name: 'Open the notes' }).click();
};
