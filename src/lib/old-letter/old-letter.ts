import { md5 } from '@noble/hashes/legacy.js';

const MAGIC = 'Salted__';

// EVP_BytesToKey derives AES-256-CBC key+IV from password+salt using MD5,
// matching the scheme CryptoJS used internally — required for backwards-compatible decryption.
function evpBytesToKey(
	password: Uint8Array,
	salt: Uint8Array
): { key: Uint8Array<ArrayBuffer>; iv: Uint8Array<ArrayBuffer> } {
	const chunks: Uint8Array[] = [];
	let prev: Uint8Array = new Uint8Array(0);
	while (chunks.reduce((n, b) => n + b.length, 0) < 48) {
		const input = new Uint8Array(prev.length + password.length + salt.length);
		input.set(prev);
		input.set(password, prev.length);
		input.set(salt, prev.length + password.length);
		prev = md5(input);
		chunks.push(prev);
	}
	const derived = new Uint8Array(chunks.reduce((n, b) => n + b.length, 0));
	let offset = 0;
	for (const chunk of chunks) {
		derived.set(chunk, offset);
		offset += chunk.length;
	}
	return { key: derived.slice(0, 32), iv: derived.slice(32, 48) };
}

async function decrypt(cipherText: string, password: string): Promise<string> {
	try {
		const bytes = Uint8Array.from(atob(cipherText), (c) => c.charCodeAt(0));
		if (new TextDecoder().decode(bytes.slice(0, 8)) !== MAGIC) return '';
		const salt = bytes.slice(8, 16);
		const { key, iv } = evpBytesToKey(new TextEncoder().encode(password), salt);
		const cryptoKey = await crypto.subtle.importKey('raw', key, 'AES-CBC', false, ['decrypt']);
		const decrypted = await crypto.subtle.decrypt(
			{ name: 'AES-CBC', iv },
			cryptoKey,
			bytes.slice(16)
		);
		// About one in 256 wrong passwords decrypts to random bytes instead of failing.
		return new TextDecoder('utf-8', { fatal: true }).decode(decrypted);
	} catch {
		return '';
	}
}

/** Opens a paper of the first version. Empty when the password does not fit. */
export async function decodeMessage(cipherText: string, password: string): Promise<string> {
	// The first version took the password as it was typed, and devices spell "ü" in two ways.
	for (const spelling of new Set([
		password,
		password.normalize('NFC'),
		password.normalize('NFD')
	])) {
		const message = await decrypt(cipherText, spelling);
		if (message) return message;
	}
	return '';
}
