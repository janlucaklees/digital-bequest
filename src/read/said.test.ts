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
	});

	it('should name spaces around a value instead of dropping them silently.', () => {
		const exactOf = (line: string): unknown => readLines(line)[0];
		const value = 'ab  cd';
		expect(exactOf('Password:  ab  cd ')).toEqual({
			kind: 'value',
			label: 'Password',
			value,
			exact: ' ab  cd '
		});
		// The space right after the colon belongs to the label. Wide and unbreakable ones count as well.
		for (const [line, exact] of [
			['Password: ab  cd', undefined],
			['Password：ab  cd', undefined],
			['Password： ab  cd', undefined],
			['Password: ab  cd\u3000', 'ab  cd\u3000'],
			['Password: ab  cd\u00a0', 'ab  cd\u00a0']
		] as const)
			expect(exactOf(line)).toEqual({ kind: 'value', label: 'Password', value, exact });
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
