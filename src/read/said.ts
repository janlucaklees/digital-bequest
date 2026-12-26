export type Line = { kind: 'text'; text: string } | { kind: 'value'; label: string; value: string };

// Short values like a PIN or a password, not the end of a sentence.
// A colon without a space behind it can be part of a password or an address and must not disappear.
const LABEL_AND_VALUE = /^\s*([^:：]{1,30})(?:: +|： *)(\S.{0,59})$/;
const looksLikeSentence = (value: string): boolean =>
	/[.!?。]$/.test(value) ||
	value.split(' ').length > 3 ||
	/[、\u3040-\u30ff\u4e00-\u9fff]/.test(value);

/** Finds the lines that hold something to type in, so they can be shown large and copied. */
export function readLines(text: string): Line[] {
	return text
		.split('\n')
		.filter((line) => line.trim())
		.map((line) => {
			const [, label, value] = LABEL_AND_VALUE.exec(line.trimEnd()) ?? [];
			return label && value && !looksLikeSentence(value)
				? { kind: 'value', label, value }
				: { kind: 'text', text: line };
		});
}
