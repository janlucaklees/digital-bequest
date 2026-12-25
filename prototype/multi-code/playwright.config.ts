import { defineConfig } from '@playwright/test';

// BASE_URL tests a page that is already being served, for example the one for the phone.
const { BASE_URL } = process.env;

export default defineConfig({
	testDir: 'tests',
	workers: 3,
	timeout: 40_000,
	use: { baseURL: BASE_URL ?? 'http://localhost:4173/', ignoreHTTPSErrors: true },
	projects: [
		{
			name: 'chromium',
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
		// The engine of the iPhone. Only Chromium can be given a film as its camera.
		{ name: 'webkit', use: { browserName: 'webkit' }, grepInvert: /by camera/ },
		{ name: 'firefox', use: { browserName: 'firefox' }, grepInvert: /by camera/ }
	],
	webServer: BASE_URL
		? undefined
		: { command: 'node tests/serve.mjs', url: 'http://localhost:4173/' }
});
