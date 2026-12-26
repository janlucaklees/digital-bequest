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

/**
 * The encrypted text of a paper of the first version. Until November 2022 the app called it `cipher`
 * and put it behind whatever the author's address was, so some papers lead to `?locale=de?cipher=…` or
 * `#?cipher=…`.
 */
function oldCipher(address: string): string | undefined {
	const escaped = /[?&](?:c|cipher)=([^&#]+)/.exec(address)?.[1];
	// An unescaped plus sign reads as a space.
	return new URLSearchParams(`c=${escaped ?? ''}`).get('c')?.replaceAll(' ', '+');
}

export function readEntry({ hash, search, pathname }: Location): Entry {
	const cipher = oldCipher(search + hash);
	if (cipher) return { kind: 'old', cipher };
	if (hash.length <= 1) return { kind: 'write' };

	const codes = codesIn(hash);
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
