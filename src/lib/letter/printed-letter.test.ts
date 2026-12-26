import { expect, it } from 'bun:test';
import { LetterReader } from './letter';

// Printed papers cannot be changed. If this fails, papers that people already hold no longer open.
const PRINTED = 'AXO52z9wr8vH8Syg8KwAJzgBAQhlTapTHZdgWy9fc3nXNoE5Fi0dBuUoR-_U4TCKq7BvGP3jxT8f';

it('opens a code that was printed earlier', async () => {
	const letter = await new LetterReader().open([PRINTED], 'made-up-password');
	expect(letter?.pieces).toMatchObject([{ title: 'Phone', text: 'PIN: 4829 猫' }]);
});
