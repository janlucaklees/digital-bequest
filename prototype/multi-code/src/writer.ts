import { el, leaveAlone, passwordField } from './dom';
import { example, topicTitles } from './example';
import { LetterReader, TooLongError, writeCodes, type Topic } from './letter';
import { suggestPassword } from './password';
import { bytesPerCode, createPdf } from './pdf';

const address = location.origin + location.pathname;

export function showWriter(main: HTMLElement, start: Topic[] = [], startPassword = ''): void {
	const titles = [...new Set([...topicTitles, ...start.map((topic) => topic.title)])];
	const fields = titles.map((title, index) => {
		const area = leaveAlone(el('textarea', { id: `topic-${index}`, rows: 4 }));
		area.value = start.find((topic) => topic.title === title)?.text ?? '';
		return { title, area };
	});
	const password = passwordField('new-password');
	password.value = startPassword;
	const status = el('p', { id: 'status' });
	status.setAttribute('role', 'status');
	const result = el('div');
	const create = el('button', { type: 'button', textContent: 'Create the PDF' });
	const fill = el('button', {
		type: 'button',
		className: 'quiet',
		textContent: 'Fill in an example'
	});

	let unsaved = false;
	window.onbeforeunload = (event) => {
		if (unsaved) event.preventDefault();
	};

	// A finished PDF must not stay on offer once the text has changed.
	const discard = (): void => {
		result.replaceChildren();
		status.textContent = '';
		status.className = '';
	};
	const say = (text: string, isError = false): void => {
		status.textContent = text;
		status.className = isError ? 'error' : '';
	};
	const inputs = [...fields.map(({ area }) => area), password];

	// Only for an empty form, so it cannot replace real answers.
	fill.hidden = start.length > 0;
	fill.onclick = () => {
		if (fields.some(({ area }) => area.value.trim()))
			return say('There is already some text.', true);
		discard();
		for (const { title, area } of fields)
			area.value = example.find((topic) => topic.title === title)?.text ?? '';
	};

	const suggest = el('button', {
		type: 'button',
		className: 'link',
		textContent: 'Suggest a password',
		onclick: () => {
			unsaved = true;
			discard();
			password.value = suggestPassword();
		}
	});

	create.onclick = async () => {
		discard();
		if (!password.value.trim()) return say('Please enter a password.', true);
		const topics = fields.map(({ title, area }) => ({ title, text: area.value }));
		if (!topics.some((topic) => topic.text.trim())) return say('There is no text yet.', true);

		create.disabled = fill.disabled = suggest.disabled = true;
		for (const input of inputs) input.disabled = true;
		say('Encrypting …');
		try {
			const codes = await writeCodes(topics, password.value, bytesPerCode(address));
			// Never hand out a letter that has not been opened once.
			const reopened = await new LetterReader().open(codes, password.value);
			const written = topics.filter((topic) => topic.text.trim());
			if (
				!reopened ||
				JSON.stringify(reopened.pieces.map(({ title, text }) => ({ title, text }))) !==
					JSON.stringify(written)
			)
				throw new Error('The finished letter could not be opened.');
			const file = createPdf(codes, address).output('blob');
			say(`Ready: ${codes.length} ${codes.length === 1 ? 'code' : 'codes'}.`);
			result.replaceChildren(
				el('a', {
					className: 'button',
					href: URL.createObjectURL(file),
					download: 'letter.pdf',
					textContent: 'Save the PDF',
					onclick: () => {
						unsaved = false;
					}
				})
			);
		} catch (error) {
			say(
				error instanceof TooLongError
					? 'The text is too long. Please shorten it.'
					: `That did not work: ${String(error)}`,
				true
			);
		} finally {
			create.disabled = fill.disabled = suggest.disabled = false;
			for (const input of inputs) input.disabled = false;
		}
	};

	for (const input of inputs)
		input.oninput = () => {
			unsaved = true;
			discard();
		};

	main.replaceChildren(
		el('h1', { textContent: start.length > 0 ? 'Change your letter' : 'Write your letter' }),
		fill,
		...fields.flatMap(({ title, area }) => [
			el('label', { htmlFor: area.id, textContent: title }),
			area
		]),
		el('label', { htmlFor: password.id, textContent: 'Password' }),
		password,
		suggest,
		create,
		status,
		result
	);
}
