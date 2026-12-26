import type { JSX } from '@solidjs/web';
import { LetterReader } from '../lib/letter/letter';
import { m } from '../paraglide/messages.js';
import { toDraft, type Draft } from '../write/draft';
import { PasswordForm, type Unlock } from './PasswordForm';
import { QuietPage } from './QuietPage';

/** Where the link in the PDF leads: the author gets everything back to change it. */
export function ChangePage(props: {
	codes: string[];
	onChange: (draft: Draft) => void;
}): JSX.Element {
	const unlock: Unlock = async (password) => {
		const letter = await new LetterReader().open(props.codes, password);
		if (!letter) return m.read_wrong;
		// Changing incomplete notes would silently drop the missing part.
		if (letter.missing.length > 0) return m.change_incomplete;
		props.onChange(toDraft(letter.pieces, password));
		return null;
	};
	return (
		<QuietPage title={m.change_title()} intro={m.change_intro()}>
			<PasswordForm action={m.change_open()} unlock={unlock} />
		</QuietPage>
	);
}
