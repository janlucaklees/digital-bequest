type Child = Node | string | null | false;

export function el<K extends keyof HTMLElementTagNameMap>(
	tag: K,
	properties: Partial<HTMLElementTagNameMap[K]> = {},
	...children: Child[]
): HTMLElementTagNameMap[K] {
	const element = Object.assign(document.createElement(tag), properties);
	element.append(...children.filter((child): child is Node | string => !!child));
	return element;
}

/** Keeps the browser from checking, correcting or storing what is typed. */
export function leaveAlone<T extends HTMLInputElement | HTMLTextAreaElement>(field: T): T {
	field.autocomplete = 'off';
	field.autocapitalize = 'none';
	field.spellcheck = false;
	field.setAttribute('autocorrect', 'off');
	return field;
}

export function passwordField(id: string): HTMLInputElement {
	return leaveAlone(el('input', { id, type: 'text' }));
}
