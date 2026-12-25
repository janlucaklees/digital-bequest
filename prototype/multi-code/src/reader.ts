import { isCollectionChange, codesIn, type Collection } from './collection';
import { el, passwordField } from './dom';
import { LetterReader, type OpenedLetter } from './letter';
import { readPhoto, startCamera } from './scanner';

export function showReader(main: HTMLElement, collection: Collection): void {
	const reader = new LetterReader();
	let stopCamera: (() => void) | null = null;
	let opened = false;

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

	const missing = (): number[] =>
		Array.from({ length: collection.count }, (_, index) => index + 1).filter(
			(index) => !collection.has(index)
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
		list.replaceChildren(
			...Array.from({ length: collection.count }, (_, index) =>
				el('li', {
					className: collection.has(index + 1) ? 'found' : '',
					textContent: collection.has(index + 1) ? `✓ Code ${index + 1}` : `Code ${index + 1}`
				})
			)
		);
		const open = missing();
		progress.textContent =
			open.length === 0
				? 'All codes are here.'
				: `Still missing: code ${open.join(', ')}. If one cannot be read, open the letter without it.`;
		if (open.length === 0) endCamera();
		camera.hidden = photoButton.hidden = open.length === 0;
	};

	const showLetter = ({ pieces, damaged }: OpenedLetter): void => {
		const gap = (): HTMLElement =>
			el('p', {
				className: 'gap',
				textContent: 'A part is missing here, because a code is missing or damaged.'
			});
		const last = pieces.at(-1);
		const highestShown = missing().concat(damaged).includes(collection.count);
		letterView.replaceChildren(
			...pieces
				.flatMap((piece) => [
					piece.missingBefore && gap(),
					el('h2', { textContent: piece.title + (piece.continued ? ' (continued)' : '') }),
					el('div', { className: 'text', textContent: piece.text })
				])
				.filter((node): node is HTMLElement => !!node),
			...(last && highestShown ? [gap()] : [])
		);
	};

	const openLetter = async (): Promise<void> => {
		if (!password.value.trim()) {
			message.className = 'error';
			message.textContent = 'Please enter the password.';
			return;
		}
		open.disabled = true;
		message.className = 'note';
		message.textContent = 'Opening …';
		const start = performance.now();
		const letter = await reader.open(collection.codes, password.value).catch(() => null);
		const duration = Math.round(performance.now() - start);
		open.disabled = false;
		opened = letter !== null;
		if (!letter) {
			letterView.replaceChildren();
			message.className = 'error';
			message.textContent = 'This password does not open the letter. Please check it.';
			return;
		}
		message.textContent = `Opened in ${duration} milliseconds.`;
		showLetter(letter);
	};

	const take = (texts: string[]): void => {
		const codes = texts.flatMap(codesIn);
		if (codes.length === 0) {
			scanMessage.textContent = 'This code does not belong to a letter.';
			return;
		}
		const { added, foreign } = collection.add(codes);
		if (foreign)
			scanMessage.textContent =
				'This code belongs to another letter, perhaps an older print of this one.';
		if (added === 0) return;
		scanMessage.textContent = '';
		navigator.vibrate?.(60);
		showProgress();
		if (opened) void openLetter();
	};

	camera.onclick = async () => {
		if (stopCamera) return endCamera();
		camera.disabled = true;
		scanMessage.textContent = '';
		showCamera(true);
		try {
			stopCamera = await startCamera(video, take);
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
		const before = collection.letterId;
		collection.reload();
		if (collection.letterId !== before) return location.reload();
		showProgress();
		if (opened) void openLetter();
	};

	showCamera(false);
	showProgress();
	main.replaceChildren(
		el('h1', { textContent: 'A letter for you' }),
		list,
		progress,
		camera,
		photoButton,
		scanMessage,
		video,
		el('label', { htmlFor: password.id, textContent: 'Password' }),
		password,
		open,
		message,
		letterView,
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
