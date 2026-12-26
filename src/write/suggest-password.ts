// Without i, l, o, 0 and 1, which are easily confused on paper. Only small letters, so nobody has to
// switch the keyboard of a phone for capitals.
const SIGNS = 'abcdefghjkmnpqrstuvwxyz23456789';
const GROUPS = 4;
const GROUP_LENGTH = 4;

/** A random password such as `k7mp-3xqv-9tbn-w4hc`: 31^16 possibilities, about 79 bits. */
export function suggestPassword(): string {
	// Bytes above the last full round of signs are skipped, or the first signs would come up more often.
	const limit = 256 - (256 % SIGNS.length);
	let signs = '';
	while (signs.length < GROUPS * GROUP_LENGTH) {
		const [byte = 255] = crypto.getRandomValues(new Uint8Array(1));
		if (byte < limit) signs += SIGNS[byte % SIGNS.length];
	}
	return signs.match(new RegExp(`.{${GROUP_LENGTH}}`, 'g'))!.join('-');
}
