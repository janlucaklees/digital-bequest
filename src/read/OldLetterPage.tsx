import type { JSX } from '@solidjs/web';
import { createSignal, Show } from 'solid-js';
import { decodeMessage } from '../lib/old-letter/old-letter';
import { m } from '../paraglide/messages.js';
import { TextButton } from '../ui/elements';
import { emptyDraft, type Draft } from '../write/draft';
import { PasswordForm, type Unlock } from './PasswordForm';
import { QuietPage } from './QuietPage';

/** Opens papers printed before the notes had topics. They have to work for decades. */
export function OldLetterPage(props: {
	cipher: string;
	onChange: (draft: Draft) => void;
}): JSX.Element {
	const [text, setText] = createSignal('');
	const [isWithoutPassword, setIsWithoutPassword] = createSignal(false);
	// Until December 2026 a paper could be printed without a password. In rare cases no password also
	// turns a protected paper into random signs, so the form for the password stays.
	void decodeMessage(props.cipher, '').then((message) => {
		if (!message || text()) return;
		setText(message);
		setIsWithoutPassword(true);
	});
	const unlock: Unlock = async (password) => {
		const message = await decodeMessage(props.cipher, password);
		if (!message) return m.read_wrong;
		setText(message);
		setIsWithoutPassword(false);
		return null;
	};
	return (
		<QuietPage
			title={text() ? m.guide_title() : m.read_title()}
			intro={text() ? undefined : m.read_intro()}
		>
			<Show when={text()}>
				{/* Exactly as written: every sign and space can be part of a password, and I, l and 1 must look different. */}
				<pre class="mt-8 border-l-2 border-black pl-4 font-mono wrap-anywhere whitespace-pre-wrap">
					{text()}
				</pre>
				<TextButton
					class="mt-8"
					onClick={() => props.onChange({ ...emptyDraft(), texts: { other: text() } })}
				>
					{m.guide_change()}
				</TextButton>
			</Show>
			<Show when={!text() || isWithoutPassword()}>
				<Show when={isWithoutPassword()}>
					<p class="mt-12">{m.read_not_readable()}</p>
				</Show>
				<PasswordForm action={m.read_open()} unlock={unlock} />
			</Show>
		</QuietPage>
	);
}
