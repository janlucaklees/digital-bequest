import type { JSX } from '@solidjs/web';
import { createSignal, Show } from 'solid-js';
import { m } from '../paraglide/messages.js';
import { Alarm, fieldClass, Label, leaveAlone, Note, Section, TextButton } from '../ui/elements';
import type { Draft } from './draft';
import { findPasswordProblem, MIN_PASSWORD_LENGTH } from './password';
import { suggestPassword } from './suggest-password';

export function PasswordStep(props: {
	draft: Draft;
	change: (apply: (draft: Draft) => void) => void;
}): JSX.Element {
	const [isVisible, setIsVisible] = createSignal(false);
	const type = (): string => (isVisible() ? 'text' : 'password');
	const suggest = (): void => {
		const password = suggestPassword();
		props.change((draft) => {
			draft.password = password;
			draft.repetition = password;
		});
		// It has to be passed on, so it has to be seen.
		setIsVisible(true);
	};
	// Nobody is told off in the middle of typing: too short counts once the field is left.
	const [hasLeft, setHasLeft] = createSignal(false);
	const problem = (): string | null => {
		const { password, repetition } = props.draft;
		const found = findPasswordProblem(password, repetition);
		if (found === 'short' && hasLeft()) return m.problem_short({ length: MIN_PASSWORD_LENGTH });
		return found === 'different' && repetition ? m.problem_differ() : null;
	};

	return (
		<Section id="password" title={`3. ${m.password_title()}`} intro={m.password_intro()}>
			<Label for="password-new">{m.password_label()}</Label>
			<input
				{...leaveAlone}
				id="password-new"
				type={type()}
				autocomplete="new-password"
				class={[fieldClass, 'text-[1.3rem]']}
				value={props.draft.password}
				onInput={(event) => {
					const { value } = event.currentTarget;
					props.change((draft) => {
						draft.password = value;
					});
				}}
				onBlur={() => setHasLeft(true)}
			/>
			<div class="flex flex-wrap gap-x-6">
				<TextButton onClick={suggest}>{m.password_suggest()}</TextButton>
				<TextButton onClick={() => setIsVisible((visible) => !visible)}>
					{isVisible() ? m.password_hide() : m.password_show()}
				</TextButton>
			</div>
			<Label for="password-repeat">{m.password_repeat()}</Label>
			<input
				{...leaveAlone}
				id="password-repeat"
				type={type()}
				autocomplete="new-password"
				class={[fieldClass, 'text-[1.3rem]']}
				value={props.draft.repetition}
				onInput={(event) => {
					const { value } = event.currentTarget;
					props.change((draft) => {
						draft.repetition = value;
					});
				}}
			/>
			<Note>{m.password_save()}</Note>
			<Show when={problem()}>{(text) => <Alarm>{text()}</Alarm>}</Show>
		</Section>
	);
}
