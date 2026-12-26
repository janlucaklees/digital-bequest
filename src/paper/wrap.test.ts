import { describe, expect, it } from 'bun:test';
import { wrap } from './wrap';

// Every character is one unit wide.
const wrapAt = (text: string, width: number): string[] =>
	wrap(text, width, (part) => [...part].length);

describe('wrap', () => {
	it('should break between words and keep the line breaks of the author.', () => {
		expect(wrapAt('one two three\n\nfour', 8)).toEqual(['one two', 'three', '', 'four']);
	});

	it('should break an address that is longer than a line.', () => {
		expect(wrapAt('see https://example.org', 10)).toEqual(['see', 'https://ex', 'ample.org']);
	});

	it('should break Japanese without spaces, but not before a full stop.', () => {
		const lines = wrapAt('写真は机の引き出しにあります。猫をお願いします。', 8);
		expect(lines.join('')).toBe('写真は机の引き出しにあります。猫をお願いします。');
		expect(lines.length).toBeGreaterThan(2);
		for (const line of lines) {
			expect([...line].length).toBeLessThanOrEqual(8);
			expect(line).not.toMatch(/^[。、]/);
		}
	});
});
