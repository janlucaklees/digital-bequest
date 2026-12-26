import { afterAll, describe, expect, it } from 'bun:test';
import { LetterReader, TooLongError, readHeader, split, writeCodes, type Topic } from './letter';

// The real number of rounds would take minutes here. The sample letter below is opened with it.
const derive = crypto.subtle.deriveKey.bind(crypto.subtle);
const askedRounds = new Set<number>();
function useFewRounds(): void {
	crypto.subtle.deriveKey = ((algorithm: Pbkdf2Params, ...rest: never[]) => {
		askedRounds.add(algorithm.iterations);
		return (derive as (...values: unknown[]) => Promise<CryptoKey>)(
			{ ...algorithm, iterations: 1000 },
			...rest
		);
	}) as typeof derive;
}
useFewRounds();
afterAll(() => {
	crypto.subtle.deriveKey = derive;
	expect([...askedRounds]).toEqual([20_000_000]);
});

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

	it('knows for every gap which topics it touches', async () => {
		// Funeral (1), Bank (2 to 4), People (5): each code holds a single topic or a part of one.
		const letter = [
			{ title: 'Funeral', text: filler(500, 3) },
			{ title: 'Bank', text: filler(2300) },
			{ title: 'People', text: filler(500, 5) }
		];
		const codes = await writeCodes(letter, 'five words', MAX);
		const gapsWithout = async (...missing: number[]): Promise<string[]> => {
			const opened = await open(codes.filter((_, position) => !missing.includes(position + 1)));
			return opened!.pieces.flatMap(({ title, missingBefore, missingAfter }) => [
				...(missingBefore ? [`before ${title}`] : []),
				...(missingAfter ? [`after ${title}`] : [])
			]);
		};
		expect(codes).toHaveLength(5);
		expect(await gapsWithout()).toEqual([]);
		// Nothing is known about what stood in front of a topic that begins after the gap.
		expect(await gapsWithout(1)).toEqual([]);
		expect(await gapsWithout(2)).toEqual(['after Funeral', 'before Bank']);
		expect(await gapsWithout(3)).toEqual(['before Bank']);
		expect(await gapsWithout(4)).toEqual(['after Bank']);
		expect(await gapsWithout(5)).toEqual(['after Bank']);
		expect(await gapsWithout(2, 3, 4)).toEqual(['after Funeral']);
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

	it('accepts the wide letters of a Japanese keyboard in the password', async () => {
		const codes = await writeCodes(topics, 'k7mp-3xqv A!', MAX);
		for (const typed of ['ｋ７ｍｐ－３ｘｑｖ　Ａ！', 'k7mpー3xqv A!'])
			expect(await open(codes, typed)).not.toBeNull();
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

const SAMPLE_2 = [
	'AkZ6QeRjsAcg_-uj5AtzEyQBAiVYqovLz7N13aM6RWJzu8csc0eK4LANQCGAL5-pMW1npytbVw35',
	'AkZ6QeRjsAcg_-uj5AtzEyQCAjb506zS2nUVjpx4ncMSP-TIS8xh4raVQxYf8USEQ5dOkf6ZQSK3UPKDBUY4KYUM_XU'
];
// Never change this sample: letters on paper must stay readable. A new format gets a new sample.
it('opens the sample letter of version 2 with the real number of rounds', async () => {
	crypto.subtle.deriveKey = derive;
	const letter = await open(SAMPLE_2, 'Größe 7 – „Tür“');
	useFewRounds();
	expect(letter?.pieces.map(({ title, text }) => ({ title, text }))).toEqual([
		{ title: 'Phone', text: 'PIN 4711 🔑' },
		{ title: '希望', text: 'Keine Reden.\nTschüß!' }
	]);
}, 60_000);
