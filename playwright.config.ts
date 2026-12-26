import { defineConfig } from '@playwright/test';

// The build is served below a folder, as on GitHub Pages.
const address = 'http://localhost:4173/digital-bequest/';

export default defineConfig({
	testDir: 'tests',
	fullyParallel: true,
	// The machines of GitHub are slow: with more at once, deriving the key takes longer than a test waits.
	workers: process.env.CI ? 2 : 6,
	timeout: 60_000,
	// The slow key derivation takes seconds on purpose.
	expect: { timeout: 15_000 },
	use: { baseURL: address, locale: 'de-DE' },
	projects: [
		{ name: 'chromium', use: { browserName: 'chromium' } },
		// The engine of the iPhone.
		{ name: 'webkit', use: { browserName: 'webkit' } },
		{ name: 'firefox', use: { browserName: 'firefox' } }
	],
	webServer: { command: 'node tests/serve.mjs', url: address }
});
