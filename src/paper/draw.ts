import { m } from '../paraglide/messages.js';
import { LOGO } from '../ui/logo-paths';
import { FOOTER, FRAME, PAGE, type MeasureText, type PageLayout, type TextStyle } from './layout';

const fontOf = ({ weight }: TextStyle, pixels: number): string =>
	`${weight} ${pixels}px ${getComputedStyle(document.body).fontFamily}`;

/** The fonts have to be there before the first text is measured. */
export async function loadPaperFonts(): Promise<void> {
	await Promise.all(
		[200, 400, 600].map((weight) => document.fonts.load(`${weight} 20px Commissioner`))
	);
}

/** Measures text in millimetres. */
export function createMeasure(): MeasureText {
	const context = document.createElement('canvas').getContext('2d')!;
	const PIXELS = 100;
	return (text, style) => {
		context.font = fontOf(style, PIXELS);
		return (context.measureText(text).width * style.size) / PIXELS;
	};
}

export type PageNumber = { page: number; pages: number };

/** Draws one page as wide as the canvas. Codes are only outlined: they are drawn into the PDF. */
export function drawPage(
	canvas: HTMLCanvasElement,
	layout: PageLayout,
	{ page, pages }: PageNumber,
	codes: 'outline' | 'blank'
): void {
	const context = canvas.getContext('2d')!;
	const scale = canvas.width / PAGE.width;

	const text = (content: string, x: number, y: number, style: TextStyle): void => {
		context.font = fontOf(style, style.size * scale);
		context.textBaseline = 'top';
		context.fillText(content, x * scale, (y + style.size * 0.15) * scale);
	};
	const bar = (x: number, y: number, width: number, height: number): void =>
		context.fillRect(x * scale, y * scale, width * scale, height * scale);

	context.fillStyle = '#fff';
	context.fillRect(0, 0, canvas.width, canvas.height);
	context.fillStyle = '#000';

	const { margin, left, top, thickness } = FRAME;
	bar(left, margin, thickness, PAGE.height - 2 * margin);
	bar(margin, top, PAGE.width - 2 * margin, thickness);

	for (const item of layout.items) {
		if (item.kind === 'text') {
			text(item.text, item.x, item.y, item);
		} else if (codes === 'outline') {
			context.lineWidth = 0.5 * scale;
			context.strokeRect(item.x * scale, item.y * scale, item.size * scale, item.size * scale);
			context.textAlign = 'center';
			text(String(item.index), item.x + item.size / 2, item.y + item.size / 2 - 11, {
				size: 22,
				weight: 200
			});
			context.textAlign = 'left';
		}
	}

	drawLogo(context, scale);
	text('DIGITAL BEQUEST', FOOTER.left + 12, FOOTER.top, { size: 5, weight: 200 });
	text(m.paper_foot({ page, pages }), FOOTER.left + 12, FOOTER.top + 6.6, {
		size: 3,
		weight: 400
	});
}

function drawLogo(context: CanvasRenderingContext2D, scale: number): void {
	const height = 11.5 * scale;
	context.save();
	context.translate(FOOTER.left * scale, FOOTER.top * scale);
	context.scale(height / LOGO.height, height / LOGO.height);
	context.translate(-LOGO.left, 0);
	context.fill(new Path2D(LOGO.sheet));
	context.translate(LOGO.crossLeft, LOGO.crossTop);
	context.scale(LOGO.crossScale, LOGO.crossScale);
	context.fill(new Path2D(LOGO.cross));
	context.restore();
}
