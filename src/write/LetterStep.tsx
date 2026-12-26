import type { JSX } from '@solidjs/web';
import { flush } from 'solid-js';
import { m } from '../paraglide/messages.js';
import type { Prompt } from '../topics/catalogue';
import { fieldClass, Label, leaveAlone, Section } from '../ui/elements';
import type { Draft } from './draft';
import { PromptButtons } from './PromptButtons';

export function LetterStep(props: {
	draft: Draft;
	change: (apply: (draft: Draft) => void) => void;
}): JSX.Element {
	let field!: HTMLTextAreaElement;
	const letter = (): string => props.draft.letter ?? m.letter_default();
	const prompts = (): Prompt[] => [
		{ label: m.letter_chip_1_label(), text: m.letter_chip_1_text() },
		{ label: m.letter_chip_2_label(), text: m.letter_chip_2_text() },
		{ label: m.letter_chip_3_label(), text: m.letter_chip_3_text() }
	];
	const write = (value: string): void =>
		props.change((draft) => {
			draft.letter = value;
		});
	const addPrompt = (prompt: Prompt): void => {
		write(letter().trimEnd() + prompt.text);
		flush();
		field.focus();
		field.setSelectionRange(field.value.length, field.value.length);
	};

	return (
		<Section id="letter" title={`2. ${m.letter_title()}`} intro={m.letter_intro()}>
			<PromptButtons prompts={prompts()} onAdd={addPrompt} />
			<Label for="letter-text">{m.letter_label()}</Label>
			<textarea
				{...leaveAlone}
				ref={(element) => (field = element)}
				id="letter-text"
				class={[fieldClass, 'field-sizing-content min-h-44 resize-y']}
				value={letter()}
				onInput={(event) => write(event.currentTarget.value)}
			/>
		</Section>
	);
}
