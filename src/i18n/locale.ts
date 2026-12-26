import { createSignal } from 'solid-js';
import { getLocale, overwriteGetLocale, setLocale, type Locale } from '../paraglide/runtime.js';

// The language lives in a signal, so the page changes its texts without a reload. A reload would
// throw away everything the author has typed.
const [locale, setLocaleSignal] = createSignal<Locale>(getLocale());
overwriteGetLocale(() => locale());

export { locale };

export function switchLocale(next: Locale): void {
	void setLocale(next, { reload: false });
	setLocaleSignal(next);
}

export const languageNames: Record<Locale, string> = {
	de: 'Deutsch',
	en: 'English',
	ja: '日本語'
};

/** For narrow screens. Japanese stays written out: it is short, and Latin letters would hide it. */
export const shortLanguageNames: Record<Locale, string> = {
	de: 'DE',
	en: 'EN',
	ja: '日本語'
};
