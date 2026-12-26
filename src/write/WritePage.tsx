import type { JSX } from '@solidjs/web';
import { createStore, onSettled } from 'solid-js';
import { CrossMasthead } from '../ui/Masthead';
import { emptyDraft, type Draft } from './draft';
import { LetterStep } from './LetterStep';
import { PaperStep } from './PaperStep';
import { PasswordStep } from './PasswordStep';
import { TopicsStep } from './TopicsStep';

export function WritePage(props: { start?: Draft }): JSX.Element {
	const [draft, setDraft] = createStore<Draft>(props.start ?? emptyDraft());
	let hasUnsavedText = false;

	const change = (apply: (draft: Draft) => void): void => {
		hasUnsavedText = true;
		setDraft((current) => {
			apply(current);
		});
	};
	// Nothing is stored on this device, so closing the page would lose everything.
	onSettled(() => {
		const warn = (event: BeforeUnloadEvent): void => {
			if (hasUnsavedText) event.preventDefault();
		};
		addEventListener('beforeunload', warn);
		return () => removeEventListener('beforeunload', warn);
	});

	return (
		<>
			<CrossMasthead />
			<main>
				<TopicsStep draft={draft} change={change} />
				<LetterStep draft={draft} change={change} />
				<PasswordStep draft={draft} change={change} />
				<PaperStep
					draft={draft}
					onSaved={() => {
						hasUnsavedText = false;
					}}
				/>
			</main>
		</>
	);
}
