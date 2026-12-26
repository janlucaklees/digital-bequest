import { describe, expect, it } from 'bun:test';
import { LetterReader, TooLongError, readHeader, split, writeCodes, type Topic } from './letter';

const MAX = 600;
// Random-looking text, because repeated text would be packed into almost nothing.
function filler(length: number, seed = 1): string {
	let state = seed;
	let text = '';
	while (text.length < length) {
		state = (state * 48271) % 2147483647;
		text += state.toString(36) + (state % 5 === 0 ? '\n' : ' ');
	}
	return text.slice(0, length);
}
const topics: Topic[] = [
	{ title: 'Phone', text: 'PIN: 4711\nSIM: 0815 🔑' },
	{ title: 'Bank', text: filler(1500) },
	{ title: 'Wünsche', text: 'Keine Reden. ' + filler(300, 7) }
];
const open = (codes: string[], password = 'five words'): ReturnType<LetterReader['open']> =>
	new LetterReader().open(codes, password);

describe('letter', () => {
	it('restores every topic exactly, whatever the order of the codes', async () => {
		const codes = await writeCodes(topics, 'five words', MAX);
		expect(codes.length).toBeGreaterThan(2);
		const letter = await open([...codes].reverse());
		expect(letter?.pieces.map(({ title, text }) => ({ title, text }))).toEqual(topics);
		expect(letter?.pieces.some((piece) => piece.missingBefore)).toBe(false);
	});

	it('keeps every code within the size limit', async () => {
		const codes = await writeCodes(topics, 'five words', MAX);
		for (const code of codes) expect((code.length * 3) / 4).toBeLessThanOrEqual(MAX);
	});

	it('opens everything else when any one code is missing', async () => {
		const codes = await writeCodes(topics, 'five words', MAX);
		const complete = topics.map((topic) => topic.text).join('');
		for (let missing = 0; missing < codes.length; missing++) {
			const letter = await open(codes.filter((_, index) => index !== missing));
			expect(letter).not.toBeNull();
			for (const piece of letter!.pieces) expect(complete).toContain(piece.text);
		}
	});

	it('marks the gap instead of joining text across it', async () => {
		const codes = await writeCodes([{ title: 'Bank', text: filler(2500) }], 'five words', MAX);
		expect(codes.length).toBeGreaterThan(2);
		const letter = await open([codes[0]!, codes[2]!]);
		expect(letter?.pieces.map((piece) => piece.missingBefore)).toEqual([false, true]);
		expect(letter?.pieces[1]?.title).toBe('Bank');
	});

	it('returns nothing for a wrong password', async () => {
		const codes = await writeCodes(topics, 'five words', MAX);
		expect(await open(codes, 'other words')).toBeNull();
	});

	it('reports a damaged code and still opens the others', async () => {
		const codes = await writeCodes(topics, 'five words', MAX);
		const middle = codes[1]!;
		codes[1] = middle.slice(0, 80) + (middle[80] === 'A' ? 'B' : 'A') + middle.slice(81);
		const letter = await open(codes);
		expect(letter?.damaged).toEqual([2]);
	});

	it('does not mix two letters', async () => {
		const [old, current] = await Promise.all([
			writeCodes([{ title: 'Old', text: 'old' }], 'five words', MAX),
			writeCodes([{ title: 'New', text: 'new' }], 'five words', MAX)
		]);
		const letter = await open([...current!, ...old!]);
		expect(letter?.pieces.map((piece) => piece.title)).toEqual(['New']);
	});

	it('accepts extra spaces and the other spelling of an umlaut in the password', async () => {
		const codes = await writeCodes(topics, 'süß  Haus', MAX);
		expect(await open(codes, ' süß Haus '.normalize('NFD'))).not.toBeNull();
	});

	it('refuses an empty password and too much text', async () => {
		expect(writeCodes(topics, '  ', MAX)).rejects.toThrow();
		expect(() => split([{ title: 'A', text: filler(120_000) }], MAX)).toThrow(TooLongError);
	});

	it('leaves out empty topics and needs no code for no text', () => {
		expect(split([{ title: 'A', text: ' \n' }], MAX)).toEqual([]);
	});

	it('does not take foreign text for a code', () => {
		for (const text of ['', 'hello', '%%%', 'AQ', 'U2FsdGVkX18soMozNq0HkaV'])
			expect(readHeader(text)).toBeNull();
	});
});

describe('letter with several copies of a code', () => {
	const damage = (code: string): string =>
		code.slice(0, 80) + (code[80] === 'A' ? 'B' : 'A') + code.slice(81);

	it('uses the good copy when a damaged one was scanned first', async () => {
		const codes = await writeCodes(topics, 'five words', MAX);
		const letter = await open([damage(codes[0]!), ...codes]);
		expect(letter?.missing).toEqual([]);
		expect(letter?.damaged).toEqual([]);
	});

	it('does not believe the number of codes in a damaged one', async () => {
		const codes = await writeCodes(topics, 'five words', MAX);
		const bytes = Uint8Array.from(Buffer.from(codes[0]!, 'base64url'));
		bytes[18] = 1;
		const forged = Buffer.from(bytes).toString('base64url');
		const letter = await open([forged, ...codes.slice(1)]);
		expect(letter?.missing).toEqual([1]);
		expect(letter?.pieces.at(-1)?.title).toBe('Wünsche');
	});

	it('accepts typographic quotes and dashes in the password', async () => {
		const codes = await writeCodes(topics, `it's "one"--two...`, MAX);
		expect(await open(codes, 'it’s „one“—two…')).not.toBeNull();
	});
});

describe('long letter', () => {
	it('restores Japanese text spread over dozens of codes, also with one missing', async () => {
		const signs = [...filler(24_000)].map((sign) =>
			/\s/.test(sign) ? sign : String.fromCodePoint(0x4e00 + sign.charCodeAt(0) * 37)
		);
		const long = Array.from({ length: 12 }, (_, index) => ({
			title: `題 ${index}`,
			text: signs.slice(index * 2000, (index + 1) * 2000).join('')
		}));
		const codes = await writeCodes(long, 'five words', MAX);
		expect(codes.length).toBeGreaterThan(20);
		const letter = await open([...codes].reverse());
		expect(letter?.pieces.map(({ title, text }) => ({ title, text }))).toEqual(long);

		const incomplete = await open(codes.filter((_, index) => index !== 9));
		expect(incomplete?.missing).toEqual([10]);
		expect(incomplete?.pieces.filter((piece) => piece.missingBefore)).toHaveLength(1);
	});

	it('keeps a last section without a title', async () => {
		const settings = { title: '', text: '{"letter":"Hallo\\nDu"}' };
		const letter = await open(await writeCodes([...topics, settings], 'five words', MAX));
		expect(letter?.pieces.at(-1)).toMatchObject(settings);
	});
});
