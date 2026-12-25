import { isPasswordConfirmed, isRepetitionWrong } from './password-check';

describe('Password check', () => {
	it('should accept a password that was repeated correctly.', () => {
		expect(isPasswordConfirmed('qwer1234', 'qwer1234')).toBe(true);
		expect(isRepetitionWrong('qwer1234', 'qwer1234')).toBe(false);
	});

	it('should reject and report a repetition that differs.', () => {
		expect(isPasswordConfirmed('qwer1234', 'qwer123')).toBe(false);
		expect(isRepetitionWrong('qwer1234', 'qwer123')).toBe(true);
	});

	it('should reject but not report a repetition that was not typed yet.', () => {
		expect(isPasswordConfirmed('qwer1234', '')).toBe(false);
		expect(isRepetitionWrong('qwer1234', '')).toBe(false);
	});

	it('should reject an empty password.', () => {
		expect(isPasswordConfirmed('', '')).toBe(false);
		expect(isRepetitionWrong('', '')).toBe(false);
	});
});
