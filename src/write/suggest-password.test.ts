import { expect, it } from 'bun:test';
import { cleanPassword } from '../lib/letter/letter';
import { suggestPassword } from './suggest-password';

const many = Array.from({ length: 5000 }, suggestPassword);

it('suggests four groups of signs that are hard to confuse', () => {
	for (const password of many)
		expect(password).toMatch(/^([a-hjkmnp-z2-9]{4}-){3}[a-hjkmnp-z2-9]{4}$/);
	expect(new Set(many).size).toBe(many.length);
});

it('uses every sign about equally often', () => {
	const counts = new Map<string, number>();
	for (const sign of many.join('').replaceAll('-', ''))
		counts.set(sign, (counts.get(sign) ?? 0) + 1);
	expect(counts.size).toBe(31);
	const average = (many.length * 16) / 31;
	for (const count of counts.values()) expect(Math.abs(count / average - 1)).toBeLessThan(0.15);
});

it('suggests a password that the format does not change', () => {
	for (const password of many) expect(cleanPassword(password)).toBe(password);
});
