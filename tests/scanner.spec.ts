import { expect, test, type Page } from '@playwright/test';
import { codesOf, longText, photoOf, TOPICS, useFewerRounds } from './helpers';

const SEVERAL = { ...TOPICS, Computer: longText(2500) };
const COLLECTED = (count: number): string => `${count} von 4 Codes gescannt`;

type FakeCamera = { calls: number; streams: { call: number; stream: MediaStream }[] };
type WithCamera = { fakeCamera: FakeCamera };

/** Runs in the page: a camera that shows colours. The n-th start takes `delays[n]` milliseconds. */
function useFakeCamera(delays: number[]): void {
	const camera: FakeCamera = { calls: 0, streams: [] };
	Object.assign(window, { fakeCamera: camera });
	const getUserMedia = async (): Promise<MediaStream> => {
		const call = camera.calls++;
		await new Promise((resolve) => setTimeout(resolve, delays[call]));
		const canvas = document.createElement('canvas');
		const context = canvas.getContext('2d')!;
		let frame = 0;
		setInterval(() => {
			context.fillStyle = frame++ % 2 ? 'red' : 'blue';
			context.fillRect(0, 0, canvas.width, canvas.height);
		}, 50);
		const stream = canvas.captureStream(20);
		camera.streams.push({ call, stream });
		return stream;
	};
	// The whole object: WebKit forgets what is set on its own one.
	Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia } });
}

/** Runs in the page: somebody goes to another app and comes back. */
async function leaveAndComeBack(): Promise<void> {
	for (const hidden of [true, false]) {
		Object.defineProperty(document, 'hidden', { value: hidden, configurable: true });
		document.dispatchEvent(new Event('visibilitychange'));
		await new Promise((resolve) => setTimeout(resolve, 300));
	}
}

/** Which starts of the camera are still running, and which one is seen. */
const cameraState = (page: Page): Promise<{ running: number[]; shown?: number }> =>
	page.evaluate(() => {
		const { streams } = (window as unknown as WithCamera).fakeCamera;
		const video = document.querySelector('video')!;
		return {
			running: streams
				.filter(({ stream }) => stream.getTracks()[0]!.readyState === 'live')
				.map(({ call }) => call),
			shown: streams.find(({ stream }) => stream === video.srcObject)?.call
		};
	});

test.beforeEach(async ({ context }) => {
	await context.addInitScript(useFewerRounds);
});

// The first start waits for the permission while somebody is in another app.
for (const [order, delays] of [
	['the first one is late', [2500, 500]],
	['both are ready almost together', [1500, 1195]],
	['the first one is ready first', [1000, 1500]]
] as const)
	test(`the camera runs after leaving the page for a moment: ${order}`, async ({
		page,
		context
	}) => {
		const [code] = await codesOf(page, SEVERAL);
		const phone = await context.newPage();
		await phone.addInitScript(useFakeCamera, [...delays]);
		await phone.goto(`./#${code}`);
		await phone.waitForFunction(() => (window as unknown as WithCamera).fakeCamera.calls === 1);
		await phone.evaluate(leaveAndComeBack);
		await phone.waitForFunction(
			() => (window as unknown as WithCamera).fakeCamera.streams.length === 2
		);
		await phone.waitForTimeout(500);
		expect(await cameraState(phone)).toEqual({ running: [1], shown: 1 });
		await expect(phone.locator('video')).toBeVisible();
		await expect(phone.getByText('Die Kamera lässt sich hier nicht benutzen')).toHaveCount(0);
	});

test('a camera that is refused is named', async ({ page }) => {
	const [code] = await codesOf(page, SEVERAL);
	await page.goto('about:blank');
	await page.goto(`./#${code}`);
	await expect(page.getByText('Die Kamera lässt sich hier nicht benutzen')).toBeVisible();
});

for (const [part, file] of [
	['the reader', /\.wasm$/],
	['the script around it', /scanner-.*\.js$/]
] as const)
	test(`a scanner that does not load is not blamed on the paper: ${part}`, async ({
		page,
		context
	}) => {
		const codes = await codesOf(page, SEVERAL);
		const phone = await context.newPage();
		await phone.addInitScript(useFakeCamera, [100, 100, 100]);
		const elsewhere: string[] = [];
		phone.on('request', (request) => {
			if (/^http/.test(request.url()) && !request.url().startsWith('http://localhost:4173/'))
				elsewhere.push(request.url());
		});
		await context.route(file, (route) => route.abort());
		await phone.goto(`./#${codes[0]}`);
		const notLoaded = phone.getByText('Der Scanner konnte nicht geladen werden');
		await expect(notLoaded).toBeVisible();
		await expect(phone.locator('video')).toBeHidden();

		const photo = phone.locator('input[type=file]');
		await photo.setInputFiles(await photoOf(codes[1]!));
		await expect(phone.getByText('Das Foto wird gelesen')).toHaveCount(0);
		await expect(notLoaded).toBeVisible();
		await expect(phone.getByText('kein Code gefunden')).toHaveCount(0);

		// The connection is back: both ways work again without loading the page anew.
		await context.unroute(file);
		await photo.setInputFiles(await photoOf(codes[1]!));
		await expect(phone.getByText(COLLECTED(2))).toBeVisible();
		await expect(notLoaded).toHaveCount(0);
		await phone.getByRole('button', { name: 'Kamera starten' }).click();
		await expect(phone.locator('video')).toBeVisible();
		expect((await cameraState(phone)).running).toHaveLength(1);
		expect(elsewhere).toEqual([]);
	});

test('a photo without a code and a file that is no photo are told apart', async ({ page }) => {
	const [code] = await codesOf(page, SEVERAL);
	await page.goto('about:blank');
	await page.goto(`./#${code}`);
	// The camera has had its say, so the text belongs to the photo.
	await expect(page.getByText('Die Kamera lässt sich hier nicht benutzen')).toBeVisible();
	const photo = page.locator('input[type=file]');
	const empty = Buffer.from(
		'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
		'base64'
	);
	await photo.setInputFiles({ name: 'empty.png', mimeType: 'image/png', buffer: empty });
	await expect(page.getByText('kein Code gefunden')).toBeVisible();
	const text = { name: 'photo.heic', mimeType: 'image/heic', buffer: Buffer.from('no picture') };
	await photo.setInputFiles(text);
	await expect(page.getByText('lässt sich nicht als Foto öffnen')).toBeVisible();
});
