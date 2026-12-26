import { describe, expect, it } from 'bun:test';
import version1Passwords from '../../tests/papers/version-1-passwords.json';
import version1Cases from '../../tests/papers/version-1.json';
import version2LongTopic from '../../tests/papers/version-2-long-topic.json';
import version2Topics from '../../tests/papers/version-2.json';
import { readEntry } from '../entry';
import { locales } from '../paraglide/runtime.js';
import { topicName, writingOrder } from '../topics/catalogue';
import { toDraft, type Draft } from '../write/draft';
import { codesIn } from './letter/collection';
import { LetterReader, readableVersions } from './letter/letter';
import { decodeMessage } from './old-letter/old-letter';

// Papers printed with earlier versions of the app, see tests/papers/README.md. When one of these tests
// fails, the app has to change, never the paper.

const version1 = [...version1Cases, ...version1Passwords];
const version2 = [...version2Topics, ...version2LongTopic];

describe('papers of version 1', () => {
	for (const { made, what, address, password, text } of version1)
		it(`should open: ${made}, ${what}`, async () => {
			const start = address.search(/[?#]/);
			const [search = '', hash = ''] = address.slice(start).split('#');
			const entry = readEntry({ search, hash: hash && `#${hash}`, pathname: '/' } as Location);
			expect(entry.kind).toBe('old');
			if (entry.kind === 'old') expect(await decodeMessage(entry.cipher, password)).toBe(text);
		});

	it('should open when the phone spells an umlaut differently', async () => {
		const paper = version1.find(({ what }) => what === 'umlauts and emoji')!;
		const cipher = new URLSearchParams(paper.address).get('cipher')!;
		expect(await decodeMessage(cipher, paper.password.normalize('NFD'))).toBe(paper.text);
	});
});

describe('a password of version 1 that is typed differently', () => {
	const paper = version1.findLast(({ what }) => what === 'signs in the password')!;
	const cipher = new URLSearchParams(paper.address).get('c')!;
	const typed = {
		'a space at the end': `${paper.password} `,
		'typographic signs of a phone': 'it’s — “k7mp”… Zoë ',
		'wide Japanese letters': 'ｉｔ＇ｓ　－－　＂ｋ７ｍｐ＂．．．　Zoë',
		'another spelling of the umlaut': paper.password.normalize('NFD')
	};
	for (const [how, password] of Object.entries(typed))
		it(`should open the paper: ${how}`, async () => {
			expect(await decodeMessage(cipher, password)).toBe(paper.text);
		});

	it('should not open the paper with another password', async () => {
		expect(await decodeMessage(cipher, paper.password.toUpperCase())).toBe('');
	});
});

const printedNames = new Set<string>();

describe('papers of version 2', () => {
	for (const { language, password, letter, printed, skipped, texts, codes } of version2)
		it(`should open and come back for changes: ${language}`, async () => {
			const scanned = [...codes].reverse().flatMap((code) => codesIn(`https://x.example/#${code}`));
			const opened = await new LetterReader().open(scanned, password);
			expect(opened?.missing).toEqual([]);
			for (const { title } of opened!.pieces) printedNames.add(title);
			const mark = (ids: string[]): Record<string, boolean> =>
				Object.fromEntries(ids.map((id) => [id, true]));
			expect(toDraft(opened!.pieces, password)).toEqual({
				texts,
				printed: mark(printed),
				skipped: mark(skipped),
				letter,
				password,
				repetition: password
			} as Draft);
		}, 60_000);

	it('should exist for every topic in every language', () => {
		const names = locales.flatMap((locale) => writingOrder.map((id) => topicName(id, locale)));
		// A new or renamed topic needs a new sample paper, see tests/papers/README.md.
		expect(names.filter((name) => !printedNames.has(name))).toEqual([]);
	});
});

it('has sample papers of every version the app can read', () => {
	const sampled = new Set(
		version2.flatMap(({ codes }) => codes.map((code) => Buffer.from(code, 'base64url')[0]!))
	);
	expect([...sampled].sort()).toEqual(readableVersions);
});
