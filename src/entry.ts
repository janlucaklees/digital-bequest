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

export function readEntry({ hash, search, pathname }: Location): Entry {
	const parameters = new URLSearchParams(search);
	// The papers printed in 2022 used the longer name.
	const cipher = parameters.get('c') ?? parameters.get('cipher');
	// An unescaped plus sign reads as a space.
	if (cipher) return { kind: 'old', cipher: cipher.replaceAll(' ', '+') };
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
