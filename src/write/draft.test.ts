import { describe, expect, it } from 'bun:test';
import type { Piece, Topic } from '../lib/letter/letter';
import { m } from '../paraglide/messages.js';
import { comesBackWhole, emptyDraft, toDraft, toLetter, type Draft } from './draft';

const asPieces = (letter: Topic[]): Piece[] =>
	letter.map((topic) => ({
		...topic,
		continued: false,
		missingBefore: false,
		missingAfter: false
	}));

describe('draft', () => {
	it('should come back complete when the author changes the notes later.', () => {
		const draft: Draft = {
			texts: { phone: 'PIN: 1234', funeral: 'No speeches.' },
			skipped: { codes: true },
			printed: { funeral: true },
			letter: 'Dear Kim,\nscan this.',
			password: 'maple stone river',
			repetition: 'maple stone river'
		};
		expect(toDraft(asPieces(toLetter(draft)), draft.password)).toEqual(draft);
	});

	it('should keep the text of a topic it does not know.', () => {
		const pieces = asPieces([
			{ title: 'Other', text: 'x' },
			{ title: 'Garden', text: 'Water it.' }
		]);
		expect(toDraft(pieces, 'p').texts.other).toContain('Garden\nWater it.');
	});

	it('should store the suggested letter, because it is printed as well.', () => {
		const draft: Draft = { ...emptyDraft(), texts: { phone: 'x' } };
		expect(toDraft(asPieces(toLetter(draft)), '').letter).toBe(m.letter_default());
		expect(toDraft(asPieces(toLetter({ ...draft, letter: '' })), '').letter).toBe('');
	});

	it('should suggest a letter again for a paper that holds none.', () => {
		const pieces = asPieces([{ title: '', text: '{"printed":[],"skipped":["codes"]}' }]);
		expect(toDraft(pieces, '')).toEqual({ ...emptyDraft(), skipped: { codes: true } });
	});

	it('should notice when anything the author typed is not in the letter.', () => {
		const draft: Draft = { ...emptyDraft(), texts: { manager: 'Password: maple ', phone: ' ' } };
		expect(comesBackWhole(draft, asPieces(toLetter(draft)))).toBe(true);
		const trimmed = toLetter(draft).map(({ title, text }) => ({ title, text: text.trim() }));
		expect(comesBackWhole(draft, asPieces(trimmed))).toBe(false);
		expect(comesBackWhole(draft, [])).toBe(false);
	});

	it('should survive damaged settings.', () => {
		expect(toDraft(asPieces([{ title: '', text: '{"lett' }]), '')).toEqual(emptyDraft());
	});
});
