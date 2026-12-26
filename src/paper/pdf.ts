import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { markOf, readHeader } from '../lib/letter/letter';
import { m } from '../paraglide/messages.js';
import { createMeasure, drawPage, loadPaperFonts } from './draw';
import { FOOTER, PAGE, layoutPaper, type PaperContent } from './layout';

// Sharp enough for small print, and still below the largest canvas an iPhone allows.
const PIXELS_PER_MM = 300 / 25.4;
// Version 25 with the middle error correction, the densest code the Swiss payment slip allows.
const MAX_VERSION = 25;

/** Draws the code as shapes, so its edges stay sharp in print. */
function drawCode(pdf: jsPDF, text: string, left: number, top: number, size: number): void {
	const { modules, version } = QRCode.create(text, { errorCorrectionLevel: 'M' });
	if (version > MAX_VERSION) throw new Error('The code would be too dense.');
	const module = size / modules.size;
	pdf.setFillColor(0, 0, 0);
	for (let row = 0; row < modules.size; row++) {
		for (let start = 0; start < modules.size; start++) {
			if (!modules.get(row, start)) continue;
			let end = start;
			while (end < modules.size && modules.get(row, end)) end++;
			// The tiny overlap closes hairlines between the rows.
			pdf.rect(
				left + start * module,
				top + row * module,
				(end - start) * module,
				module * 1.02,
				'F'
			);
			start = end;
		}
	}
}

/**
 * Creates the paper. Text is drawn as a picture with the fonts of the page and the system, because
 * a PDF would have to bring its own font for every script, and a Japanese one takes megabytes.
 */
export async function createPdf(
	codes: string[],
	content: Omit<PaperContent, 'codeCount' | 'mark'>
): Promise<Blob> {
	await loadPaperFonts();
	const mark = markOf(readHeader(codes[0]!)!.letterId);
	const measure = createMeasure();
	const pages = layoutPaper({ ...content, codeCount: codes.length, mark }, measure);

	const pdf = new jsPDF({ format: 'a4', unit: 'mm' });
	const canvas = document.createElement('canvas');
	canvas.width = Math.round(PAGE.width * PIXELS_PER_MM);
	canvas.height = Math.round(PAGE.height * PIXELS_PER_MM);

	pages.forEach((page, position) => {
		if (position > 0) pdf.addPage();
		drawPage(canvas, page, { page: position + 1, pages: pages.length }, 'blank');
		pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, PAGE.width, PAGE.height);
		for (const item of page.items) {
			if (item.kind === 'code')
				drawCode(pdf, `${content.address}#${codes[item.index - 1]}`, item.x, item.y, item.size);
		}
	});

	pdf.setPage(1);
	drawEditLink(pdf, canvas, `${content.address}#edit.${codes.join('.')}`, measure);
	return pdf.output('blob');
}

function drawEditLink(
	pdf: jsPDF,
	canvas: HTMLCanvasElement,
	url: string,
	measure: ReturnType<typeof createMeasure>
): void {
	const style = { size: 3, weight: 400 } as const;
	const text = m.paper_edit();
	const width = measure(text, style) + 1;
	const height = 4.4;
	const context = canvas.getContext('2d')!;
	canvas.width = Math.ceil(width * PIXELS_PER_MM);
	canvas.height = Math.ceil(height * PIXELS_PER_MM);
	context.fillStyle = '#fff';
	context.fillRect(0, 0, canvas.width, canvas.height);
	context.fillStyle = '#000';
	context.font = `400 ${style.size * PIXELS_PER_MM}px ${getComputedStyle(document.body).fontFamily}`;
	context.textBaseline = 'top';
	context.fillText(text, 0, 0.4 * PIXELS_PER_MM);
	context.fillRect(0, canvas.height - 0.4 * PIXELS_PER_MM, canvas.width, 0.2 * PIXELS_PER_MM);

	const x = FOOTER.left + 12;
	const y = FOOTER.top + 10.4;
	pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', x, y, width, height);
	pdf.link(x, y, width, height, { url });
}
