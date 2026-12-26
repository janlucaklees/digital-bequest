import type { JSX } from '@solidjs/web';
import { createSignal, flush, For, Show } from 'solid-js';
import { m } from '../paraglide/messages.js';
import {
	isNeededSoon,
	isPrintable,
	topicName,
	topicPrompts,
	topicQuestion,
	topicReminder,
	writingGroups,
	writingOrder,
	type Prompt,
	type TopicId
} from '../topics/catalogue';
import {
	fieldClass,
	Foldable,
	Label,
	leaveAlone,
	Note,
	PrimaryButton,
	scrollToTop,
	Section,
	Subheading,
	TextButton
} from '../ui/elements';
import { isWritten, type Draft } from './draft';
import { PromptButtons } from './PromptButtons';

type StepProps = { draft: Draft; change: (apply: (draft: Draft) => void) => void };

const buttonId = (id: TopicId): string => `topic-${id}`;

export function TopicsStep(props: StepProps): JSX.Element {
	const [openTopic, setOpenTopic] = createSignal<TopicId | null>(null);

	const lookedAt = (): number =>
		writingOrder.filter((id) => isWritten(props.draft, id) || props.draft.skipped[id]).length;
	const statusOf = (id: TopicId): string => {
		if (isWritten(props.draft, id)) return m.topic_written();
		return props.draft.skipped[id] ? m.topic_not_needed() : m.topic_open();
	};
	const toggle = (id: TopicId): void => {
		setOpenTopic((open) => (open === id ? null : id));
		flush();
		scrollToTop(buttonId(id));
	};
	const goToNext = (id: TopicId): void => {
		const next = writingOrder[writingOrder.indexOf(id) + 1] ?? null;
		setOpenTopic(next);
		flush();
		scrollToTop(next ? buttonId(next) : 'letter');
		if (next) document.getElementById(buttonId(next))?.focus({ preventScroll: true });
	};

	return (
		<Section id="topics" title={`1. ${m.topics_title()}`} intro={m.topics_intro()}>
			<p class="mt-4.5 text-[1.2rem]" role="status">
				{m.topics_looked({ done: lookedAt(), total: writingOrder.length })}
			</p>
			<For each={writingGroups}>
				{(group) => (
					<>
						<Subheading title={group.title()} intro={group.intro()} />
						<For each={group.topics}>
							{(id) => (
								<Foldable
									id={buttonId(id)}
									isOpen={openTopic() === id}
									title={topicName(id)}
									subtitle={topicQuestion(id)}
									status={statusOf(id)}
									isDone={isWritten(props.draft, id)}
									onToggle={() => toggle(id)}
								>
									<TopicEditor
										id={id}
										draft={props.draft}
										change={props.change}
										onNext={() => goToNext(id)}
									/>
								</Foldable>
							)}
						</For>
					</>
				)}
			</For>
		</Section>
	);
}

function TopicEditor(props: StepProps & { id: TopicId; onNext: () => void }): JSX.Element {
	let field!: HTMLTextAreaElement;
	const text = (): string => props.draft.texts[props.id] ?? '';

	const write = (value: string): void =>
		props.change((draft) => {
			draft.texts[props.id] = value;
			draft.skipped[props.id] = false;
		});
	const addPrompt = (prompt: Prompt): void => {
		// Only adds: a space at the end of the text can be the end of a password.
		const before = text().trim() && text();
		write(before + (before && !before.endsWith('\n') ? '\n' : '') + prompt.text);
		flush();
		field.focus();
		field.setSelectionRange(field.value.length, field.value.length);
	};
	const isUsed = (prompt: Prompt): boolean => {
		const start = prompt.text.split('\n')[0]!.trim();
		return !!start && text().includes(start);
	};
	const skip = (): void => {
		props.change((draft) => {
			draft.texts[props.id] = '';
			draft.skipped[props.id] = true;
		});
		props.onNext();
	};

	return (
		<>
			<PromptButtons prompts={topicPrompts(props.id)} isUsed={isUsed} onAdd={addPrompt} />
			<Label for={`text-${props.id}`}>{m.topic_own()}</Label>
			<textarea
				{...leaveAlone}
				ref={(element) => (field = element)}
				id={`text-${props.id}`}
				class={[fieldClass, 'field-sizing-content min-h-44 resize-y']}
				value={text()}
				onInput={(event) => write(event.currentTarget.value)}
			/>
			<Note>
				<b class="font-semibold">{m.topic_forgotten()}</b> {topicReminder(props.id)}
			</Note>
			<Show when={isPrintable(props.id)}>
				<label class="my-5.5 flex cursor-pointer items-start gap-3.5">
					<input
						type="checkbox"
						class="mt-1 size-7 flex-none cursor-pointer accent-black"
						checked={!!props.draft.printed[props.id]}
						onChange={(event) => {
							const isChecked = event.currentTarget.checked;
							props.change((draft) => {
								draft.printed[props.id] = isChecked;
							});
						}}
					/>
					<span>
						<b class="font-semibold">{m.topic_print()}</b> {m.topic_print_hint()}
						<Show when={isNeededSoon(props.id)}>
							{' '}
							<b class="font-semibold">{m.topic_print_soon_bold()}</b> {m.topic_print_soon()}
						</Show>
					</span>
				</label>
			</Show>
			<PrimaryButton onClick={() => props.onNext()}>
				{props.id === writingOrder.at(-1) ? m.topic_last() : m.topic_next()}
			</PrimaryButton>
			<Show when={!text().trim()}>
				<TextButton onClick={skip}>{m.topic_skip()}</TextButton>
			</Show>
		</>
	);
}
