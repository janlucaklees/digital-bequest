import type { JSX } from '@solidjs/web';
import { createStore, onSettled } from 'solid-js';
import { m } from '../paraglide/messages.js';
import { CrossMasthead } from '../ui/Masthead';
import { emptyDraft, type Draft } from './draft';
import { LetterStep } from './LetterStep';
import { PaperStep } from './PaperStep';
import { PasswordStep } from './PasswordStep';
import { TopicsStep } from './TopicsStep';

export function WritePage(props: { start?: Draft }): JSX.Element {
	const [draft, setDraft] = createStore<Draft>(props.start ?? emptyDraft());
	let hasChanged = false;

	const change = (apply: (draft: Draft) => void): void => {
		hasChanged = true;
		setDraft((current) => {
			apply(current);
		});
	};
	// Nothing is stored on this device, so closing the page would lose everything. That stays so after the
	// PDF: the browser does not tell whether it was really saved.
	onSettled(() => {
		const warn = (event: BeforeUnloadEvent): void => {
			if (hasChanged) event.preventDefault();
		};
		addEventListener('beforeunload', warn);
		return () => removeEventListener('beforeunload', warn);
	});

	return (
		<>
			<div class="print:hidden">
				<CrossMasthead />
				<main>
					<TopicsStep draft={draft} change={change} />
					<LetterStep draft={draft} change={change} />
					<PasswordStep draft={draft} change={change} />
					<PaperStep draft={draft} />
				</main>
			</div>
			{/* Printing this page would put notes and password on paper in plain text, beside a preview without codes. */}
			<p class="hidden p-5 print:block">{m.page_print_instead({ button: m.page_create() })}</p>
		</>
	);
}
