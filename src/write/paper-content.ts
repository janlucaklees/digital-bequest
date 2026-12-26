import { split, TooLongError } from '../lib/letter/letter';
import { locale } from '../i18n/locale';
import { bytesPerCode, pageAddress } from '../paper/address';
import type { PaperContent } from '../paper/layout';
import { m } from '../paraglide/messages.js';
import { readingOrder, topicName } from '../topics/catalogue';
import { isPrinted, toLetter, type Draft } from './draft';

/** Everything readable on the paper. */
export const readablePart = (draft: Draft): Omit<PaperContent, 'codeCount' | 'mark'> => ({
	letter: draft.letter ?? m.letter_default(),
	printed: readingOrder
		.filter((id) => isPrinted(draft, id))
		.map((id) => ({ title: topicName(id), text: draft.texts[id]! })),
	address: pageAddress(),
	date: new Date().toLocaleDateString(locale(), { dateStyle: 'long' })
});

/** How many codes the notes fill, or null when they do not fit into the largest number of codes. */
export function countCodes(draft: Draft): number | null {
	try {
		return split(toLetter(draft), bytesPerCode(pageAddress())).length;
	} catch (error) {
		if (error instanceof TooLongError) return null;
		throw error;
	}
}
