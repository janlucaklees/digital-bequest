import type { JSX } from '@solidjs/web';
import { createSignal, For } from 'solid-js';
import { m } from '../paraglide/messages.js';
import { readLines } from './said';

/** What the author wrote, exactly as written. Passwords and the like get a button to copy them. */
export function Words(props: { text: string }): JSX.Element {
	return (
		<div class="border-l-2 border-black pl-4 wrap-anywhere">
			<For each={readLines(props.text)}>
				{(line) =>
					line.kind === 'value' ? (
						<Value label={line.label} value={line.value} />
					) : (
						<p class="my-2.5 whitespace-pre-wrap">{line.text}</p>
					)
				}
			</For>
		</div>
	);
}

function Value(props: { label: string; value: string }): JSX.Element {
	const [isCopied, setIsCopied] = createSignal(false);
	const copy = async (): Promise<void> => {
		// Refused by the browser: the value stays readable, and the button does not claim success.
		const copied = await navigator.clipboard.writeText(props.value).then(
			() => true,
			() => false
		);
		setIsCopied(copied);
	};
	return (
		<div class="my-3.5 flex flex-wrap items-center gap-x-3.5 gap-y-0.5">
			<span class="flex-[1_0_100%] text-[1.05rem] font-semibold">{props.label}</span>
			<code class="min-w-0 flex-[1_1_55%] font-mono text-[1.25rem] leading-[1.45] font-medium whitespace-pre-wrap">
				{props.value}
			</code>
			<button
				type="button"
				class="min-h-11 border-2 border-black px-3.5 py-1.5 text-base hover:underline"
				aria-label={`${m.guide_copy()}: ${props.label}`}
				onClick={() => void copy()}
			>
				{isCopied() ? m.guide_copied() : m.guide_copy()}
			</button>
		</div>
	);
}
