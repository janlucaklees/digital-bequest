import { drawQrCode } from './qr-code';

// Just enough of a canvas to see which pixels are left on it; like in a browser, setting its size
// wipes it.
function createCanvas(): { canvas: HTMLCanvasElement; pixels: () => string } {
	let content = '';
	let width = 0;
	const canvas = {
		style: {},
		height: 0,
		get width() {
			return width;
		},
		set width(value: number) {
			width = value;
			content = '';
		},
		getContext: () => ({
			clearRect: () => (content = ''),
			createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }),
			putImageData: (image: { data: Uint8ClampedArray }) =>
				(content = Buffer.from(image.data).toString('base64'))
		})
	};
	return { canvas: canvas as unknown as HTMLCanvasElement, pixels: () => content };
}

describe('drawQrCode', () => {
	it('should draw a code for text that fits.', () => {
		const { canvas, pixels } = createCanvas();

		expect(drawQrCode(canvas, 'fits')).toBe(true);
		expect(pixels()).not.toBe('');
	});

	it('should remove the previous code when the text is too long.', () => {
		const { canvas, pixels } = createCanvas();
		drawQrCode(canvas, 'fits');

		expect(drawQrCode(canvas, 'x'.repeat(5000))).toBe(false);
		expect(pixels()).toBe('');
	});

	it('should draw the right code again once the text is shortened.', () => {
		const { canvas, pixels } = createCanvas();
		drawQrCode(canvas, 'fits');
		const expected = pixels();
		drawQrCode(canvas, 'x'.repeat(5000));

		expect(drawQrCode(canvas, 'fits')).toBe(true);
		expect(pixels()).toBe(expected);
	});
});
