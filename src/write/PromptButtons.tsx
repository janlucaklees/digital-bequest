import type { JSX } from '@solidjs/web';
import { For } from 'solid-js';
import { m } from '../paraglide/messages.js';
import type { Prompt } from '../topics/catalogue';

/** Things worth mentioning. A tap adds the start of a line to the text. */
export function PromptButtons(props: {
	prompts: Prompt[];
	isUsed?: (prompt: Prompt) => boolean;
	onAdd: (prompt: Prompt) => void;
}): JSX.Element {
	return (
		<div role="group" aria-label={m.topic_worth()}>
			<p class="mt-5.5 mb-2 font-semibold">{m.topic_worth()}</p>
			<div class="flex flex-wrap gap-2">
				<For each={props.prompts} keyed={false}>
					{(prompt) => (
						<button
							type="button"
							class={[
								'min-h-11 border border-black px-3 py-1.5 text-left text-base hover:underline hover:underline-offset-3',
								props.isUsed?.(prompt()) ? 'bg-black text-white' : 'bg-white'
							]}
							onClick={() => props.onAdd(prompt())}
						>
							{prompt().label}
						</button>
					)}
				</For>
			</div>
		</div>
	);
}
