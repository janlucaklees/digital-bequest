import { isCollectionChange, codesIn, type Collection } from './collection';
import { el, passwordField } from './dom';
import { LetterReader, markOf, type OpenedLetter } from './letter';
import { readPhoto, startCamera } from './scanner';

export function showReader(main: HTMLElement, collection: Collection): void {
	const reader = new LetterReader();
	let stopCamera: (() => void) | null = null;
	let opened: OpenedLetter | null = null;
	let opening = false;

	const list = el('ul', { className: 'codes' });
	const progress = el('p');
	progress.setAttribute('role', 'status');
	const video = el('video', { hidden: true, muted: true, playsInline: true });
	const camera = el('button', { type: 'button', className: 'quiet' });
	const photo = el('input', { type: 'file', accept: 'image/*' });
	const photoButton = el('label', { className: 'button quiet' }, 'Use a photo instead', photo);
	const scanMessage = el('p', { className: 'note' });
	const password = passwordField('password');
	const open = el('button', { type: 'button', textContent: 'Open the letter' });
	const message = el('p');
	message.setAttribute('role', 'alert');
	const letterView = el('div', { id: 'letter' });
	const others = el('div');
	const change = el('button', {
		type: 'button',
		className: 'quiet',
		textContent: 'Change this letter',
		onclick: () => {
			location.hash = `edit.${collection.codes.join('.')}`;
		}
	});

	const otherLetters = (): HTMLElement[] =>
		collection.otherLetters.map((id) =>
			el('button', {
				type: 'button',
				className: 'quiet',
				textContent: `Go to letter ${markOf(id)}`,
				onclick: () => {
					location.hash = `open=${id}`;
				}
			})
		);

	const missing = (): number[] =>
		Array.from({ length: collection.count }, (_, index) => index + 1).filter(
			(index) => !collection.has(index) || !!opened?.damaged.includes(index)
		);

	const showCamera = (on: boolean): void => {
		video.hidden = !on;
		camera.textContent = on ? 'Stop the camera' : 'Scan the other codes';
	};
	const endCamera = (): void => {
		stopCamera?.();
		stopCamera = null;
		showCamera(false);
	};

	const showProgress = (): void => {
		const open = missing();
		list.replaceChildren(
			...Array.from({ length: collection.count }, (_, position) => {
				const index = position + 1;
				const found = !open.includes(index);
				return el('li', {
					className: found ? 'found' : '',
					textContent: found
						? `✓ Code ${index}`
						: `Code ${index}${collection.has(index) ? ': damaged, scan again' : ''}`
				});
			})
		);
		progress.textContent =
			open.length === 0
				? 'All codes are here.'
				: `Still missing: code ${open.join(', ')}. If one cannot be read, open the letter without it.`;
		if (open.length === 0) endCamera();
		camera.hidden = photoButton.hidden = open.length === 0;
		change.hidden = open.length > 0;
		others.replaceChildren(...otherLetters());
	};

	const showLetter = ({ pieces, missing }: OpenedLetter, count: number): void => {
		const gap = (): HTMLElement =>
			el('p', {
				className: 'gap',
				textContent: 'A part is missing here, because a code is missing or damaged.'
			});
		letterView.replaceChildren(
			...pieces
				.flatMap((piece) => [
					piece.missingBefore && gap(),
					el('h2', { textContent: piece.title + (piece.continued ? ' (continued)' : '') }),
					el('div', { className: 'text', textContent: piece.text })
				])
				.filter((node): node is HTMLElement => !!node),
			...(missing.includes(count) ? [gap()] : [])
		);
	};

	const openLetter = async (): Promise<void> => {
		if (!password.value.trim()) {
			message.className = 'error';
			message.textContent = 'Please enter the password.';
			return;
		}
		if (opening) return;
		opening = open.disabled = true;
		message.className = 'note';
		message.textContent = 'Opening …';
		const start = performance.now();
		let used = '';
		let failure = '';
		// Codes can arrive while the password is being worked on. Then it opens once more.
		while (!failure && used !== collection.codes.join('.')) {
			const codes = [...collection.codes];
			used = codes.join('.');
			try {
				opened = await reader.open(codes, password.value);
				if (!opened)
					failure =
						codes.length > 1
							? 'This password does not open the letter. Please check it.'
							: 'This does not open the letter. Please check the password. If it is right, the code may be damaged: scan another one.';
			} catch (error) {
				opened = null;
				failure = `This browser could not open the letter: ${String(error)}`;
			}
		}
		opening = open.disabled = false;
		showProgress();
		if (!opened) {
			letterView.replaceChildren();
			message.className = 'error';
			message.textContent = failure;
			return;
		}
		message.textContent = `Opened in ${Math.round(performance.now() - start)} milliseconds.`;
		showLetter(opened, collection.count);
	};

	const take = (texts: string[]): void => {
		const codes = texts.flatMap(codesIn);
		if (codes.length === 0) {
			scanMessage.textContent = 'This code does not belong to a letter.';
			return;
		}
		const { added, changed, foreign } = collection.add(codes);
		scanMessage.textContent = foreign
			? `A code of another letter was scanned, perhaps of an older print. This one has the mark ${markOf(collection.letterId)}.`
			: '';
		// The camera reports the same code many times per second.
		if (!changed) return;
		showProgress();
		if (added === 0) return;
		navigator.vibrate?.(60);
		if (opened) void openLetter();
	};

	camera.onclick = async () => {
		if (stopCamera) return endCamera();
		camera.disabled = true;
		scanMessage.textContent = '';
		showCamera(true);
		try {
			stopCamera = await startCamera(video, take);
			if (missing().length === 0) endCamera();
		} catch {
			showCamera(false);
			scanMessage.textContent =
				'The camera cannot be used here. You can also scan each code with the normal camera of your phone: they are collected on this page.';
		}
		camera.disabled = false;
	};
	photo.onchange = async () => {
		const file = photo.files?.[0];
		if (!file) return;
		scanMessage.textContent = 'Reading the photo …';
		const texts = await readPhoto(file).catch(() => []);
		scanMessage.textContent = texts.length > 0 ? '' : 'No code was found in this photo.';
		if (texts.length > 0) take(texts);
		photo.value = '';
	};
	open.onclick = openLetter;
	password.onkeydown = (event) => {
		if (event.key === 'Enter' && !open.disabled) void openLetter();
	};
	window.onstorage = (event) => {
		if (!isCollectionChange(event)) return;
		collection.reload();
		// The codes were forgotten in another tab, so this one must not keep the text either.
		if (collection.codes.length === 0) return location.reload();
		showProgress();
		if (opened) void openLetter();
	};

	showCamera(false);
	showProgress();
	main.replaceChildren(
		el('h1', { textContent: 'A letter for you' }),
		el('p', { className: 'note', textContent: `Letter ${markOf(collection.letterId)}` }),
		list,
		progress,
		camera,
		photoButton,
		scanMessage,
		others,
		video,
		el('label', { htmlFor: password.id, textContent: 'Password' }),
		password,
		open,
		message,
		letterView,
		change,
		el('button', {
			type: 'button',
			className: 'quiet',
			textContent: 'Finished: forget the scanned codes',
			onclick: () => {
				endCamera();
				collection.clear();
				location.replace(location.pathname);
			}
		})
	);
}
