import type { JSX } from '@solidjs/web';
import { omit, Show, type ParentProps } from 'solid-js';

type ButtonProps = JSX.ButtonHTMLAttributes<HTMLButtonElement>;

export function PrimaryButton(props: ButtonProps): JSX.Element {
	return (
		<button
			type="button"
			{...omit(props, 'class')}
			class={[
				'mt-6 block w-full border-2 border-black bg-black p-5 text-[1.3rem] font-medium text-white hover:bg-neutral-800 disabled:cursor-not-allowed disabled:bg-white disabled:font-light disabled:text-black disabled:line-through',
				props.class
			]}
		/>
	);
}

export function SecondaryButton(props: ButtonProps): JSX.Element {
	return (
		<button
			type="button"
			{...omit(props, 'class')}
			class={[
				'mt-6 block w-full border-2 border-black bg-white p-4.5 text-[1.2rem] hover:underline hover:underline-offset-4',
				props.class
			]}
		/>
	);
}

export function TextButton(props: ButtonProps): JSX.Element {
	return (
		<button
			type="button"
			{...omit(props, 'class')}
			class={['block min-h-11 py-2 text-left underline underline-offset-4', props.class]}
		/>
	);
}

/** Something worth knowing, set apart by a thick line. */
export function Note(props: ParentProps<{ class?: string }>): JSX.Element {
	return (
		<div class={['my-5.5 border-l-8 border-black py-0.5 pl-4', props.class]}>{props.children}</div>
	);
}

/** Something that has to be solved. Read out as soon as it appears. */
export function Alarm(props: ParentProps): JSX.Element {
	return (
		<div role="alert" class="my-5.5 bg-black px-5 py-4 text-white **:outline-white">
			{props.children}
		</div>
	);
}

export function Label(props: ParentProps<{ for?: string }>): JSX.Element {
	return (
		<label for={props.for} class="mt-5.5 mb-2 block font-semibold">
			{props.children}
		</label>
	);
}

export const fieldClass = 'block w-full border-2 border-black bg-white px-5 py-4.5';

/** Keeps the browser and its extensions from checking, correcting or storing what is typed. */
export const leaveAlone = {
	autocomplete: 'off',
	autocapitalize: 'none',
	autocorrect: 'off',
	spellcheck: false
} as const;

export function Section(
	props: ParentProps<{
		title: string;
		intro?: string;
		id?: string;
		quiet?: boolean;
		isCompact?: boolean;
	}>
): JSX.Element {
	return (
		<section
			id={props.id}
			class={[
				'px-5 pb-[clamp(70px,13vh,130px)]',
				props.quiet ? '' : 'border-t-2 border-black pt-[clamp(70px,13vh,130px)]',
				{
					'pt-[clamp(50px,9vh,90px)]': !!props.quiet && !props.isCompact,
					'pt-5': !!props.isCompact
				}
			]}
		>
			<div class="mx-auto max-w-176">
				<h2 class="text-[clamp(2rem,4.4vw,3.5rem)] leading-[1.1] font-extralight text-balance lang-ja:text-[clamp(1.8rem,3.8vw,3rem)] lang-ja:leading-[1.3]">
					{props.title}
				</h2>
				<Show when={props.intro}>
					<p class="mt-4.5 text-[1.2rem]">{props.intro}</p>
				</Show>
				{props.children}
			</div>
		</section>
	);
}

export function Subheading(props: { title: string; intro: string }): JSX.Element {
	return (
		<>
			<h3 class="mt-16 text-[1.75rem] leading-[1.2] font-light">{props.title}</h3>
			<p class="mt-2 mb-5">{props.intro}</p>
		</>
	);
}

/** One topic in a list, of which the open one shows its content. */
export function Foldable(
	props: ParentProps<{
		id: string;
		isOpen: boolean;
		title: string;
		subtitle?: string;
		status?: string;
		isDone?: boolean;
		onToggle: () => void;
	}>
): JSX.Element {
	return (
		<div class="-mt-0.5 border-2 border-black">
			<button
				type="button"
				id={props.id}
				class="flex min-h-15 w-full items-center justify-between gap-4 px-5 py-4 text-left hover:underline hover:underline-offset-4 focus-visible:-outline-offset-6"
				aria-expanded={props.isOpen ? 'true' : 'false'}
				onClick={() => props.onToggle()}
			>
				<span>
					<span class="block font-semibold">{props.title}</span>
					{props.subtitle}
				</span>
				<span
					class={['text-base whitespace-nowrap', props.isDone ? 'font-semibold' : 'font-light']}
				>
					{props.status}
				</span>
			</button>
			<Show when={props.isOpen}>
				<div class="px-5 pt-1 pb-6.5">{props.children}</div>
			</Show>
		</div>
	);
}

/** Brings an element to the top when it is out of sight or far down. */
export function scrollToTop(id: string): void {
	const element = document.getElementById(id);
	if (!element) return;
	const { top } = element.getBoundingClientRect();
	if (top < 0 || top > innerHeight / 2) scrollTo(0, scrollY + top - 20);
}
