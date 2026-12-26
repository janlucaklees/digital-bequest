import { readHeader } from './letter';

const STORAGE_KEY = 'digital-bequest:collected';
const KEEP_FOR = 24 * 60 * 60 * 1000;

type Letters = Record<string, { savedAt: number; codes: string[] }>;

/** The codes contained in a scanned address or in the part of the address after the #. */
export function codesIn(text: string): string[] {
	const fragment = text.slice(text.indexOf('#') + 1).replace(/^edit\./, '');
	return (
		fragment
			.split('.')
			// Links that get passed on pick up signs at the end.
			.map((code) => /^[\w-]*/.exec(code)![0])
			.filter((code) => readHeader(code) !== null)
	);
}

/**
 * The codes scanned so far, still encrypted, separately for every letter. They are kept in the
 * browser, so that someone who scans every code with the normal camera, which opens a new tab each
 * time, collects them too. Different copies of one code are all kept: one of them may be damaged.
 */
export class Collection {
	#letters: Letters = {};
	/** False when the browser refuses to store anything. */
	stored = true;

	constructor(public letterId: string) {
		this.reload();
	}

	get codes(): string[] {
		return this.#letters[this.letterId]?.codes ?? [];
	}

	get count(): number {
		return Math.max(0, ...this.codes.map((code) => readHeader(code)!.count));
	}

	get otherLetters(): string[] {
		return Object.keys(this.#letters).filter((id) => id !== this.letterId);
	}

	has(index: number): boolean {
		return this.codes.some((code) => readHeader(code)!.index === index);
	}

	/** Adds codes. `added`: new for this letter, `changed`: new at all, `foreign`: of another letter. */
	add(codes: string[]): { added: number; changed: boolean; foreign: boolean } {
		// Another tab may have collected something in the meantime.
		this.reload();
		let added = 0;
		let changed = false;
		let foreign = false;
		for (const code of codes) {
			const header = readHeader(code);
			if (!header) continue;
			const isOwn = header.letterId === this.letterId;
			foreign ||= !isOwn;
			const letter = (this.#letters[header.letterId] ??= { savedAt: Date.now(), codes: [] });
			if (letter.codes.includes(code)) continue;
			letter.codes.push(code);
			changed = true;
			if (isOwn) added++;
		}
		if (changed) this.#save();
		return { added, changed, foreign };
	}

	reload(): void {
		if (!this.stored) return;
		try {
			const letters = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Letters;
			this.#letters = Object.fromEntries(
				Object.entries(letters).filter(([, { savedAt }]) => Date.now() - savedAt < KEEP_FOR)
			);
		} catch {
			this.stored = false;
		}
	}

	/** Forgets every letter, here and in the other tabs. */
	clear(): void {
		this.#letters = {};
		try {
			localStorage.removeItem(STORAGE_KEY);
		} catch {
			// Nothing was stored.
		}
	}

	#save(): void {
		try {
			localStorage.setItem(STORAGE_KEY, JSON.stringify(this.#letters));
		} catch {
			// The codes then only live as long as this page.
			this.stored = false;
		}
	}
}

export const isCollectionChange = (event: StorageEvent): boolean =>
	event.key === STORAGE_KEY || event.key === null;
