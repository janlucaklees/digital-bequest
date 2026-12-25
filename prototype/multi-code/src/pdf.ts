import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { markOf, readHeader } from './letter';

// Version 25 with the middle error correction, the densest code the Swiss payment slip allows.
const MAX_VERSION = 25;
const MAX_CHARACTERS = 997;
const PER_PAGE = 4;

/** Bytes one code can hold when it also carries the address of the page. */
export const bytesPerCode = (address: string): number =>
	Math.floor(((MAX_CHARACTERS - address.length - 1) * 3) / 4);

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
			// Drawn as shapes, so the edges stay sharp. The tiny overlap closes hairlines between rows.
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

export function createPdf(codes: string[], address: string): jsPDF {
	const pdf = new jsPDF({ format: 'a4', unit: 'mm' });
	const several = codes.length > 1;
	const mark = markOf(readHeader(codes[0]!)!.letterId);
	// Swedish, because it writes the date of the writer's own time zone as 2026-12-31.
	const date = new Date().toLocaleDateString('sv-SE');

	codes.forEach((code, position) => {
		const place = position % PER_PAGE;
		if (position > 0 && place === 0) pdf.addPage();
		if (place === 0) {
			pdf.setFontSize(16);
			pdf.text('For the people I leave behind', 20, 22);
			pdf.setFontSize(11);
			pdf.text(
				several
					? `Scan any of the ${codes.length} codes with the camera of your phone. The page that opens asks for the others.`
					: 'Scan the code with the camera of your phone and enter the password.',
				20,
				31
			);
			pdf.text(`The address must start with ${address}`, 20, 37);
			pdf.text(
				`Written on ${date}, letter ${mark}. Only codes with the same mark belong together.`,
				20,
				43
			);
		}
		const size = several ? 78 : 100;
		const left = several ? 20 + (place % 2) * 92 : 55;
		const top = 50 + Math.floor(place / 2) * 98;
		drawCode(pdf, `${address}#${code}`, left, top, size);
		pdf.setFontSize(11);
		pdf.text(
			`${position + 1} of ${codes.length}, letter ${mark}`,
			left + size / 2,
			top + size + 6,
			{
				align: 'center'
			}
		);
	});

	pdf.setPage(1);
	pdf.setFontSize(9);
	pdf.setTextColor(39, 68, 114);
	pdf.textWithLink('Change this letter (works only in the file, not on paper)', 20, 285, {
		url: `${address}#edit.${codes.join('.')}`
	});
	return pdf;
}
