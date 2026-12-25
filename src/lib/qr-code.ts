import QRCode from 'qrcode';

// Returns whether the code was drawn. When it was not, because the data is too long for a QR code,
// the canvas is left empty: an outdated code on it could not be told apart from a current one.
export function drawQrCode(canvas: HTMLCanvasElement, data: string): boolean {
	let drawn = false;

	// With a callback instead of a promise the library reports the result synchronously.
	QRCode.toCanvas(canvas, data, { errorCorrectionLevel: 'H' }, (error: unknown) => {
		drawn = !error;
	});

	// Setting the size wipes a canvas, even when the size stays the same.
	if (!drawn) canvas.width = canvas.height;

	return drawn;
}
