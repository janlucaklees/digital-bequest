import { paraglideVitePlugin } from '@inlang/paraglide-js';
import solid from '@solidjs/vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, type Plugin } from 'vite';

// The page may only talk to its own server, so no library can send the text elsewhere.
// Not in development: Vite puts the styles into the page there, which this forbids.
const contentSecurityPolicy: Plugin = {
	name: 'content-security-policy',
	apply: 'build',
	transformIndexHtml: () => [
		{
			tag: 'meta',
			injectTo: 'head-prepend',
			attrs: {
				'http-equiv': 'Content-Security-Policy',
				content:
					"default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; font-src 'self'; connect-src 'self'; img-src 'self' blob: data:; manifest-src 'self'; base-uri 'none'; form-action 'none'"
			}
		}
	]
};

export default defineConfig({
	plugins: [
		paraglideVitePlugin({
			project: './project.inlang',
			outdir: './src/paraglide',
			strategy: ['localStorage', 'preferredLanguage', 'baseLocale']
		}),
		solid(),
		tailwindcss(),
		contentSecurityPolicy
	],
	// Relative paths, so the build works under any address, also in a fork with another name.
	base: './',
	build: {
		target: 'es2022',
		// The policy above does not allow fonts and pictures inside the style sheet.
		assetsInlineLimit: 0,
		outDir: './docs',
		// docs/ also holds to-dos and research. The build script clears its own old files itself.
		emptyOutDir: false
	}
});
