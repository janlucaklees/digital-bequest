import { LetterReader, writeCodes } from '../lib/letter/letter';
import { bytesPerCode, pageAddress } from '../paper/address';
import { createPdf } from '../paper/pdf';
import { comesBackWhole, toLetter, type Draft } from './draft';
import { readablePart } from './paper-content';

/** Encrypts the notes and puts them on paper. */
export async function createPaper(draft: Draft): Promise<Blob> {
	const letter = toLetter(draft);
	const content = readablePart(draft);
	const codes = await writeCodes(letter, draft.password, bytesPerCode(pageAddress()));

	// Never hand out a paper whose codes have not been opened once.
	const reopened = await new LetterReader().open(codes, draft.password);
	const pieces = reopened?.pieces ?? [];
	const readBack = pieces.map(({ title, text }) => ({ title, text }));
	if (JSON.stringify(readBack) !== JSON.stringify(letter) || !comesBackWhole(draft, pieces))
		throw new Error('The finished codes could not be opened.');

	return createPdf(codes, content);
}
