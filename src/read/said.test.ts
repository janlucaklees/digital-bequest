import { describe, expect, it } from 'bun:test';
import { readLines } from './said';

describe('readLines', () => {
	it('should pick out what has to be typed in.', () => {
		expect(readLines('PIN: 4829\n暗証番号：7731\nDisk password: lamp river 42')).toEqual([
			{ kind: 'value', label: 'PIN', value: '4829' },
			{ kind: 'value', label: '暗証番号', value: '7731' },
			{ kind: 'value', label: 'Disk password', value: 'lamp river 42' }
		]);
	});

	it('should never drop a colon that may belong to the value.', () => {
		for (const text of [
			'abc:def',
			'https://example.com/login',
			'aa:bb:cc:dd:ee:ff',
			'12:30',
			'\tindented  text '
		])
			expect(readLines(text)).toEqual([{ kind: 'text', text }]);
		expect(readLines('Password:  ab  cd ')).toEqual([
			{ kind: 'value', label: 'Password', value: 'ab  cd' }
		]);
	});

	it('should leave sentences as they are.', () => {
		for (const text of [
			'Cancel: Netflix and the gym at once',
			'Life insurance: Allianz.',
			'No colon'
		])
			expect(readLines(text)).toEqual([{ kind: 'text', text }]);
	});
});
