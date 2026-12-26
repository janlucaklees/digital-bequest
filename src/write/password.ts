export const MIN_PASSWORD_LENGTH = 12;

export type PasswordProblem = 'missing' | 'short' | 'different';

/** What keeps the password from being used, or null. */
export function findPasswordProblem(password: string, repetition: string): PasswordProblem | null {
	if (!password.trim()) return 'missing';
	if ([...password.trim()].length < MIN_PASSWORD_LENGTH) return 'short';
	return password === repetition ? null : 'different';
}
