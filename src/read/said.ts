export type Line =
	| { kind: 'text'; text: string }
	/** `exact` is there when spaces around the value were left out: nobody sees them, but they can count. */
	| { kind: 'value'; label: string; value: string; exact?: string };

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
			if (!label || !value || looksLikeSentence(value)) return { kind: 'text', text: line };
			// The first space behind the colon belongs to the label.
			const exact = line.slice(line.search(/[:：]/) + 1).replace(/^ /, '');
			return { kind: 'value', label, value, ...(exact !== value && { exact }) };
		});
}
