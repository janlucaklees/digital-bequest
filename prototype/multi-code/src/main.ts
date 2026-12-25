import { Collection, codesIn } from './collection';
import { el, passwordField } from './dom';
import { LetterReader, measureRounds, readHeader, type Topic } from './letter';
import { showReader } from './reader';

// Loaded only for writing: whoever opens a letter does not need the PDF library.
const showWriter = async (...rest: [Topic[]?, string?]): Promise<void> => {
	try {
		(await import('./writer')).showWriter(main, ...rest);
	} catch {
		main.replaceChildren(
			el('p', {
				className: 'error',
				textContent: 'The page could not be loaded completely. Please reload it.'
			})
		);
	}
};

const main = document.querySelector('main')!;
// Marks the reading view in the address once the codes themselves have been taken out of it.
const READING = '#open=';

function showUnlock(codes: string[]): void {
	const password = passwordField('password');
	const message = el('p');
	message.setAttribute('role', 'alert');
	const button = el('button', { type: 'button', textContent: 'Continue' });
	button.onclick = async () => {
		button.disabled = true;
		message.className = 'note';
		message.textContent = 'Opening …';
		const letter = await new LetterReader().open(codes, password.value).catch(() => null);
		button.disabled = false;
		// Changing an incomplete letter would silently drop the missing part.
		if (letter?.missing.length === 0) {
			const topics: Topic[] = letter.pieces.map(({ title, text }) => ({ title, text }));
			return showWriter(topics, password.value);
		}
		message.className = 'error';
		message.textContent = letter
			? 'The link is incomplete, so the letter cannot be changed with it.'
			: 'This password does not open the letter. Please check it.';
	};
	password.onkeydown = (event) => {
		if (event.key === 'Enter' && !button.disabled) button.click();
	};
	main.replaceChildren(
		el('h1', { textContent: 'Change your letter' }),
		el('label', { htmlFor: password.id, textContent: 'Password' }),
		password,
		button,
		message
	);
}

function showMeasurement(): void {
	const output = el('p', { id: 'measurement' });
	const button = el('button', { type: 'button', className: 'quiet', textContent: 'Measure' });
	button.onclick = async () => {
		button.disabled = true;
		output.textContent = 'Measuring …';
		const lines: string[] = [];
		for (const millions of [2, 5, 10]) {
			const duration = await measureRounds(millions * 1_000_000);
			lines.push(`${millions} million rounds: ${(duration / 1000).toFixed(1)} s`);
			output.textContent = lines.join(' · ');
		}
		button.disabled = false;
	};
	main.after(
		el(
			'details',
			{ className: 'measure' },
			el('summary', { textContent: 'How fast is this device?' }),
			button,
			output
		)
	);
}

function start(): void {
	const { hash } = location;
	const codes = codesIn(hash);
	const isEdit = hash.startsWith('#edit.');
	// The edit link stays in the address, so a reload does not end in an empty form.
	if (isEdit && codes.length > 0) return showUnlock(codes);

	const letterId = codes[0]
		? readHeader(codes[0])!.letterId
		: hash.startsWith(READING)
			? hash.slice(READING.length)
			: null;
	if (letterId) {
		const collection = new Collection(letterId);
		if (codes.length > 0) collection.add(codes);
		// Keeps the encrypted text out of the address bar and out of links that get passed on.
		if (codes.length > 0 && collection.stored)
			history.replaceState(null, '', location.pathname + READING + letterId);
		if (collection.codes.length > 0) return showReader(main, collection);
	}
	if (hash.length > 1) {
		main.replaceChildren(
			el('p', {
				className: 'error',
				textContent: letterId
					? 'The scanned codes are no longer here. Please scan them from the paper again.'
					: 'This link is damaged. Please scan the code once more.'
			})
		);
		return;
	}
	void showWriter();
}

window.addEventListener('hashchange', () => location.reload());
start();
showMeasurement();
