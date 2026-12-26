export type Line = { kind: 'text'; text: string } | { kind: 'value'; label: string; value: string };

// Short values like a PIN or a password, not the end of a sentence.
const LABEL_AND_VALUE = /^([^:：]{1,30})[:：] ?(\S.{0,59})$/;
const looksLikeSentence = (value: string): boolean =>
	/[.!?。]$/.test(value) ||
	value.split(' ').length > 3 ||
	/[、\u3040-\u30ff\u4e00-\u9fff]/.test(value);

/** Finds the lines that hold something to type in, so they can be shown large and copied. */
export function readLines(text: string): Line[] {
	return text
		.split('\n')
		.map((line) => line.trim())
		.filter(Boolean)
		.map((line) => {
			const [, label, value] = LABEL_AND_VALUE.exec(line) ?? [];
			return label && value && !looksLikeSentence(value)
				? { kind: 'value', label, value }
				: { kind: 'text', text: line };
		});
}
