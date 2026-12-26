import type { JSX } from '@solidjs/web';
import { createSignal, For, Show } from 'solid-js';
import { m } from '../paraglide/messages.js';
import { TextButton } from '../ui/elements';
import { readLines } from './said';

/** What the author wrote. Passwords and the like get a button to copy them. */
export function Words(props: { text: string }): JSX.Element {
	return (
		<div class="border-l-2 border-black pl-4 wrap-anywhere">
			<For each={readLines(props.text)}>
				{(line) =>
					line.kind === 'value' ? (
						<Value label={line.label} value={line.value} exact={line.exact} />
					) : (
						<p class="my-2.5 whitespace-pre-wrap">{line.text}</p>
					)
				}
			</For>
		</div>
	);
}

function Value(props: { label: string; value: string; exact?: string }): JSX.Element {
	const [copied, setCopied] = createSignal<string | null>(null);
	const copy = async (text: string): Promise<void> => {
		// Refused by the browser: the value stays readable, and the button does not claim success.
		const isCopied = await navigator.clipboard.writeText(text).then(
			() => true,
			() => false
		);
		setCopied(isCopied ? text : null);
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
				onClick={() => void copy(props.value)}
			>
				{copied() === props.value ? m.guide_copied() : m.guide_copy()}
			</button>
			{/* Phones like to add a space by themselves, so the value comes without it. But it can be meant. */}
			<Show when={props.exact}>
				{(exact) => (
					<div class="flex-[1_0_100%] text-[1.05rem]">
						<Show when={/^\s/.test(exact())}>
							<p>{m.guide_space_before()}</p>
						</Show>
						<Show when={/\s$/.test(exact())}>
							<p>{m.guide_space_after()}</p>
						</Show>
						<p>{m.guide_space_hint()}</p>
						<TextButton
							aria-label={`${m.guide_copy_exact()}: ${props.label}`}
							onClick={() => void copy(exact())}
						>
							{copied() === exact() ? m.guide_copied() : m.guide_copy_exact()}
						</TextButton>
					</div>
				)}
			</Show>
		</div>
	);
}
