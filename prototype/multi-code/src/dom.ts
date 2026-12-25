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

/** A visible field for a password that the browser neither checks online nor stores. */
export function passwordField(id: string): HTMLInputElement {
	return el('input', {
		id,
		type: 'text',
		autocomplete: 'off',
		autocapitalize: 'none',
		spellcheck: false
	});
}
