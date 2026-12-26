import { expect, it } from 'bun:test';
import { findPasswordProblem } from './password';
import { suggestPassword } from './suggest-password';

const check = (password: string): string | null => findPasswordProblem(password, password);

it('accepts a suggested password and one of exactly the minimum length', () => {
	expect(check(suggestPassword())).toBeNull();
	expect(check('abcdefghijklmno')).toBeNull();
});

it('names what is wrong', () => {
	expect(check('   ')).toBe('missing');
	expect(check('abcdefghijklmn')).toBe('short');
	expect(findPasswordProblem('abcdefghijklmno', 'abcdefghijklmnO')).toBe('different');
});

it('does not count spaces that are ignored later', () => {
	expect(check('abc            def')).toBe('short');
});
