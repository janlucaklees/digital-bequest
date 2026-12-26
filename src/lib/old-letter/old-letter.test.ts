import { describe, expect, it } from 'bun:test';
import { decodeMessage } from './old-letter';

const CIPHER =
	'U2FsdGVkX18soMozNq0HkaV/JdEZHweFkOcuEIKKp/ReoRIAc4rxqWvDpDxvWJcqy9N28jij3Uco0Nk+6scccA==';

describe('papers of the first version', () => {
	it('should always open.', async () => {
		expect(await decodeMessage(CIPHER, 'qwer1234')).toEqual(
			'May this work till the end of (my) time.'
		);
	});

	it('should never show random characters for a wrong password.', async () => {
		const wrong = Array.from({ length: 2000 }, (_, number) =>
			decodeMessage(CIPHER, `no ${number}`)
		);
		expect((await Promise.all(wrong)).filter(Boolean)).toEqual([]);
	});
});
