import { defineConfig } from '@playwright/test';

// BASE_URL tests a page that is already being served, for example the one for the phone.
const { BASE_URL } = process.env;

export default defineConfig({
	testDir: 'tests',
	workers: 4,
	// Working on a password takes seconds, and several tests do it at the same time.
	timeout: 120_000,
	expect: { timeout: 30_000 },
	use: { baseURL: BASE_URL ?? 'http://localhost:4173/', ignoreHTTPSErrors: true },
	projects: [
		{
			name: 'camera',
			grep: /by camera/,
			use: {
				browserName: 'chromium',
				permissions: ['camera'],
				launchOptions: {
					args: [
						'--use-fake-ui-for-media-stream',
						'--use-fake-device-for-media-stream',
						`--use-file-for-fake-video-capture=${process.cwd()}/fixture/camera.mjpeg`
					]
				}
			}
		},
		// Without a camera. Only Chromium can be given a film as one.
		{ name: 'chromium', use: { browserName: 'chromium' }, grepInvert: /by camera/ },
		// The engine of the iPhone.
		{ name: 'webkit', use: { browserName: 'webkit' }, grepInvert: /by camera/ },
		{ name: 'firefox', use: { browserName: 'firefox' }, grepInvert: /by camera/ }
	],
	webServer: BASE_URL
		? undefined
		: { command: 'node tests/serve.mjs', url: 'http://localhost:4173/' }
});
