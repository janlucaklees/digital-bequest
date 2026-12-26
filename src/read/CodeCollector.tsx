import type { JSX } from '@solidjs/web';
import { createSignal, For, onSettled, Show } from 'solid-js';
import { m } from '../paraglide/messages.js';
import { Note, PrimaryButton, TextButton } from '../ui/elements';

export type CodeState = 'found' | 'missing' | 'damaged';
type Message = () => string;
type Camera = 'loading' | 'starting' | 'on' | 'off';

/** The scanner comes in two files, and a bad connection can lose each of them. */
async function loadScanner(): Promise<typeof import('../lib/letter/scanner')> {
	const scanner = await import('../lib/letter/scanner');
	await scanner.loadReader();
	return scanner;
}

/** Collects the codes of a paper with the camera or from photos, in any order. */
export function CodeCollector(props: {
	states: CodeState[];
	/** Whether codes from other tabs arrive here. */
	isStored: boolean;
	/** Takes what was read and says what is wrong with it, if anything. */
	onRead: (texts: string[]) => Message | null;
	onContinue: () => void;
}): JSX.Element {
	let video!: HTMLVideoElement;
	let photo!: HTMLInputElement;
	const [camera, setCamera] = createSignal<Camera>('loading');
	const [message, setMessage] = createSignal<{ text: Message } | null>(null);
	const say = (text: Message | null): void => {
		setMessage(text && { text });
	};

	// Every start and stop begins a new turn, so a camera that becomes ready too late goes off again.
	let turn = 0;
	let stopCamera: (() => void) | null = null;
	const endCamera = (): void => {
		turn++;
		stopCamera?.();
		stopCamera = null;
	};
	const film = async (): Promise<void> => {
		endCamera();
		if (document.hidden) return;
		const own = turn;
		const isWanted = (): boolean => own === turn;
		const fail = (error: unknown, text: Message): void => {
			if (!isWanted()) return;
			console.warn(error);
			setCamera('off');
			say(text);
		};
		setCamera('loading');
		const scanner = await loadScanner().catch((error: unknown) => {
			fail(error, m.collect_not_loaded);
			return null;
		});
		if (!scanner || !isWanted()) return;
		setCamera('starting');
		try {
			const stop = await scanner.startCamera(video, isWanted, (texts) => say(props.onRead(texts)));
			if (!isWanted()) return stop();
			stopCamera = stop;
			setCamera('on');
			say(null);
		} catch (error) {
			fail(error, () => (props.isStored ? m.collect_no_camera() : m.collect_no_camera_photos()));
		}
	};
	// The camera runs exactly while this part of the page is there and visible.
	onSettled(() => {
		const follow = (): void => void film();
		document.addEventListener('visibilitychange', follow);
		follow();
		return () => {
			document.removeEventListener('visibilitychange', follow);
			endCamera();
		};
	});

	const readPhotoOf = async (file: File | undefined): Promise<void> => {
		if (!file) return;
		say(m.collect_reading);
		const scanner = await loadScanner().catch(() => null);
		const texts = await scanner?.readPhoto(file);
		photo.value = '';
		if (!scanner) say(m.collect_not_loaded);
		else if (!texts) say(m.collect_no_photo);
		else say(texts.length > 0 ? props.onRead(texts) : m.collect_no_code);
	};

	const found = (): number => props.states.filter((state) => state === 'found').length;
	const labelOf = (state: CodeState, index: number): string =>
		({ found: m.collect_found, missing: m.collect_open, damaged: m.collect_damaged })[state]({
			index
		});

	return (
		<>
			<Show when={!props.isStored}>
				<Note>{m.collect_not_stored()}</Note>
			</Show>
			<div class="mt-4 mb-2.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
				<p class="text-[1.15rem] font-semibold" role="status">
					{m.collect_progress({ found: found(), count: props.states.length })}
				</p>
				<ol class="flex flex-wrap gap-1.5">
					<For each={props.states} keyed={false}>
						{(state, position) => (
							<li
								class={[
									'grid size-8 place-items-center border-2 border-black text-[1.05rem] leading-none',
									{
										'bg-black font-semibold text-white': state() === 'found',
										'border-dashed': state() === 'damaged'
									}
								]}
								aria-label={labelOf(state(), position + 1)}
							>
								{position + 1}
							</li>
						)}
					</For>
				</ol>
			</div>
			<div
				class={[
					'relative grid h-[min(calc(100vw-40px),48svh)] place-items-center overflow-hidden border-2 border-black',
					{ hidden: camera() === 'off' }
				]}
			>
				<p class="p-5 text-center">
					{camera() === 'loading' ? m.app_loading() : m.collect_allow()}
				</p>
				<video
					ref={(element) => (video = element)}
					class={['absolute inset-0 size-full object-cover', { invisible: camera() !== 'on' }]}
					muted={true}
					playsinline={true}
				/>
			</div>
			<p role="status" class="mt-4 empty:hidden">
				{message()?.text()}
			</p>
			<Show when={camera() === 'off'}>
				<PrimaryButton onClick={() => void film()}>{m.collect_camera()}</PrimaryButton>
			</Show>
			<input
				ref={(element) => (photo = element)}
				type="file"
				accept="image/*"
				class="hidden"
				aria-label={m.collect_photo()}
				onChange={(event) => void readPhotoOf(event.currentTarget.files?.[0])}
			/>
			<TextButton class="mt-3.5" onClick={() => photo.click()}>
				{m.collect_photo()}
			</TextButton>
			<TextButton onClick={() => props.onContinue()}>{m.collect_without()}</TextButton>
		</>
	);
}
