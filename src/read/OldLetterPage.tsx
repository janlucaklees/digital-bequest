import type { JSX } from '@solidjs/web';
import { createSignal, Show } from 'solid-js';
import { decodeMessage } from '../lib/old-letter/old-letter';
import { m } from '../paraglide/messages.js';
import { TextButton } from '../ui/elements';
import { emptyDraft, type Draft } from '../write/draft';
import { PasswordForm, type Unlock } from './PasswordForm';
import { QuietPage } from './QuietPage';
import { Words } from './Words';

/** Opens papers printed before the notes had topics. They have to work for decades. */
export function OldLetterPage(props: {
	cipher: string;
	onChange: (draft: Draft) => void;
}): JSX.Element {
	const [text, setText] = createSignal('');
	// Until December 2026 a paper could be printed without a password.
	void decodeMessage(props.cipher, '').then((message) => {
		if (message) setText(message);
	});
	const unlock: Unlock = async (password) => {
		const message = await decodeMessage(props.cipher, password);
		setText(message);
		return message ? null : m.read_wrong;
	};
	return (
		<QuietPage
			title={text() ? m.guide_title() : m.read_title()}
			intro={text() ? undefined : m.read_intro()}
		>
			<Show when={text()} fallback={<PasswordForm action={m.read_open()} unlock={unlock} />}>
				<div class="mt-8">
					<Words text={text()} />
				</div>
				<TextButton
					class="mt-8"
					onClick={() => props.onChange({ ...emptyDraft(), texts: { other: text() } })}
				>
					{m.guide_change()}
				</TextButton>
			</Show>
		</QuietPage>
	);
}
