import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { prepareZXingModule, readBarcodes } from 'zxing-wasm/reader';
import { createPaper, longText, TOPICS, unlock, useFewerRounds, write } from './helpers';

// The codes on the paper are all that is left later. So this reads what is really drawn, not the link in
// the PDF, which would still be right if every printed code were wrong.

const PIXELS_PER_POINT = 3;
const WIDTH = 596 * PIXELS_PER_POINT;
const HEIGHT = 842 * PIXELS_PER_POINT;

/** Paints the filled rectangles of one page, which are the codes. The text is a picture and left out. */
function paint(page: string): ImageData {
	const pixels = new Uint8ClampedArray(WIDTH * HEIGHT * 4).fill(255);
	for (const [, ...numbers] of page.matchAll(/(\S+) (\S+) (\S+) (\S+) re\s+f\b/g)) {
		const [x, y, width, height] = numbers.map((number) => Number(number) * PIXELS_PER_POINT);
		// In a PDF the page begins at the bottom. The height is negative when the shape grows downwards.
		const top = Math.round(HEIGHT - Math.max(y!, y! + height!));
		const bottom = Math.round(HEIGHT - Math.min(y!, y! + height!));
		for (let row = top; row < bottom; row++) {
			const start = row * WIDTH;
			pixels.fill(0, (start + Math.round(x!)) * 4, (start + Math.round(x! + width!)) * 4);
		}
	}
	// Black is still transparent now, but the reader only looks at the colours.
	return { data: pixels, width: WIDTH, height: HEIGHT, colorSpace: 'srgb' } as ImageData;
}

/** What a camera would read from every page. */
async function readDrawnCodes(file: string): Promise<string[][]> {
	const wasm = await readFile('node_modules/zxing-wasm/dist/reader/zxing_reader.wasm');
	prepareZXingModule({ overrides: { wasmBinary: new Uint8Array(wasm).buffer } });
	const pages = (await readFile(file, 'latin1'))
		.split('endstream')
		.filter((part) => / re\s+f\b/.test(part));
	const read: string[][] = [];
	for (const page of pages) {
		const found = await readBarcodes(paint(page), { formats: ['QRCode'], tryHarder: true });
		read.push(found.map(({ text }) => text));
	}
	return read;
}

test('the drawn codes lead to the notes', async ({ page, context }, testInfo) => {
	await context.addInitScript(useFewerRounds);
	const computer = longText(4500);
	await write(page, { ...TOPICS, Computer: computer });
	const file = testInfo.outputPath('paper.pdf');
	const { codes } = await createPaper(page, file);

	const pages = await readDrawnCodes(file);
	expect(pages.length).toBeGreaterThan(1);
	const addresses = pages.flat();
	const start = `${new URL('./', page.url()).href}#`;
	expect(addresses.toSorted()).toEqual(codes.map((code) => start + code).toSorted());

	// Every address in a page of its own, like the camera of a phone does it.
	const phone = await context.newPage();
	for (const address of addresses) {
		await phone.goto('about:blank');
		await phone.goto(address);
		await expect(phone).toHaveURL(/#open=/);
	}
	await unlock(phone);
	await phone.getByRole('button', { name: 'Alles als einen Text zeigen' }).click();
	const text = await phone.locator('pre').textContent();
	for (const part of [...Object.values(TOPICS), computer]) expect(text).toContain(part);
	await expect(phone.getByText('fehlen Teile')).toHaveCount(0);
});
