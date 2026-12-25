import { readHeader } from './letter';

const STORAGE_KEY = 'multi-code-test:collected';
const KEEP_FOR = 24 * 60 * 60 * 1000;

type Stored = { savedAt: number; codes: string[] };

/** The codes contained in a scanned address or in the part of the address after the #. */
export function codesIn(text: string): string[] {
	const fragment = text.slice(text.indexOf('#') + 1).replace(/^edit\./, '');
	return fragment.split('.').filter((code) => readHeader(code) !== null);
}

/**
 * The codes scanned so far, still encrypted. They are kept in the browser, so that someone who
 * scans every code with the normal camera, which opens a new tab each time, collects them too.
 */
export class Collection {
	codes: string[] = [];

	constructor() {
		this.reload();
	}

	get letterId(): string | null {
		return this.codes[0] ? readHeader(this.codes[0])!.letterId : null;
	}

	get count(): number {
		return this.codes[0] ? readHeader(this.codes[0])!.count : 0;
	}

	has(index: number): boolean {
		return this.codes.some((code) => readHeader(code)!.index === index);
	}

	/** Adds codes of the same letter. A code of another letter is refused unless `replace` is set. */
	add(codes: string[], replace = false): { added: number; foreign: boolean } {
		// Another tab may have collected something in the meantime.
		this.reload();
		let added = 0;
		let foreign = false;
		for (const code of codes) {
			const header = readHeader(code);
			if (!header) continue;
			if (this.letterId && header.letterId !== this.letterId) {
				if (!replace) {
					foreign = true;
					continue;
				}
				this.codes = [];
			}
			if (this.has(header.index)) continue;
			this.codes.push(code);
			added++;
		}
		if (added > 0) this.#save();
		return { added, foreign };
	}

	reload(): void {
		try {
			const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Stored | null;
			if (stored && Date.now() - stored.savedAt < KEEP_FOR) this.codes = stored.codes;
			else localStorage.removeItem(STORAGE_KEY);
		} catch {
			// Storage can be blocked. Then the codes only live as long as this page.
		}
	}

	clear(): void {
		this.codes = [];
		try {
			localStorage.removeItem(STORAGE_KEY);
		} catch {
			// Nothing was stored.
		}
	}

	#save(): void {
		try {
			const stored: Stored = { savedAt: Date.now(), codes: this.codes };
			localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
		} catch {
			// See reload().
		}
	}
}

export const isCollectionChange = (event: StorageEvent): boolean => event.key === STORAGE_KEY;
