import { m } from '../paraglide/messages.js';
import { wrap } from './wrap';

// All lengths in millimetres on A4.
export const PAGE = { width: 210, height: 297 };
export const FRAME = { left: 24, top: 27, thickness: 1.6, margin: 10 };
export const FOOTER = { left: 37, top: 274 };
const CONTENT = { left: 37, top: 38, width: 157, bottom: 268 };
const LINE_HEIGHT = 1.4;
const CODE_SIZE = { alone: 100, paired: 74 };
const CODE_LABEL_HEIGHT = 12;

export type TextStyle = { size: number; weight: 200 | 400 | 600 };
export type TextItem = TextStyle & { kind: 'text'; x: number; y: number; text: string };
/** The place of a code. The code itself only exists in the finished PDF. */
export type CodeItem = { kind: 'code'; x: number; y: number; size: number; index: number };
export type PageLayout = { items: (TextItem | CodeItem)[] };

export type PaperContent = {
	letter: string;
	/** Topics printed readable. */
	printed: { title: string; text: string }[];
	codeCount: number;
	address: string;
	date: string;
	/** Tells two prints apart. Missing in the preview, because every print gets its own. */
	mark?: string;
};

export type MeasureText = (text: string, style: TextStyle) => number;

const LETTER: TextStyle = { size: 5, weight: 400 };
const HEADING: TextStyle = { size: 5, weight: 600 };
const HINT: TextStyle = { size: 4.2, weight: 400 };
const LABEL: TextStyle = { size: 3.6, weight: 600 };

class PaperFlow {
	readonly pages: PageLayout[] = [{ items: [] }];
	#y = CONTENT.top;

	constructor(private readonly measure: MeasureText) {}

	/** Starts a new page when less than `height` is left on this one. */
	#keepTogether(height: number): void {
		if (this.#y + height <= CONTENT.bottom || this.#y === CONTENT.top) return;
		this.pages.push({ items: [] });
		this.#y = CONTENT.top;
	}

	#place(item: TextItem | CodeItem): void {
		this.pages.at(-1)!.items.push(item);
	}

	#lines(text: string, style: TextStyle, width = CONTENT.width): string[] {
		return wrap(text, width, (part) => this.measure(part, style));
	}

	text(text: string, style: TextStyle): void {
		for (const line of this.#lines(text, style)) {
			const height = style.size * LINE_HEIGHT;
			this.#keepTogether(height);
			this.#place({ kind: 'text', x: CONTENT.left, y: this.#y, text: line, ...style });
			this.#y += height;
		}
	}

	gap(height: number): void {
		if (this.#y > CONTENT.top) this.#y += height;
	}

	topic(title: string, text: string): void {
		this.gap(3);
		// A heading never stands alone at the end of a page.
		this.#keepTogether(3 * LETTER.size * LINE_HEIGHT);
		this.text(title, HEADING);
		this.text(text, LETTER);
	}

	codes({ codeCount, address, date, mark }: PaperContent): void {
		const size = codeCount === 1 ? CODE_SIZE.alone : CODE_SIZE.paired;
		const hints = [
			codeCount === 1 ? m.paper_scan_one() : m.paper_scan_many(),
			m.paper_address({ address }),
			m.paper_date({ date })
		];
		const hintLines = hints.flatMap((hint) => this.#lines(hint, HINT));
		const rowHeight = size + CODE_LABEL_HEIGHT;

		this.gap(5);
		this.#keepTogether(hintLines.length * HINT.size * LINE_HEIGHT + 3 + rowHeight);
		for (const hint of hints) this.text(hint, HINT);
		this.gap(3);

		for (let index = 1; index <= codeCount; index++) {
			const isLeft = index % 2 === 1;
			if (isLeft) this.#keepTogether(rowHeight);
			const x = isLeft ? CONTENT.left : CONTENT.left + CONTENT.width - size;
			const label = mark
				? m.paper_code({ index, count: codeCount, mark })
				: m.paper_code_soon({ index, count: codeCount });
			this.#place({ kind: 'code', x, y: this.#y, size, index });
			this.#place({ kind: 'text', x, y: this.#y + size + 3, text: label, ...LABEL });
			if (!isLeft || index === codeCount) this.#y += rowHeight;
		}
	}
}

/**
 * Puts everything on as few pages as possible. When one page is not enough, the codes come before
 * the readable topics: whoever picks up the first page should find a code on it.
 */
export function layoutPaper(content: PaperContent, measure: MeasureText): PageLayout[] {
	const flowInOrder = (codesFirst: boolean): PageLayout[] => {
		const flow = new PaperFlow(measure);
		flow.text(content.letter.trim(), LETTER);
		if (codesFirst) flow.codes(content);
		for (const { title, text } of content.printed) flow.topic(title, text.trim());
		if (!codesFirst) flow.codes(content);
		return flow.pages;
	};
	const pages = flowInOrder(false);
	return pages.length === 1 ? pages : flowInOrder(true);
}
