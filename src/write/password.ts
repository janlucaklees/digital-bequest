import { cleanPassword } from '../lib/letter/letter';

/** The minimum of NIST SP 800-63B-4 for a password that protects something on its own. */
export const MIN_PASSWORD_LENGTH = 15;

export type PasswordProblem = 'missing' | 'short' | 'different';

/** What keeps the password from being used, or null. */
export function findPasswordProblem(password: string, repetition: string): PasswordProblem | null {
	// Spaces around it or several in a row do not count when the codes are encrypted either.
	const cleaned = cleanPassword(password);
	if (!cleaned) return 'missing';
	if ([...cleaned].length < MIN_PASSWORD_LENGTH) return 'short';
	return password === repetition ? null : 'different';
}
