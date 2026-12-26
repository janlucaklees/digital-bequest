import { readHeader, type CodeHeader } from './letter';

// Every code has an entry of its own, so tabs that save at the same moment cannot overwrite each other.
const CODE_KEY = 'digital-bequest:code:';
// Written for a moment to tell the other tabs that the notes were removed on purpose.
const FORGOTTEN_KEY = 'digital-bequest:forgotten';
// Until December 2026 all codes shared this entry.
const SHARED_KEY = 'digital-bequest:collected';
const KEEP_FOR = 24 * 60 * 60 * 1000;
const LOOK_EVERY = 1000;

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

const storedKeys = (): string[] =>
	Array.from({ length: localStorage.length }, (_, position) => localStorage.key(position)!).filter(
		(key) => key.startsWith(CODE_KEY)
	);

function splitSharedEntry(): void {
	const shared = localStorage.getItem(SHARED_KEY);
	if (!shared) return;
	localStorage.removeItem(SHARED_KEY);
	const letters = JSON.parse(shared) as Record<string, { savedAt: number; codes: string[] }>;
	for (const { savedAt, codes } of Object.values(letters))
		for (const code of codes) localStorage.setItem(CODE_KEY + code, String(savedAt));
}

/** Reads what is stored and removes what is too old. A letter expires as a whole, with its first code. */
function readStored(): string[] {
	splitSharedEntry();
	const letters = new Map<string, { savedAt: number; codes: string[] }>();
	for (const key of storedKeys()) {
		const code = key.slice(CODE_KEY.length);
		const letterId = readHeader(code)?.letterId ?? '';
		const letter = letters.get(letterId) ?? { savedAt: Infinity, codes: [] };
		letter.savedAt = Math.min(letter.savedAt, Number(localStorage.getItem(key)));
		letter.codes.push(code);
		letters.set(letterId, letter);
	}
	return [...letters.values()].flatMap(({ savedAt, codes }) => {
		if (Date.now() - savedAt < KEEP_FOR) return codes;
		for (const code of codes) localStorage.removeItem(CODE_KEY + code);
		return [];
	});
}

/** Runs at every start of the app, so nothing stays on the device longer than promised. */
export function removeExpiredCodes(): void {
	try {
		readStored();
	} catch {
		// Nothing can be stored here.
	}
}

/** Whether another tab has collected something. Codes that expire are no reason to do anything. */
const isNewCode = ({ key, newValue }: StorageEvent): boolean =>
	!!key?.startsWith(CODE_KEY) && newValue !== null;

/** Whether the notes were removed in another tab. Without a key, everything was removed. */
const isForgotten = ({ key, newValue }: StorageEvent): boolean =>
	key === null || (key === FORGOTTEN_KEY && newValue !== null);

/**
 * The codes scanned so far, still encrypted, separately for every letter. They are kept in the
 * browser, so that someone who scans every code with the normal camera, which opens a new tab each
 * time, collects them too. Different copies of one code are all kept: one of them may be damaged.
 */
export class Collection {
	// What this page has seen stays as long as it is open, even when the stored codes expire.
	#seen = new Map<string, CodeHeader>();
	/** False when the browser refuses to store anything. */
	stored = true;
	/** Hears when another tab has collected codes or removed the notes. */
	onNews: ((news: 'codes' | 'forgotten') => void) | null = null;

	constructor(public letterId: string) {
		// Before anything is read, or codes that other tabs save in between would go unnoticed.
		addEventListener('storage', (event: StorageEvent) => {
			if (isForgotten(event)) this.onNews?.('forgotten');
			if (!isNewCode(event)) return;
			this.#reload();
			this.onNews?.('codes');
		});
		this.#reload();
		// Firefox passes on what a tab saves only when its task ends, and reports it only when somebody was
		// already listening as the task began. A tab that opens in between never hears of the code.
		setInterval(() => {
			const known = this.#seen.size;
			this.#reload();
			if (this.#seen.size > known) this.onNews?.('codes');
		}, LOOK_EVERY);
	}

	codesOf(letterId: string): string[] {
		return [...this.#seen]
			.filter(([, header]) => header.letterId === letterId)
			.map(([code]) => code);
	}

	/**
	 * The part of the address that opens a letter. When nothing can be stored, every other code travels
	 * along, so changing to another paper and back loses none.
	 */
	addressOf(letterId: string): string {
		const others = this.stored
			? []
			: [...this.#seen.keys()].filter((code) => this.#seen.get(code)!.letterId !== letterId);
		return `#${[...this.codesOf(letterId), ...others].join('.')}`;
	}

	get codes(): string[] {
		return this.codesOf(this.letterId);
	}

	get count(): number {
		return Math.max(0, ...this.codes.map((code) => this.#seen.get(code)!.count));
	}

	get otherLetters(): string[] {
		const letters = new Set([...this.#seen.values()].map(({ letterId }) => letterId));
		letters.delete(this.letterId);
		return [...letters];
	}

	has(index: number): boolean {
		return this.codes.some((code) => this.#seen.get(code)!.index === index);
	}

	/** Adds codes. `added`: new for this letter, `changed`: new at all, `foreign`: of another letter. */
	add(codes: string[]): { added: number; changed: boolean; foreign: boolean } {
		// Removes what has expired, or it would take the new codes of its letter with it.
		this.#reload();
		let added = 0;
		let changed = false;
		let foreign = false;
		for (const code of codes) {
			const header = readHeader(code);
			if (!header) continue;
			const isOwn = header.letterId === this.letterId;
			foreign ||= !isOwn;
			this.#save(code);
			if (this.#seen.has(code)) continue;
			this.#seen.set(code, header);
			changed = true;
			if (isOwn) added++;
		}
		return { added, changed, foreign };
	}

	/** Takes over what other tabs have collected. */
	#reload(): void {
		if (!this.stored) return;
		try {
			for (const code of readStored()) this.#seen.set(code, readHeader(code)!);
		} catch {
			this.stored = false;
		}
	}

	/** Forgets every letter, here and in the other tabs. */
	clear(): void {
		this.#seen.clear();
		try {
			for (const key of storedKeys()) localStorage.removeItem(key);
			localStorage.setItem(FORGOTTEN_KEY, 'now');
			localStorage.removeItem(FORGOTTEN_KEY);
		} catch {
			// Nothing was stored.
		}
	}

	#save(code: string): void {
		if (!this.stored) return;
		try {
			const key = CODE_KEY + code;
			if (localStorage.getItem(key) === null) localStorage.setItem(key, String(Date.now()));
		} catch {
			// The codes then only live as long as this page.
			this.stored = false;
		}
	}
}
