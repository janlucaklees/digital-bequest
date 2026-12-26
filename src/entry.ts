import { codesIn, Collection } from './lib/letter/collection';
import { readHeader } from './lib/letter/letter';

/** What the address asks for. */
export type Entry =
	| { kind: 'write' }
	| { kind: 'read'; collection: Collection }
	| { kind: 'change'; codes: string[] }
	| { kind: 'old'; cipher: string }
	| { kind: 'damaged' }
	| { kind: 'expired' };

// Marks the reading page in the address once the codes themselves have been taken out of it.
const READING = '#open=';

// The encrypted text of every paper of the first version begins like this, and nothing else does.
const OLD_CIPHER = /U2FsdGVkX1[A-Za-z0-9+/\s]+/;

/** Whether nothing is missing or too much: the first version encrypted in blocks of 16 bytes, at least two. */
function isWhole(cipher: string): boolean {
	const bytes = Math.floor((cipher.length * 3) / 4);
	return cipher.length % 4 !== 1 && bytes >= 32 && bytes % 16 === 0;
}

/**
 * The encrypted text of a paper of the first version, wherever it is in the address. Until November 2022
 * the app put it behind whatever the author's address was, so some papers lead to `?locale=de?cipher=…`
 * or `#?cipher=…`. Links that get passed on also pick up signs at the end or lose their escaping.
 */
function oldCipher(address: string): string | undefined {
	const plain = address.replace(/%([0-9a-f]{2})/gi, (_, hex: string) =>
		String.fromCharCode(parseInt(hex, 16))
	);
	const found = OLD_CIPHER.exec(plain)?.[0];
	if (!found) return undefined;
	// A plus sign without escaping reads as a space. But a space can also have slipped in.
	const withPlus = found.replace(/\s/g, '+');
	// Letters at the end look like a part of the text. Whatever does not fill a block is too much.
	const blocks = Math.floor((withPlus.length * 3) / 4 / 16);
	const cut = withPlus.slice(0, Math.ceil((blocks * 16 * 4) / 3));
	return [withPlus, withPlus.replace(/\++$/, ''), found.replace(/\s/g, ''), cut].find(isWhole);
}

export function readEntry({ hash, search, pathname }: Location): Entry {
	const cipher = oldCipher(search + hash);
	if (cipher) return { kind: 'old', cipher };
	const codes = codesIn(hash);
	if (codes.length === 0 && /[?&](c|cipher)=/.test(search + hash)) return { kind: 'damaged' };
	if (hash.length <= 1) return { kind: 'write' };

	// The link stays in the address, so a reload does not end in an empty form.
	if (hash.startsWith('#edit.'))
		return codes.length > 0 ? { kind: 'change', codes } : { kind: 'damaged' };

	const isReading = hash.startsWith(READING);
	const letterId = codes[0] ? readHeader(codes[0])!.letterId : hash.slice(READING.length);
	if (!codes[0] && !isReading) return { kind: 'damaged' };

	const collection = new Collection(letterId);
	collection.add(codes);
	// Keeps the encrypted text out of the address bar and out of links that get passed on.
	if (codes.length > 0 && collection.stored)
		history.replaceState(null, '', pathname + READING + letterId);
	return collection.codes.length > 0 ? { kind: 'read', collection } : { kind: 'expired' };
}
