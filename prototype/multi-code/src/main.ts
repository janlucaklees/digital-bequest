import { Collection, codesIn } from './collection';
import { el, passwordField } from './dom';
import { LetterReader, measureRounds, readHeader, type Topic } from './letter';
import { showReader } from './reader';

// Loaded only for writing: whoever opens a letter does not need the PDF library.
const showWriter = async (...rest: [Topic[]?, string?]): Promise<void> =>
	(await import('./writer')).showWriter(main, ...rest);

const main = document.querySelector('main')!;
// Marks the reading view in the address once the codes themselves have been taken out of it.
const READING = '#open';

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
		const complete = letter?.damaged.length === 0 && codes.length === readHeader(codes[0]!)!.count;
		if (letter && complete) {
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
	// Keeps the encrypted text out of the address bar and out of links that get passed on.
	if (codes.length > 0) history.replaceState(null, '', location.pathname + (isEdit ? '' : READING));

	if (isEdit && codes.length > 0) return showUnlock(codes);
	const collection = new Collection();
	if (codes.length > 0) collection.add(codes, true);
	if ((codes.length > 0 || hash === READING) && collection.codes.length > 0)
		return showReader(main, collection);
	if (hash.length > 1 && hash !== READING) {
		main.replaceChildren(
			el('p', {
				className: 'error',
				textContent: 'This link is damaged. Please scan the code once more.'
			})
		);
		return;
	}
	void showWriter();
}

window.addEventListener('hashchange', () => location.reload());
start();
showMeasurement();
