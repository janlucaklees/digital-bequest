import { prepareZXingModule, readBarcodes, type ReaderOptions } from 'zxing-wasm/reader';
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url';

// The reader comes from this site, not from the library's default server.
prepareZXingModule({
	overrides: {
		locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? wasmUrl : prefix + path)
	}
});

const options: ReaderOptions = { formats: ['QRCode'], tryHarder: true, maxNumberOfSymbols: 8 };

const read = async (image: Blob | ImageData): Promise<string[]> =>
	(await readBarcodes(image, options)).filter((result) => result.isValid).map(({ text }) => text);

export const readPhoto = (file: Blob): Promise<string[]> => read(file);

/** Shows the back camera and reports everything it reads until the returned function is called. */
export async function startCamera(
	video: HTMLVideoElement,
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
		video.srcObject = null;
	};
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
				const texts = await read(context.getImageData(0, 0, canvas.width, canvas.height)).catch(
					() => []
				);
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
