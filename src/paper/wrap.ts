export type Measure = (text: string) => number;

const CJK = /[\u3000-\u30ff\u3400-\u9fff\uf900-\ufaff\uff00-\uffef]/;
// Japanese typography: these must not begin or end a line.
const NOT_FIRST = /^[、。，．・：；？！ー）」』】〕〉》”’ぁぃぅぇぉっゃゅょァィゥェォッャュョ]/;
const NOT_LAST = /[（「『【〔〈《“‘]$/;

const words = new Intl.Segmenter('ja', { granularity: 'word' });
const characters = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
const segments = (segmenter: Intl.Segmenter, text: string): string[] =>
	[...segmenter.segment(text)].map(({ segment }) => segment);

/** Cuts a line into the pieces between which it may be broken. */
function breakable(line: string): string[] {
	const pieces: string[] = [];
	for (const chunk of line.split(/(?<=\s)(?=\S)/)) {
		if (!CJK.test(chunk)) {
			pieces.push(chunk);
			continue;
		}
		let joinNext = false;
		for (const word of segments(words, chunk)) {
			const joins = pieces.length > 0 && (joinNext || NOT_FIRST.test(word));
			if (joins) pieces[pieces.length - 1] += word;
			else pieces.push(word);
			joinNext = NOT_LAST.test(word);
		}
	}
	return pieces;
}

/** Breaks a text into lines that are not wider than `width`. Line breaks of the author stay. */
export function wrap(text: string, width: number, measure: Measure): string[] {
	return text.split('\n').flatMap((line) => {
		const lines: string[] = [];
		let current = '';
		const add = (piece: string): boolean => {
			// A space at the end of a line takes no room.
			if (measure((current + piece).trimEnd()) > width) return false;
			current += piece;
			return true;
		};
		const breakLine = (): void => {
			lines.push(current.trimEnd());
			current = '';
		};
		for (const piece of breakable(line)) {
			if (add(piece)) continue;
			if (current) breakLine();
			if (add(piece)) continue;
			// Longer than a whole line, like a web address: broken between any two characters.
			for (const character of segments(characters, piece)) {
				if (add(character)) continue;
				if (current) breakLine();
				current = character;
			}
		}
		breakLine();
		return lines;
	});
}
