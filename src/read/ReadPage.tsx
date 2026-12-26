import type { JSX } from '@solidjs/web';
import {
	createEffect,
	createMemo,
	createSignal,
	For,
	Match,
	onSettled,
	Show,
	Switch,
	untrack
} from 'solid-js';
import { codesIn, type Collection } from '../lib/letter/collection';
import {
	LetterReader,
	markOf,
	readHeader,
	type CodeHeader,
	type OpenedLetter
} from '../lib/letter/letter';
import { m } from '../paraglide/messages.js';
import { TextButton } from '../ui/elements';
import { toDraft, type Draft } from '../write/draft';
import { CodeCollector, type CodeState } from './CodeCollector';
import { Guide } from './Guide';
import { PasswordForm } from './PasswordForm';
import { QuietPage } from './QuietPage';

type Stage = 'collect' | 'password' | 'guide';

// Leaves a moment to see that the last code has arrived.
const PAUSE_AFTER_LAST_CODE = 700;

/** The survivor's way: collect the codes, enter the password, go through the notes. */
export function ReadPage(props: {
	collection: Collection;
	onChange: (draft: Draft) => void;
}): JSX.Element {
	// Never changes: another letter means another page.
	const collection = untrack(() => props.collection);
	const isOwn = ({ letterId }: CodeHeader): boolean => letterId === collection.letterId;
	const reader = new LetterReader();
	let password = '';

	const [codes, setCodes] = createSignal(collection.codes);
	const [otherLetters, setOtherLetters] = createSignal(collection.otherLetters);
	const [isStored, setIsStored] = createSignal(collection.stored);
	// The collection itself is not reactive.
	const showCollection = (): void => {
		setCodes(collection.codes);
		setOtherLetters(collection.otherLetters);
		setIsStored(collection.stored);
	};
	const [opened, setOpened] = createSignal<OpenedLetter | null>(null);
	const [isCollecting, setIsCollecting] = createSignal(
		Array.from({ length: collection.count }, (_, position) => position + 1).some(
			(index) => !collection.has(index)
		)
	);

	const [hasFailed, setHasFailed] = createSignal(false);
	// The codes seen since everything is being scanned once more. Otherwise all of them would count as
	// found from the start, and the page would go straight back to the password.
	const [seenAgain, setSeenAgain] = createSignal<number[] | null>(null);
	const markSeen = (scanned: string[]): void => {
		const own = scanned.map((code) => readHeader(code)!).filter(isOwn);
		setSeenAgain((seen) => {
			const added = own.map(({ index }) => index).filter((index) => !seen?.includes(index));
			return seen && added.length > 0 ? [...seen, ...added] : seen;
		});
	};

	const states = createMemo((): CodeState[] => {
		const damaged = opened()?.damaged ?? [];
		const again = seenAgain();
		codes();
		return Array.from({ length: collection.count }, (_, position) => {
			const index = position + 1;
			if (again) return again.includes(index) ? 'found' : 'missing';
			if (damaged.includes(index)) return 'damaged';
			return collection.has(index) ? 'found' : 'missing';
		});
	});
	const isComplete = (): boolean => states().every((state) => state === 'found');
	const stage = (): Stage => {
		if (isCollecting()) return 'collect';
		return opened() ? 'guide' : 'password';
	};

	const collectAgain = (): void => {
		if (isComplete()) setSeenAgain([]);
		setIsCollecting(true);
	};
	const finishCollecting = (): void => {
		setIsCollecting(false);
		setSeenAgain(null);
	};

	createEffect(
		() => isCollecting() && isComplete(),
		(isFinished) => {
			if (!isFinished) return;
			const timer = setTimeout(finishCollecting, PAUSE_AFTER_LAST_CODE);
			return () => clearTimeout(timer);
		}
	);
	createEffect(
		() => stage(),
		() => scrollTo(0, 0),
		{ defer: true }
	);

	const open = async (): Promise<boolean> => {
		let used: string;
		let letter: OpenedLetter | null;
		// Codes can arrive while the password is being worked on. Then it opens once more.
		do {
			const current = collection.codes;
			used = current.join('.');
			letter = await reader.open(current, password);
		} while (letter && used !== collection.codes.join('.'));
		setOpened(letter);
		return letter !== null;
	};
	const unlock = async (entered: string): Promise<(() => string) | null> => {
		password = entered;
		const isOpen = await open();
		setHasFailed(!isOpen);
		return isOpen ? null : m.read_wrong_or_damaged;
	};

	/** Takes over scanned codes and says what was wrong with them, if anything. */
	const take = (texts: string[]): (() => string) | null => {
		const scanned = texts.flatMap(codesIn);
		if (scanned.length === 0) return m.collect_unknown;
		const { added, changed, foreign } = collection.add(scanned);
		if (changed) showCollection();
		if (changed && !collection.stored)
			history.replaceState(null, '', collection.addressOf(collection.letterId));
		markSeen(scanned);
		if (added > 0) {
			navigator.vibrate?.(60);
			if (opened()) void open();
		}
		const mark = markOf(collection.letterId);
		return foreign ? () => m.collect_foreign({ mark }) : null;
	};

	const forget = (): void => {
		collection.clear();
		location.replace(location.pathname);
	};

	// Someone who scans with the normal camera gets a new tab for every code.
	onSettled(() => {
		collection.onNews = (news) => {
			// This tab must not keep the text either.
			if (news === 'forgotten') return location.reload();
			const known = codes();
			showCollection();
			markSeen(collection.codes.filter((code) => !known.includes(code)));
			if (opened()) void open();
		};
		// Codes may have arrived while the page was being built.
		showCollection();
		return () => {
			collection.onNews = null;
		};
	});

	const title = (): string =>
		({ collect: m.collect_title, password: m.read_title, guide: m.guide_title })[stage()]();
	const intro = (): string =>
		({ collect: m.collect_intro, password: m.read_intro, guide: m.guide_intro })[stage()]();

	return (
		<QuietPage title={title()} intro={intro()} isCompact={stage() === 'collect'}>
			<Switch>
				<Match when={stage() === 'collect'}>
					<CodeCollector
						states={states()}
						isStored={isStored()}
						onRead={take}
						onContinue={finishCollecting}
					/>
				</Match>
				<Match when={stage() === 'password'}>
					<PasswordForm action={m.read_open()} unlock={unlock} />
					<Show when={!isComplete() || hasFailed()}>
						<TextButton onClick={collectAgain}>
							{isComplete() ? m.read_scan_again() : m.read_scan_more()}
						</TextButton>
					</Show>
				</Match>
				<Match when={stage() === 'guide' && opened()}>
					{(letter) => (
						<Guide
							letter={letter()}
							onScanMore={collectAgain}
							onChange={() => props.onChange(toDraft(letter().pieces, password))}
							onForget={forget}
						/>
					)}
				</Match>
			</Switch>
			<Show when={stage() !== 'guide'}>
				<For each={otherLetters()}>
					{(id) => (
						<TextButton
							onClick={() => {
								location.hash = collection.addressOf(id);
							}}
						>
							{m.read_other()} ({markOf(id)})
						</TextButton>
					)}
				</For>
			</Show>
		</QuietPage>
	);
}
