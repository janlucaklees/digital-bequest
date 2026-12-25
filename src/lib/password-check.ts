export function isPasswordConfirmed(password: string, repetition: string): boolean {
	return password !== '' && password === repetition;
}

// An empty repetition is not wrong, only missing: the user has not got to it yet.
export function isRepetitionWrong(password: string, repetition: string): boolean {
	return repetition !== '' && password !== repetition;
}
