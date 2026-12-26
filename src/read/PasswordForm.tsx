import type { JSX } from '@solidjs/web';
import { createSignal, Show } from 'solid-js';
import { m } from '../paraglide/messages.js';
import { Alarm, fieldClass, Label, leaveAlone, PrimaryButton } from '../ui/elements';

/** Says what went wrong, or null when the notes are open. */
export type Unlock = (password: string) => Promise<(() => string) | null>;

export function PasswordForm(props: { action: string; unlock: Unlock }): JSX.Element {
	const [password, setPassword] = createSignal('');
	const [isOpening, setIsOpening] = createSignal(false);
	const [problem, setProblem] = createSignal<{ text: () => string } | null>(null);

	const submit = async (event: SubmitEvent): Promise<void> => {
		event.preventDefault();
		if (isOpening()) return;
		// Spaces alone could be a password in the first version.
		if (!password()) {
			setProblem({ text: m.read_empty });
			return;
		}
		setProblem(null);
		setIsOpening(true);
		const failure = await props.unlock(password()).catch((error: unknown) => {
			console.error(error);
			return m.read_failed;
		});
		setIsOpening(false);
		if (failure) setProblem({ text: failure });
	};

	return (
		<form onSubmit={(event) => void submit(event)}>
			<Label for="password">{m.password_label()}</Label>
			<input
				{...leaveAlone}
				id="password"
				type="text"
				class={[fieldClass, 'text-[1.3rem]']}
				value={password()}
				onInput={(event) => setPassword(event.currentTarget.value)}
			/>
			<p class="mt-2 text-[1.05rem]">{m.read_password_hint()}</p>
			<Show when={problem()}>{(found) => <Alarm>{found().text()}</Alarm>}</Show>
			<PrimaryButton type="submit" disabled={isOpening()}>
				{props.action}
			</PrimaryButton>
			<p role="status" class="mt-4">
				<Show when={isOpening()}>{m.read_opening()}</Show>
			</p>
		</form>
	);
}
