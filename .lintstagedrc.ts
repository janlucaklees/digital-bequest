const excludeDocs = (files: string[]): string[] => files.filter((f) => !f.includes('/docs/'));

export default {
	'*.{js,ts,tsx}': (files) => {
		const filtered = excludeDocs(files);
		return filtered.length ? [`eslint ${filtered.join(' ')}`] : [];
	},
	'*.{js,ts,tsx,html,css,md,yml,yaml}': (files) => {
		const filtered = excludeDocs(files);
		return filtered.length ? [`prettier --write ${filtered.join(' ')}`] : [];
	}
};
