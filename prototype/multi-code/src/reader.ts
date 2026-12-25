import { codesIn, isCollectionChange, type Collection } from './collection';
import { el, passwordField } from './dom';
import { LetterReader, markOf, type OpenedLetter } from './letter';
import logo from './logo.svg';
import { readPhoto, startCamera } from './scanner';
import { language, texts } from './texts';

type Step = 'scan' | 'password' | 'letter';

export function showReader(main: HTMLElement, collection: Collection): void {
	const reader = new LetterReader();
	let step: Step = 'scan';
	let opened: OpenedLetter | null = null;
	let opening = false;

	document.documentElement.lang = language;
	document.body.className = 'reading';

	const isDamaged = (index: number): boolean => !!opened?.damaged.includes(index);
	const missing = (): number[] =>
		Array.from({ length: collection.count }, (_, position) => position + 1).filter(
			(index) => !collection.has(index) || isDamaged(index)
		);

	// First step: scanning

	const count = el('p', { className: 'count' });
	count.setAttribute('role', 'status');
	const boxes = el('ol', { className: 'boxes' });
	const video = el('video', { muted: true, playsInline: true });
	const cameraHint = el('p', { textContent: texts.allowCamera });
	const camera = el('div', { className: 'camera' }, cameraHint, video);
	const scanMessage = el('div', { className: 'scan-message' });
	scanMessage.setAttribute('role', 'status');
	const others = el('div');
	const retry = el('button', {
		type: 'button',
		textContent: texts.startCamera,
		hidden: true,
		onclick: () => void runCamera()
	});
	const photo = el('input', { type: 'file', accept: 'image/*' });
	const goOn = el('button', {
		type: 'button',
		className: 'link',
		textContent: texts.goOn,
		onclick: () => (opened ? show('letter') : show('password'))
	});
	const scanStep = el(
		'section',
		{},
		el('h2', { textContent: texts.scanTitle }),
		el('p', { className: 'lead', textContent: texts.scanLead }),
		el('div', { className: 'progress' }, count, boxes),
		camera,
		retry,
		scanMessage,
		others,
		el('label', { className: 'link' }, texts.usePhoto, photo),
		goOn
	);

	const say = (text: string): void => {
		if (scanMessage.textContent !== text) scanMessage.textContent = text;
	};

	const showProgress = (): void => {
		const open = missing();
		count.textContent = texts.scanned(collection.count - open.length, collection.count);
		boxes.replaceChildren(
			...Array.from({ length: collection.count }, (_, position) => {
				const index = position + 1;
				const state = !open.includes(index) ? 'found' : isDamaged(index) ? 'damaged' : 'missing';
				const box = el('li', { className: state, textContent: String(index) });
				box.setAttribute('aria-label', texts.code(index, state));
				return box;
			})
		);
		others.replaceChildren(
			...collection.otherLetters.map((id) =>
				el('button', {
					type: 'button',
					className: 'quiet',
					textContent: texts.goToLetter(markOf(id)),
					onclick: () => {
						location.hash = `open=${id}`;
					}
				})
			)
		);
		scanMissing.hidden = open.length === 0;
		change.hidden = open.length > 0;
	};

	// The camera runs exactly while the scanning step is visible. Every change starts a new turn, so a
	// camera that becomes ready too late is switched off again.
	let turn = 0;
	let stopCamera: (() => void) | null = null;
	const endCamera = (): void => {
		turn++;
		stopCamera?.();
		stopCamera = null;
		camera.classList.remove('on');
	};
	const runCamera = async (): Promise<void> => {
		endCamera();
		if (step !== 'scan' || document.hidden) return;
		const own = turn;
		camera.hidden = false;
		retry.hidden = true;
		try {
			const stop = await startCamera(video, take);
			if (own !== turn) return stop();
			stopCamera = stop;
			camera.classList.add('on');
		} catch {
			if (own !== turn) return;
			camera.hidden = true;
			retry.hidden = false;
			say(texts.noCamera);
		}
	};
	document.onvisibilitychange = () => void runCamera();

	/** Shows what is new and goes on as soon as nothing is missing. */
	const update = (): void => {
		showProgress();
		if (opened) void openLetter();
		else if (step === 'scan' && missing().length === 0) {
			// Leaves a moment to see that the last code has arrived.
			setTimeout(() => step === 'scan' && show('password'), 700);
		}
	};

	const take = (scanned: string[]): void => {
		const codes = scanned.flatMap(codesIn);
		if (codes.length === 0) return say(texts.notALetter);
		const { added, changed, foreign } = collection.add(codes);
		say(foreign ? texts.otherLetter(markOf(collection.letterId)) : '');
		// The camera reports the same code many times per second.
		if (!changed) return;
		if (added > 0) {
			navigator.vibrate?.(60);
			camera.classList.remove('hit');
			void camera.offsetWidth;
			camera.classList.add('hit');
		}
		if (added > 0) update();
		else showProgress();
	};

	photo.onchange = async () => {
		const file = photo.files?.[0];
		if (!file) return;
		say(texts.readingPhoto);
		const found = await readPhoto(file).catch(() => []);
		if (found.length > 0) take(found);
		else say(texts.noCodeInPhoto);
		photo.value = '';
	};

	// Second step: the password

	const password = passwordField('password');
	const open = el('button', { type: 'button', textContent: texts.open });
	const message = el('p');
	message.setAttribute('role', 'alert');
	const passwordStep = el(
		'section',
		{},
		el('h2', { textContent: texts.passwordTitle }),
		el('p', { className: 'lead', textContent: texts.passwordLead }),
		el('label', { htmlFor: password.id, textContent: texts.password }),
		password,
		el('p', { className: 'small', textContent: texts.passwordHint }),
		message,
		open
	);
	const complain = (text: string): void => {
		message.className = text ? 'alarm' : '';
		message.textContent = text;
	};

	const openLetter = async (): Promise<void> => {
		if (!password.value.trim()) return complain(texts.passwordMissing);
		if (opening) return;
		opening = open.disabled = true;
		complain('');
		open.textContent = texts.opening;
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
					failure = codes.length > 1 ? texts.passwordWrong : texts.passwordWrongOrDamaged;
			} catch (error) {
				opened = null;
				failure = texts.browserFailed(String(error));
			}
		}
		opening = open.disabled = false;
		open.textContent = texts.open;
		showProgress();
		if (!opened) {
			complain(failure);
			return show('password');
		}
		duration.textContent = texts.opened(Math.round(performance.now() - start));
		showLetter(opened);
		// Whoever is still scanning stays there until the last code has arrived.
		if (step !== 'scan' || missing().length === 0) show('letter');
	};
	open.onclick = openLetter;
	password.onkeydown = (event) => {
		if (event.key === 'Enter') void openLetter();
	};

	// Third step: the letter

	const pieces = el('div', { id: 'letter' });
	const duration = el('p', { className: 'small' });
	const scanMissing = el('button', {
		type: 'button',
		textContent: texts.scanMissing,
		onclick: () => show('scan')
	});
	const change = el('button', {
		type: 'button',
		className: 'link',
		textContent: texts.change,
		onclick: () => {
			location.hash = `edit.${collection.codes.join('.')}`;
		}
	});
	const letterStep = el(
		'section',
		{},
		el('h2', { textContent: texts.letterTitle }),
		pieces,
		scanMissing,
		el('button', {
			type: 'button',
			className: 'quiet',
			textContent: texts.forget,
			onclick: () => {
				endCamera();
				collection.clear();
				location.replace(location.pathname);
			}
		}),
		change,
		duration
	);

	const showLetter = ({ pieces: parts, missing: gaps }: OpenedLetter): void => {
		const gap = (): HTMLElement => el('p', { className: 'note', textContent: texts.gap });
		pieces.replaceChildren(
			...parts
				.flatMap((part) => [
					part.missingBefore && gap(),
					el('h3', { textContent: part.title + (part.continued ? ` ${texts.continued}` : '') }),
					el('div', { className: 'said', textContent: part.text })
				])
				.filter((node): node is HTMLElement => !!node),
			...(gaps.includes(collection.count) ? [gap()] : [])
		);
	};

	const show = (next: Step): void => {
		const isNew = step !== next;
		step = next;
		scanStep.hidden = step !== 'scan';
		passwordStep.hidden = step !== 'password';
		letterStep.hidden = step !== 'letter';
		if (isNew) scrollTo(0, 0);
		if (step === 'scan') void runCamera();
		else endCamera();
	};

	window.onstorage = (event) => {
		if (!isCollectionChange(event)) return;
		collection.reload();
		// The codes were forgotten in another tab, so this one must not keep the text either.
		if (collection.codes.length === 0) return location.reload();
		update();
	};

	main.replaceChildren(
		el(
			'header',
			{},
			el('img', { src: logo, alt: '' }),
			el('h1', { textContent: 'Digital Bequest' })
		),
		scanStep,
		passwordStep,
		letterStep
	);
	showProgress();
	show(missing().length > 0 ? 'scan' : 'password');
}
