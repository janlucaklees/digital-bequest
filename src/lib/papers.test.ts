import { describe, expect, it } from 'bun:test';
import version1Passwords from '../../tests/papers/version-1-passwords.json';
import version1Cases from '../../tests/papers/version-1.json';
import version2ExactText from '../../tests/papers/version-2-exact-text.json';
import version2LongTopic from '../../tests/papers/version-2-long-topic.json';
import version2SuggestedLetter from '../../tests/papers/version-2-suggested-letter.json';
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
const version2 = [
	...version2Topics,
	...version2LongTopic,
	...version2ExactText,
	...version2SuggestedLetter
];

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

describe('a link of version 1 that changed on its way', () => {
	const open = (address: string): ReturnType<typeof readEntry> => {
		const [search = '', hash = ''] = address.split('#');
		return readEntry({ search, hash: hash && `#${hash}`, pathname: '/' } as Location);
	};
	const changes: Record<string, (address: string) => string> = {
		'signs at the end': (address) => `${address}).`,
		'a space at the end': (address) => `${address}%20`,
		'a plus sign at the end': (address) => `${address}+`,
		'an escaped parameter at the end': (address) => `${address}%26fbclid=1`,
		'a slash at the end': (address) => `${address}/`,
		'words at the end': (address) => `${address}%20Sent%20from%20my%20phone`,
		'a zero-width space at the end': (address) => `${address}%E2%80%8B`,
		'a space inside': (address) => `${address.slice(0, 30)}%20${address.slice(30)}`,
		'no escaping': decodeURIComponent,
		'plus signs as spaces': (address) => address.replaceAll('%2B', ' '),
		'another parameter before it': (address) => address.replace('?', '?u=http://x/?c=zzz&'),
		'an escaped name': (address) => address.replace('?c=', '?%63='),
		'no signs to fill it up': (address) => address.replaceAll('%3D', '')
	};
	for (const [how, change] of Object.entries(changes))
		it(`should open: ${how}`, async () => {
			for (const { address, password, text } of version1.filter((p) =>
				p.address.startsWith('?c=')
			)) {
				const entry = open(change(address));
				expect(entry.kind).toBe('old');
				if (entry.kind === 'old') expect(await decodeMessage(entry.cipher, password)).toBe(text);
			}
		});

	it('should be called damaged when a part is missing', () => {
		expect(open(version1.at(-1)!.address.slice(0, 40)).kind).toBe('damaged');
		expect(open('?c=nonsense').kind).toBe('damaged');
	});
});

describe('a link of version 2 that changed on its way', () => {
	for (const end of [')', '=', '%20', '?utm=1', '&fbclid=1', '.'])
		it(`should still hold the code: ${end}`, () => {
			const code = version2[0]!.codes[0]!;
			expect(codesIn(`#${code}${end}`)).toEqual([code]);
		});

	it('should open with a parameter that looks like the first version', () => {
		const code = version2[0]!.codes.join('.');
		const link = { search: '?c=x', hash: `#edit.${code}`, pathname: '/' } as Location;
		expect(readEntry(link).kind).toBe('change');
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
