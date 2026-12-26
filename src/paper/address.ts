/** The address of this copy of the app. Every code leads back to it. */
export const pageAddress = (): string => location.origin + location.pathname;

// What a code of version 25 with the middle error correction holds, see pdf.ts.
const MAX_CHARACTERS = 997;

/** Bytes one code can hold when it also carries the address of the page. */
export const bytesPerCode = (address: string): number =>
	Math.floor(((MAX_CHARACTERS - address.length - 1) * 3) / 4);
