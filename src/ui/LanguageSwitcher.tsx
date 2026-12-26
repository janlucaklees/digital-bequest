import type { JSX } from '@solidjs/web';
import { For } from 'solid-js';
import { languageNames, locale, shortLanguageNames, switchLocale } from '../i18n/locale';
import { m } from '../paraglide/messages.js';
import { locales } from '../paraglide/runtime.js';

/** Sits in the top right corner of every page, away from the cross. */
export function LanguageSwitcher(): JSX.Element {
	return (
		<nav
			class="absolute top-3 right-4 z-10 flex justify-end gap-x-4 text-sm sm:right-6 sm:gap-x-5 sm:text-base"
			aria-label={m.app_language()}
		>
			<For each={[...locales]}>
				{(option) => (
					<button
						type="button"
						lang={option}
						class={[
							'min-h-11 underline-offset-6 hover:underline',
							{ 'font-semibold underline decoration-2': locale() === option }
						]}
						aria-label={languageNames[option]}
						aria-current={locale() === option ? 'true' : undefined}
						onClick={() => switchLocale(option)}
					>
						{/* On a phone the full names would reach the cross. */}
						<span class="sm:hidden" aria-hidden="true">
							{shortLanguageNames[option]}
						</span>
						<span class="hidden sm:inline">{languageNames[option]}</span>
					</button>
				)}
			</For>
		</nav>
	);
}
