import {
	prepareZXingModule,
	purgeZXingModule,
	readBarcodes,
	type ReaderOptions,
	type ReadResult
} from 'zxing-wasm/reader';
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url';

// The reader comes from this site, not from the library's default server.
const overrides = {
	locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? wasmUrl : prefix + path)
};
let loading: Promise<unknown> | null = null;

/** Has to be done before anything is read. After a failure the next call tries once more. */
export async function loadReader(): Promise<void> {
	loading ??= prepareZXingModule({ overrides, fireImmediately: true }).catch((error: unknown) => {
		// The library would keep the failure and repeat it until the page is reloaded.
		purgeZXingModule();
		loading = null;
		throw error;
	});
	await loading;
}

const options: ReaderOptions = { formats: ['QRCode'], tryHarder: true, maxNumberOfSymbols: 8 };

const textsIn = (results: ReadResult[]): string[] =>
	results.filter((result) => result.isValid).map(({ text }) => text);

/** What the codes in a photo say, or null when the file cannot be opened as a picture. */
export async function readPhoto(file: Blob): Promise<string[] | null> {
	const results = await readBarcodes(file, options).catch(() => null);
	// Codes that cannot be read are left out of the results, so an error is about the file.
	if (!results || results.some(({ error }) => error)) return null;
	return textsIn(results);
}

/**
 * Shows the back camera and reports everything it reads until the returned function is called. When it is
 * ready too late to be still wanted, it goes off again without touching the picture of a later start.
 */
export async function startCamera(
	video: HTMLVideoElement,
	isWanted: () => boolean,
	onRead: (texts: string[]) => void
): Promise<() => void> {
	const stream = await navigator.mediaDevices.getUserMedia({
		audio: false,
		video: {
			facingMode: { ideal: 'environment' },
			width: { ideal: 1920 },
			height: { ideal: 1080 }
		}
	});
	const release = (): void => {
		for (const track of stream.getTracks()) track.stop();
		if (video.srcObject === stream) video.srcObject = null;
	};
	if (!isWanted()) {
		release();
		return release;
	}
	video.srcObject = stream;
	try {
		await video.play();
	} catch (error) {
		release();
		throw error;
	}

	const canvas = document.createElement('canvas');
	const context = canvas.getContext('2d', { willReadFrequently: true })!;
	let running = true;

	void (async () => {
		while (running) {
			if (video.videoWidth > 0) {
				canvas.width = video.videoWidth;
				canvas.height = video.videoHeight;
				context.drawImage(video, 0, 0);
				const image = context.getImageData(0, 0, canvas.width, canvas.height);
				// A single picture that fails is normal, the next one follows at once.
				const texts = await readBarcodes(image, options).then(textsIn, () => []);
				if (running && texts.length > 0) onRead(texts);
			}
			await new Promise((resolve) => setTimeout(resolve, 80));
		}
	})();

	return () => {
		running = false;
		release();
	};
}
