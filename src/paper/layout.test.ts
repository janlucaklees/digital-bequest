import { describe, expect, it } from 'bun:test';
import { layoutPaper, PAGE, type CodeItem, type PageLayout, type PaperContent } from './layout';

const content: PaperContent = {
	letter: 'Scan this.',
	printed: [],
	codeCount: 1,
	address: 'https://example.org/',
	date: '26 December 2026'
};
const layout = (changes: Partial<PaperContent>): PageLayout[] =>
	layoutPaper({ ...content, ...changes }, (text, { size }) => text.length * size * 0.5);
const codesOf = (pages: PageLayout[]): CodeItem[] =>
	pages.flatMap((page) => page.items).filter((item) => item.kind === 'code');
const longText = 'Something to read. '.repeat(120);

describe('layoutPaper', () => {
	it('should fit a short letter and four codes on one page.', () => {
		const pages = layout({ codeCount: 4 });
		expect(pages).toHaveLength(1);
		expect(codesOf(pages).map(({ index }) => index)).toEqual([1, 2, 3, 4]);
	});

	it('should place every code exactly once on as many pages as needed.', () => {
		const pages = layout({ codeCount: 23 });
		expect(pages.length).toBeGreaterThan(4);
		expect(codesOf(pages).map(({ index }) => index)).toEqual(
			Array.from({ length: 23 }, (_, position) => position + 1)
		);
	});

	it('should keep everything above the footer, whatever the length.', () => {
		const pages = layout({
			codeCount: 5,
			letter: longText,
			printed: [{ title: 'Funeral', text: longText }]
		});
		for (const item of pages.flatMap((page) => page.items)) {
			const height = item.kind === 'code' ? item.size : item.size * 1.4;
			expect(item.y + height).toBeLessThan(PAGE.height - 24);
		}
	});

	it('should show the codes before long readable topics.', () => {
		const pages = layout({ printed: [{ title: 'Funeral', text: longText }] });
		expect(pages.length).toBeGreaterThan(1);
		expect(codesOf(pages.slice(0, 1))).toHaveLength(1);
	});
});
