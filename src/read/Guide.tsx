import type { JSX } from '@solidjs/web';
import { createMemo, createSignal, flush, For, Show } from 'solid-js';
import type { OpenedLetter, Piece } from '../lib/letter/letter';
import { m } from '../paraglide/messages.js';
import {
	findTopicByName,
	readingPhases,
	topicHelp,
	topicName,
	type TopicId
} from '../topics/catalogue';
import {
	Foldable,
	Note,
	PrimaryButton,
	scrollToTop,
	SecondaryButton,
	Subheading,
	TextButton
} from '../ui/elements';
import { isSettings } from '../write/draft';
import { Words } from './Words';

/** One topic of the letter. `id` is missing when this version does not know its name. */
type Entry = { key: string; id?: TopicId; title: string; pieces: Piece[] };

function groupByTopic(pieces: Piece[]): Entry[] {
	const entries = new Map<string, Entry>();
	for (const piece of pieces.filter((part) => !isSettings(part))) {
		const id = findTopicByName(piece.title);
		const key = id ?? piece.title;
		const entry = entries.get(key);
		if (entry) entry.pieces.push(piece);
		else entries.set(key, { key, id, title: piece.title, pieces: [piece] });
	}
	return [...entries.values()];
}

const titleOf = (entry: Entry): string => (entry.id ? topicName(entry.id) : entry.title);
const buttonId = (entry: Entry): string => `notes-${entry.key}`;

/** The notes as steps in the order in which the survivors need them. */
export function Guide(props: {
	letter: OpenedLetter;
	onScanMore: () => void;
	onChange: () => void;
	onForget: () => void;
}): JSX.Element {
	const phases = createMemo(() => {
		const entries = groupByTopic(props.letter.pieces);
		return readingPhases
			.map((phase, position) => ({
				...phase,
				entries: [
					...phase.topics.flatMap((id) => entries.filter((entry) => entry.id === id)),
					...(position === readingPhases.length - 1 ? entries.filter((entry) => !entry.id) : [])
				]
			}))
			.filter((phase) => phase.entries.length > 0);
	});
	const steps = (): Entry[] => phases().flatMap((phase) => phase.entries);
	const [openKey, setOpenKey] = createSignal<string | null>(() => steps()[0]?.key ?? null);
	const [done, setDone] = createSignal<string[]>([]);
	const [showsAll, setShowsAll] = createSignal(false);

	const isDone = (entry: Entry): boolean => done().includes(entry.key);
	const toggle = (entry: Entry): void => {
		setOpenKey((open) => (open === entry.key ? null : entry.key));
		flush();
		scrollToTop(buttonId(entry));
	};
	const finish = (entry: Entry): void => {
		const all = steps();
		const next = all[all.findIndex(({ key }) => key === entry.key) + 1];
		setDone((keys) => [...new Set([...keys, entry.key])]);
		setOpenKey(next?.key ?? null);
		flush();
		if (!next) return;
		scrollToTop(buttonId(next));
		document.getElementById(buttonId(next))?.focus({ preventScroll: true });
	};
	// This text gets printed and passed on without the page around it, so it has to say itself what is missing.
	const asOneText = (): string => {
		const note = (text: string): string => m.guide_all_note({ text });
		const textOf = (piece: Piece): string[] => [
			...(piece.missingBefore ? [note(m.read_gap())] : []),
			piece.text,
			...(piece.missingAfter ? [note(m.read_gap_after())] : [])
		];
		const topics = steps().map((entry) =>
			[titleOf(entry), ...entry.pieces.flatMap(textOf)].join('\n')
		);
		const isComplete = props.letter.missing.length === 0;
		return [...(isComplete ? [] : [note(m.guide_all_incomplete())]), ...topics].join('\n\n');
	};

	return (
		<>
			<Show when={props.letter.missing.length > 0}>
				<Note>
					{m.read_missing()}
					<TextButton onClick={() => props.onScanMore()}>{m.read_scan_more()}</TextButton>
				</Note>
			</Show>
			<Show when={steps().length === 0}>
				<p class="mt-8 font-semibold">{m.guide_none()}</p>
			</Show>
			<Show
				when={!showsAll()}
				fallback={
					<>
						<h3 class="mt-12 text-[1.75rem] leading-[1.2] font-light">{m.guide_all_title()}</h3>
						<p class="mt-2">{m.guide_all_intro()}</p>
						<pre class="mt-6 border-2 border-black px-5.5 py-6 font-sans wrap-anywhere whitespace-pre-wrap">
							{asOneText()}
						</pre>
						<SecondaryButton onClick={() => setShowsAll(false)}>{m.guide_back()}</SecondaryButton>
					</>
				}
			>
				<Note class="mt-8.5">
					<b class="font-semibold">{m.guide_dont()}</b>
					<ul class="mt-1 list-disc space-y-1.5 pl-5">
						<li>{m.guide_dont_1()}</li>
						<li>{m.guide_dont_2()}</li>
						<li>{m.guide_dont_3()}</li>
					</ul>
				</Note>
				<For each={phases()} keyed={(phase) => phase.title}>
					{(phase) => (
						<>
							<Subheading title={phase().title()} intro={phase().intro()} />
							<For each={phase().entries} keyed={(entry) => entry.key}>
								{(entry) => (
									<Foldable
										id={buttonId(entry())}
										isOpen={openKey() === entry().key}
										title={titleOf(entry())}
										status={isDone(entry()) ? m.guide_done() : ''}
										isDone={isDone(entry())}
										onToggle={() => toggle(entry())}
									>
										<Step entry={entry()} onDone={() => finish(entry())} />
									</Foldable>
								)}
							</For>
						</>
					)}
				</For>
				<p class="mt-8.5" role="status">
					{m.guide_progress({ done: done().length, total: steps().length })}
				</p>
				<SecondaryButton onClick={() => setShowsAll(true)}>{m.guide_all()}</SecondaryButton>
			</Show>
			<Show when={props.letter.missing.length === 0}>
				<TextButton class="mt-4" onClick={() => props.onChange()}>
					{m.guide_change()}
				</TextButton>
			</Show>
			<TextButton onClick={() => props.onForget()}>{m.read_forget()}</TextButton>
		</>
	);
}

function Step(props: { entry: Entry; onDone: () => void }): JSX.Element {
	return (
		<>
			<Show when={props.entry.id && topicHelp(props.entry.id)}>
				{(help) => <p class="mb-1.5">{help()}</p>}
			</Show>
			<p class="mt-5.5 mb-2 font-semibold">{m.guide_words()}</p>
			<For each={props.entry.pieces}>
				{(piece) => (
					<>
						<Show when={piece.missingBefore}>
							<Note>{m.read_gap()}</Note>
						</Show>
						<Words text={piece.text} />
						<Show when={piece.missingAfter}>
							<Note>{m.read_gap_after()}</Note>
						</Show>
					</>
				)}
			</For>
			<PrimaryButton onClick={() => props.onDone()}>{m.guide_next()}</PrimaryButton>
		</>
	);
}
