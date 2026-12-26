import type { JSX } from '@solidjs/web';
import { createEffect, createMemo, createSignal, For, onSettled, Show, snapshot } from 'solid-js';
import { locale } from '../i18n/locale';
import { createMeasure, drawPage, loadPaperFonts } from '../paper/draw';
import { layoutPaper, type PageLayout } from '../paper/layout';
import { m } from '../paraglide/messages.js';
import { keyTopics, topicName, writingOrder } from '../topics/catalogue';
import {
	Alarm,
	Note,
	PrimaryButton,
	scrollToTop,
	Section,
	SecondaryButton,
	TextButton
} from '../ui/elements';
import { isWritten, type Draft } from './draft';
import { countCodes, readablePart } from './paper-content';
import { findPasswordProblem, MIN_PASSWORD_LENGTH } from './password';

type Problem = { text: string; section: string };
type Output =
	| { state: 'none' }
	| { state: 'creating' }
	| { state: 'failed' }
	| { state: 'ready'; url: string };

const listOf = (names: string[]): string =>
	new Intl.ListFormat(locale(), { type: 'conjunction' }).format(names);

const FILE_NAME = 'digital-bequest.pdf';

function saveFile(url: string): void {
	const link = document.createElement('a');
	link.href = url;
	link.download = FILE_NAME;
	link.click();
}

export function PaperStep(props: { draft: Draft; onSaved: () => void }): JSX.Element {
	const [output, setOutput] = createSignal<Output>({ state: 'none' });
	const codeCount = createMemo(() => countCodes(props.draft));

	const problems = (): Problem[] => {
		const found: Problem[] = [];
		const written = writingOrder.filter((id) => isWritten(props.draft, id));
		if (written.length === 0) found.push({ text: m.problem_empty(), section: 'topics' });
		if (codeCount() === null) {
			const longest = written
				.toSorted((a, b) => props.draft.texts[b]!.length - props.draft.texts[a]!.length)
				.slice(0, 3)
				.map((id) => topicName(id));
			found.push({
				text: m.problem_long({ topics: listOf(longest) }),
				section: 'topics'
			});
		}
		const password = findPasswordProblem(props.draft.password, props.draft.repetition);
		if (password) {
			const text = {
				missing: m.problem_no_password(),
				short: m.problem_short({ length: MIN_PASSWORD_LENGTH }),
				different: m.problem_differ()
			}[password];
			found.push({ text, section: 'password' });
		}
		return found;
	};
	const stillOpen = (): string[] =>
		keyTopics
			.filter((id) => !isWritten(props.draft, id) && !props.draft.skipped[id])
			.map((id) => topicName(id));

	const discard = (): void => {
		setOutput((current) => {
			if (current.state === 'ready') URL.revokeObjectURL(current.url);
			return { state: 'none' };
		});
	};
	let attempt = 0;
	// A finished paper must not stay on offer once anything on it has changed.
	createEffect(
		() => JSON.stringify([props.draft, readablePart(props.draft)]),
		() => {
			attempt++;
			discard();
		},
		{ defer: true }
	);

	const create = async (): Promise<void> => {
		const current = ++attempt;
		setOutput({ state: 'creating' });
		try {
			const { createPaper } = await import('./create-paper');
			const url = URL.createObjectURL(await createPaper(snapshot(props.draft) as Draft));
			// The author went on writing in the meantime.
			if (current !== attempt) return URL.revokeObjectURL(url);
			setOutput({ state: 'ready', url });
			saveFile(url);
			props.onSaved();
		} catch (error) {
			console.error(error);
			if (current === attempt) setOutput({ state: 'failed' });
		}
	};
	const readyUrl = (): string | false => {
		const current = output();
		return current.state === 'ready' && current.url;
	};

	return (
		<Section id="paper" title={`4. ${m.page_title()}`}>
			<div aria-live="polite">
				<For each={problems()} keyed={(problem) => problem.text}>
					{(problem) => (
						<Alarm>
							<p>{problem().text}</p>
							<TextButton onClick={() => scrollToTop(problem().section)}>
								{m.problem_go()}
							</TextButton>
						</Alarm>
					)}
				</For>
				<Show when={stillOpen().length > 0}>
					<Note>{m.problem_still({ topics: listOf(stillOpen()) })}</Note>
				</Show>
			</div>
			<Preview draft={props.draft} codeCount={codeCount() ?? 1} />
			<PrimaryButton
				class="mt-11 p-6.5 text-[1.5rem]"
				disabled={problems().length > 0 || output().state === 'creating'}
				onClick={() => void create()}
			>
				{m.page_create()}
			</PrimaryButton>
			<div role="status" class="mt-4">
				<Show when={output().state === 'creating'}>{m.page_creating()}</Show>
				<Show when={output().state === 'failed'}>
					<Alarm>{m.page_failed()}</Alarm>
				</Show>
				<Show when={readyUrl()}>
					{(url) => (
						<>
							<p class="font-semibold">{m.page_ready()}</p>
							<SecondaryButton onClick={() => saveFile(url())}>{m.page_save()}</SecondaryButton>
						</>
					)}
				</Show>
			</div>
			<h3 class="mt-16 text-[1.75rem] leading-[1.2] font-light">{m.after_title()}</h3>
			<ol class="mt-3.5 list-decimal space-y-1.5 pl-5">
				<li>{m.after_1()}</li>
				<li>{m.after_2()}</li>
				<li>{m.after_3()}</li>
				<li>{m.after_4()}</li>
			</ol>
		</Section>
	);
}

/** The paper as it will be printed. The codes stay empty until there is a password to protect them. */
function Preview(props: { draft: Draft; codeCount: number }): JSX.Element {
	const [measure, setMeasure] = createSignal<ReturnType<typeof createMeasure> | null>(null, {
		ownedWrite: true
	});
	onSettled(() => {
		void loadPaperFonts().then(() => setMeasure(() => createMeasure()));
	});
	const pages = createMemo((): PageLayout[] => {
		const measureText = measure();
		if (!measureText) return [];
		return layoutPaper({ ...readablePart(props.draft), codeCount: props.codeCount }, measureText);
	});
	const summary = (): string => {
		if (props.codeCount === 1) return m.page_codes_one();
		return pages().length === 1
			? m.page_codes_page({ count: props.codeCount })
			: m.page_codes_pages({ count: props.codeCount, pages: pages().length });
	};

	return (
		<>
			<p class="mt-8">
				{summary()} {m.page_no_code()}
			</p>
			<For each={pages()} keyed={false}>
				{(page, index) => <PreviewPage layout={page()} page={index + 1} pages={pages().length} />}
			</For>
		</>
	);
}

function PreviewPage(props: { layout: PageLayout; page: number; pages: number }): JSX.Element {
	let canvas!: HTMLCanvasElement;
	createEffect(
		() => ({
			layout: props.layout,
			number: { page: props.page, pages: props.pages },
			label: m.page_preview({ page: props.page, pages: props.pages })
		}),
		({ layout, number }) => drawPage(canvas, layout, number, 'outline')
	);
	return (
		<canvas
			ref={(element) => (canvas = element)}
			width="1410"
			height="1994"
			role="img"
			aria-label={m.page_preview({ page: props.page, pages: props.pages })}
			class="mt-8 block w-full border border-black"
		/>
	);
}
