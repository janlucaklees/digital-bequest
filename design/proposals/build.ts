// Builds the self-contained proposal files. Run from the repository root:
// docker run --rm --user "$(id -u):$(id -g)" -v "$PWD/design/proposals":/p -w /p oven/bun:1-alpine bun build.ts
const src = new URL('./src/', import.meta.url).pathname;
const text = async (f: string): Promise<string> => (await Bun.file(src + f).text()).trim();
const font = async (family: string, file: string, descriptors: string): Promise<string> =>
	`@font-face{font-family:'${family}';${descriptors};src:url(data:font/woff2;base64,${Buffer.from(
		await Bun.file(`${src}fonts/${file}.woff2`).arrayBuffer()
	).toString('base64')}) format('woff2')}`;

const proposals = [
	{
		file: '1-mourning-border',
		title: 'Proposal 1, mourning border',
		fonts: [
			await font('Old Standard', 'old-standard-tt-latin-400-normal', 'font-weight:400'),
			await font(
				'Old Standard',
				'old-standard-tt-latin-400-italic',
				'font-weight:400;font-style:italic'
			),
			await font('Old Standard', 'old-standard-tt-latin-700-normal', 'font-weight:700')
		]
	},
	{
		file: '2-weight',
		title: 'Proposal 2, weight',
		fonts: [
			await font(
				'Roboto Flex',
				'roboto-flex-latin-standard-normal',
				'font-weight:100 1000;font-stretch:25% 151%'
			)
		]
	},
	{
		file: '3-concrete',
		title: 'Proposal 3, concrete',
		fonts: [await font('Commissioner', 'commissioner-latin-full-normal', 'font-weight:100 900')]
	},
	{
		file: '4-black-cross',
		title: 'Proposal 4, black cross',
		fonts: [await font('Commissioner', 'commissioner-latin-full-normal', 'font-weight:100 900')]
	}
];

for (const p of proposals) {
	const slots: Record<string, string> = {
		TITLE: p.title,
		FONTS: p.fonts.join('\n'),
		BASE: await text('base.css'),
		CSS: await text(`${p.file}.css`),
		MAST: await text('mast.tpl'),
		SHEET: await text('sheet.tpl'),
		LOGO: await text('logo.svg'),
		QR: await text('qr.svg'),
		MESSAGE: await text('message.txt'),
		// Line breaks as tags: the commit hook formats the built files and would reflow plain ones.
		LETTER: (await text('message.txt')).replaceAll('\n', '<br />'),
		CREDENTIALS: await text('credentials.txt')
	};
	let html = await text('template.tpl');
	for (let i = 0; i < 3; i++) html = html.replace(/\{\{([A-Z]+)\}\}/g, (_, k) => slots[k]);
	await Bun.write(new URL(`./${p.file}.html`, import.meta.url).pathname, html + '\n');
}
