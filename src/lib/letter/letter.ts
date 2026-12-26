import { deflateSync, inflateSync } from 'fflate';

export type Topic = { title: string; text: string };

/** One readable stretch of the letter, with the gaps where a code was not scanned. */
export type Piece = {
	title: string;
	text: string;
	continued: boolean;
	/** The topic began in a missing code, or went on there. */
	missingBefore: boolean;
	/** The next code is missing. Whether the topic went on there, nobody can know. */
	missingAfter: boolean;
};

export type CodeHeader = { version: number; letterId: string; index: number; count: number };

export type OpenedLetter = {
	pieces: Piece[];
	/** Codes that are not there or cannot be decrypted. */
	missing: number[];
	/** Codes that are there but cannot be decrypted. */
	damaged: number[];
};

// Layout of one code: version (1) | salt (16) | index (1) | count (1) | encrypted text | tag (16).
// All codes of a letter share the salt, so the slow key derivation runs once per letter. Every code
// is encrypted on its own, so each one can be read without the others.
const SALT_BYTES = 16;
const HEADER_BYTES = 1 + SALT_BYTES + 2;
const TAG_BYTES = 16;
// Far more than anyone prints. The format itself ends at 255, because number and count take a byte.
export const MAX_CODES = 99;

// Control characters separate the topics, because nobody types them.
const TOPIC_START = '\x1e';
const TITLE_END = '\x1f';
const CONTINUED = '\x1d';
const CONTROL = new RegExp(`[${TOPIC_START}${TITLE_END}${CONTINUED}]`, 'g');

export class TooLongError extends Error {}

type Section = Topic & { continued: boolean };

function serialize(sections: Section[]): string {
	return sections
		.map(
			({ title, text, continued }) =>
				TOPIC_START + (continued ? CONTINUED : '') + title + TITLE_END + text
		)
		.join('');
}

function parse(serialized: string): Section[] {
	return serialized
		.split(TOPIC_START)
		.slice(1)
		.map((section) => {
			const continued = section.startsWith(CONTINUED);
			const end = section.indexOf(TITLE_END);
			return {
				title: section.slice(continued ? 1 : 0, end),
				text: section.slice(end + 1),
				continued
			};
		});
}

const pack = (text: string): Uint8Array =>
	deflateSync(new TextEncoder().encode(text), { level: 9 });

/** Longest beginning of `text` that fits, cut at a line, else a word, else between characters. */
function cut(text: string, fits: (part: string) => boolean): string {
	const characters = [...text];
	let low = 0;
	let high = characters.length;
	while (low < high) {
		const middle = Math.ceil((low + high) / 2);
		if (fits(characters.slice(0, middle).join(''))) low = middle;
		else high = middle - 1;
	}
	const longest = characters.slice(0, low).join('');
	if (low === characters.length) return longest;
	for (const boundary of ['\n', ' ']) {
		const position = longest.lastIndexOf(boundary) + 1;
		// The packed size is not strictly monotonic, so the shorter part is checked again.
		if (position > longest.length / 2 && fits(longest.slice(0, position)))
			return longest.slice(0, position);
	}
	return longest;
}

/** Distributes the topics over as few codes as possible and keeps a topic together if it can. */
export function split(topics: Topic[], maxBytes: number): string[] {
	const maxPacked = maxBytes - HEADER_BYTES - TAG_BYTES;
	const fits = (sections: Section[]): boolean => pack(serialize(sections)).length <= maxPacked;
	const parts: Section[][] = [[]];

	for (const topic of topics) {
		let rest: Section = {
			title: topic.title.replace(CONTROL, ''),
			text: topic.text.replace(CONTROL, ''),
			continued: false
		};
		if (!rest.text.trim()) continue;

		for (;;) {
			const current = parts.at(-1)!;
			if (fits([...current, rest])) {
				current.push(rest);
				break;
			}
			if (current.length > 0) {
				parts.push([]);
				continue;
			}
			const beginning = cut(rest.text, (text) => fits([{ ...rest, text }]));
			if (!beginning) throw new TooLongError('One code cannot hold even one character.');
			current.push({ ...rest, text: beginning });
			parts.push([]);
			if (parts.length > MAX_CODES) throw new TooLongError(`More than ${MAX_CODES} codes needed.`);
			rest = { ...rest, text: rest.text.slice(beginning.length), continued: true };
		}
		if (parts.length > MAX_CODES) throw new TooLongError(`More than ${MAX_CODES} codes needed.`);
	}
	return parts.filter((part) => part.length > 0).map(serialize);
}

// The same rule for writing and reading. Frozen, because it is part of version 2: even a helpful addition
// changes the key of papers that are already printed. Another rule needs a new version with its own copy.
// Japanese keyboards can type letters, digits and signs in a wide form that looks the same but is another
// character: NFKC makes them plain. Phones also like to turn plain quotes, dashes and dots into
// typographic ones.
export const cleanPassword = (password: string): string =>
	password
		.normalize('NFKC')
		.replace(/[‘’‚‛]/g, "'")
		.replace(/[“”„‟]/g, '"')
		.replace(/[-‐‑‒–—―−ー]+/g, '-')
		.trim()
		.replace(/\s+/g, ' ');

type Format = { rounds: number; cleanPassword: (password: string) => string };

/**
 * How the codes of each version are read. Printed papers cannot be changed, so an entry is never changed
 * or removed. More rounds, for example, are a new entry: raise VERSION, add the entry and a sample paper
 * in tests/papers. Papers of version 1 look different, see old-letter.ts.
 */
const FORMATS: Record<number, Format> = {
	// About 2.4 seconds on a Pixel 7 (2026), once per letter.
	2: { rounds: 20_000_000, cleanPassword }
};
/** The version new papers get. */
const VERSION = 2;
export const readableVersions = Object.keys(FORMATS).map(Number);

async function deriveKey(
	password: string,
	salt: Uint8Array<ArrayBuffer>,
	{ rounds, cleanPassword }: Format
): Promise<CryptoKey> {
	const material = await crypto.subtle.importKey(
		'raw',
		new TextEncoder().encode(cleanPassword(password)),
		'PBKDF2',
		false,
		['deriveKey']
	);
	return crypto.subtle.deriveKey(
		{ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds },
		material,
		{ name: 'AES-GCM', length: 256 },
		false,
		['encrypt', 'decrypt']
	);
}

// Unique per key: every letter has a new salt and therefore a new key, every code its own index.
const nonceFor = (index: number): Uint8Array<ArrayBuffer> => {
	const nonce = new Uint8Array(12);
	nonce[11] = index;
	return nonce;
};

function toBase64Url(bytes: Uint8Array): string {
	let binary = '';
	for (const byte of bytes) binary += String.fromCharCode(byte);
	return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(text: string): Uint8Array<ArrayBuffer> {
	const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
	return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

export async function writeCodes(
	topics: Topic[],
	password: string,
	maxBytes: number
): Promise<string[]> {
	if (!cleanPassword(password)) throw new Error('A password is needed.');
	const parts = split(topics, maxBytes);
	const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
	const key = await deriveKey(password, salt, FORMATS[VERSION]!);

	return Promise.all(
		parts.map(async (part, position) => {
			const index = position + 1;
			const header = new Uint8Array([VERSION, ...salt, index, parts.length]);
			const encrypted = await crypto.subtle.encrypt(
				{ name: 'AES-GCM', iv: nonceFor(index), additionalData: header },
				key,
				pack(part) as Uint8Array<ArrayBuffer>
			);
			return toBase64Url(new Uint8Array([...header, ...new Uint8Array(encrypted)]));
		})
	);
}

/** A short name for a letter, printed on the paper to tell two prints apart. */
export function markOf(letterId: string): string {
	const [first = 0, second = 0] = fromBase64Url(letterId);
	return ((first << 8) | second).toString(16).toUpperCase().padStart(4, '0');
}

/** Reads which letter a code belongs to; null when it is not one of ours. */
export function readHeader(code: string): CodeHeader | null {
	try {
		const bytes = fromBase64Url(code);
		const index = bytes[17] ?? 0;
		const count = bytes[18] ?? 0;
		const version = bytes[0] ?? 0;
		if (!FORMATS[version] || bytes.length <= HEADER_BYTES + TAG_BYTES) return null;
		if (index < 1 || index > count || count > MAX_CODES) return null;
		return { version, letterId: toBase64Url(bytes.slice(1, 1 + SALT_BYTES)), index, count };
	} catch {
		return null;
	}
}

/** Opens letters and remembers the derived key, so codes added later open at once. */
export class LetterReader {
	#key: { letterId: string; password: string; key: Promise<CryptoKey> } | null = null;

	/** Opens the codes of one letter. Returns null when the password opens none of them. */
	async open(codes: string[], password: string): Promise<OpenedLetter | null> {
		const known = codes.flatMap((code) => {
			const header = readHeader(code);
			return header ? [{ header, bytes: fromBase64Url(code) }] : [];
		});
		const first = known[0];
		if (!first) return null;
		const { letterId, version } = first.header;

		if (this.#key?.letterId !== letterId || this.#key.password !== password) {
			const key = deriveKey(password, fromBase64Url(letterId), FORMATS[version]!);
			this.#key = { letterId, password, key };
		}
		let key: CryptoKey;
		try {
			key = await this.#key.key;
		} catch (error) {
			// Otherwise a second attempt would only repeat the remembered failure.
			this.#key = null;
			throw error;
		}

		const opened = new Map<number, Section[]>();
		const failed = new Set<number>();
		// Only a decrypted code can be trusted to know how many there are.
		let count = 0;
		for (const { header, bytes } of known) {
			if (header.letterId !== letterId) continue;
			try {
				const packed = await crypto.subtle.decrypt(
					{
						name: 'AES-GCM',
						iv: nonceFor(header.index),
						additionalData: bytes.slice(0, HEADER_BYTES)
					},
					key,
					bytes.slice(HEADER_BYTES)
				);
				const text = new TextDecoder().decode(inflateSync(new Uint8Array(packed)));
				opened.set(header.index, parse(text));
				count = header.count;
			} catch {
				failed.add(header.index);
			}
		}
		if (opened.size === 0) return null;
		const missing = Array.from({ length: count }, (_, position) => position + 1).filter(
			(index) => !opened.has(index)
		);
		return {
			pieces: join(opened, count),
			missing,
			damaged: missing.filter((index) => failed.has(index))
		};
	}
}

function join(opened: Map<number, Section[]>, count: number): Piece[] {
	const pieces: Piece[] = [];
	let missing = false;
	for (let index = 1; index <= count; index++) {
		const sections = opened.get(index);
		if (!sections) {
			missing = true;
			continue;
		}
		for (const section of sections) {
			const previous = pieces.at(-1);
			if (section.continued && previous && !missing) {
				previous.text += section.text;
				continue;
			}
			const goesOn = section.continued && previous?.title === section.title;
			if (missing && previous && !goesOn) previous.missingAfter = true;
			const missingBefore = missing && section.continued;
			pieces.push({ ...section, missingBefore, missingAfter: false });
			missing = false;
		}
	}
	const last = pieces.at(-1);
	if (missing && last) last.missingAfter = true;
	return pieces;
}
