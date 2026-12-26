import type { JSX } from '@solidjs/web';
import { m } from '../paraglide/messages.js';
import { LanguageSwitcher } from './LanguageSwitcher';
import { Logo } from './Logo';

/** The opening cross on the author's page. */
export function CrossMasthead(): JSX.Element {
	const besideTheCross = 'left-[calc(50%+var(--spacing-slit)/2+var(--spacing-gutter))]';
	return (
		<header class="relative h-svh min-h-130 overflow-hidden">
			<LanguageSwitcher />
			<div class="absolute inset-y-0 left-[calc(50%-var(--spacing-slit)/2)] w-slit bg-black" />
			<div class="absolute inset-x-0 top-[34%] h-slit bg-black" />
			<h1 class="absolute inset-x-0 top-[calc(34%+var(--spacing-slit))] grid grid-cols-2 gap-[calc(var(--spacing-slit)+2*var(--spacing-gutter))] text-[clamp(1.45rem,5vw,4.6rem)] leading-[clamp(150px,25vw,360px)] font-extralight tracking-[0.04em] uppercase">
				<span class="text-right">Digital</span> <span>Bequest</span>
			</h1>
			<Logo class="absolute bottom-[clamp(24px,6vh,60px)] left-[clamp(20px,5vw,72px)] w-[clamp(58px,7vw,96px)]" />
			<p class={['absolute right-5 bottom-[clamp(24px,6vh,60px)] text-[1.2rem]', besideTheCross]}>
				{m.app_slogan()}
			</p>
		</header>
	);
}

/** For the survivors: quiet, and without the slogan. Compact, it leaves the room to the camera. */
export function QuietMasthead(props: { isCompact?: boolean }): JSX.Element {
	return (
		<header
			class={[
				'relative flex items-center justify-center gap-3.5 px-5',
				props.isCompact ? 'pt-15' : 'flex-col pt-20'
			]}
		>
			<LanguageSwitcher />
			<Logo class={props.isCompact ? 'w-8.5' : 'w-15.5'} />
			<p
				class={[
					'font-light tracking-[0.04em] uppercase',
					props.isCompact ? 'text-[1.35rem]' : 'text-[1.6rem]'
				]}
			>
				Digital Bequest
			</p>
		</header>
	);
}
