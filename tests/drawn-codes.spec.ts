import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { prepareZXingModule, readBarcodes } from 'zxing-wasm/reader';
import { createPaper, longText, TOPICS, unlock, useFewerRounds, write } from './helpers';

// The codes on the paper are all that is left later. So this reads what is really drawn, not the link in
// the PDF, which would still be right if every printed code were wrong.

const PIXELS_PER_POINT = 3;
const WIDTH = 596 * PIXELS_PER_POINT;
const HEIGHT = 842 * PIXELS_PER_POINT;

// What createPdf() writes: a picture and its place, a colour (grey, or red, green and blue), a filled rectangle.
const DRAWN =
	/(?<place>\S+ 0 0 \S+ \S+ \S+) cm\n\/(?<picture>I\d+) Do|^(?<colour>[\d. ]+) (?:g|rg)$|(?<shape>\S+ \S+ \S+ \S+) re\s+f\b/gm;

type Step = { picture?: string; colour?: number[]; place?: number[]; shape?: number[] };

function stepsOf(page: string): Step[] {
	if (/ (?:k|scn?|gs)$/m.test(page)) throw new Error('A colour this test does not understand.');
	const numbers = (text?: string): number[] | undefined => text?.split(' ').map(Number);
	return [...page.matchAll(DRAWN)].map(({ groups }) => ({
		picture: groups!.picture,
		colour: numbers(groups!.colour),
		place: numbers(groups!.place),
		shape: numbers(groups!.shape)
	}));
}

/** The pictures of the PDF by name, as JPEG in base64. */
function picturesIn(pdf: string): Record<string, string> {
	return Object.fromEntries(
		[...pdf.matchAll(/\/(I\d+) (\d+) 0 R/g)].map(([, name, id]) => {
			const start = pdf.indexOf('stream\n', pdf.indexOf(`\n${id} 0 obj`)) + 'stream\n'.length;
			const data = pdf.slice(start, pdf.indexOf('\nendstream', start));
			return [name, Buffer.from(data, 'latin1').toString('base64')];
		})
	);
}

/** Runs in the page: paints one page of the PDF in the order and the colours it is drawn in. */
async function paint({
	steps,
	pictures,
	width,
	height,
	scale
}: {
	steps: Step[];
	pictures: Record<string, string>;
	width: number;
	height: number;
	scale: number;
}): Promise<string> {
	const canvas = document.createElement('canvas');
	Object.assign(canvas, { width, height });
	const context = canvas.getContext('2d')!;
	context.fillStyle = '#fff';
	context.fillRect(0, 0, width, height);
	context.fillStyle = '#000';
	for (const { picture, colour, place, shape } of steps) {
		if (colour) {
			const [red, green = red, blue = red] = colour.map((part) => part * 255);
			context.fillStyle = `rgb(${red} ${green} ${blue})`;
			continue;
		}
		const [x, y, w, h] = shape ?? [place![4]!, place![5]!, place![0]!, place![3]!];
		// In a PDF the page begins at the bottom. The height is negative when the shape grows downwards.
		const left = Math.round(x! * scale);
		const right = Math.round((x! + w!) * scale);
		const top = Math.round(height - Math.max(y!, y! + h!) * scale);
		const bottom = Math.round(height - Math.min(y!, y! + h!) * scale);
		if (shape) context.fillRect(left, top, right - left, bottom - top);
		else {
			const bytes = Uint8Array.from(atob(pictures[picture!]!), (sign) => sign.charCodeAt(0));
			const image = await createImageBitmap(new Blob([bytes], { type: 'image/jpeg' }));
			context.drawImage(image, left, top, right - left, bottom - top);
		}
	}
	return canvas.toDataURL('image/png').split(',')[1]!;
}

/** What a camera would read from every page. */
async function readDrawnCodes(browser: Page, file: string): Promise<string[][]> {
	const wasm = await readFile('node_modules/zxing-wasm/dist/reader/zxing_reader.wasm');
	prepareZXingModule({ overrides: { wasmBinary: new Uint8Array(wasm).buffer } });
	const pdf = await readFile(file, 'latin1');
	const pages = pdf.split('endstream').filter((part) => / re\s+f\b/.test(part));
	const pictures = picturesIn(pdf);
	const size = { width: WIDTH, height: HEIGHT, scale: PIXELS_PER_POINT };
	const read: string[][] = [];
	for (const page of pages) {
		const painted = await browser.evaluate(paint, { steps: stepsOf(page), pictures, ...size });
		// Only dark on light counts: not every camera reads pale codes or white ones on black.
		const found = await readBarcodes(new Uint8Array(Buffer.from(painted, 'base64')), {
			formats: ['QRCode'],
			tryHarder: true,
			tryInvert: false,
			binarizer: 'FixedThreshold'
		});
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

	const pages = await readDrawnCodes(page, file);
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
