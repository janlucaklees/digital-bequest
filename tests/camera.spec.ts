import { expect, test } from '@playwright/test';
import { existsSync } from 'node:fs';
import { readPaper, unlock } from './helpers';

const FILM = 'fixture/camera.mjpeg';

// Only Chromium can be given a film instead of a camera.
test.skip(({ browserName }) => browserName !== 'chromium', 'needs a camera');
test.skip(!!process.env.PRINT || !existsSync(FILM), 'needs a film, see README.md');
test.use({
	permissions: ['camera'],
	launchOptions: {
		args: [
			'--use-fake-device-for-media-stream',
			'--use-fake-ui-for-media-stream',
			`--use-file-for-fake-video-capture=${FILM}`
		]
	}
});

test('the camera collects all codes and leads on to the password', async ({ page }) => {
	const { codes } = await readPaper('fixture/paper.pdf');
	await page.goto(`./#${codes[0]}`);
	await expect(page.getByLabel('Passwort', { exact: true })).toBeVisible({ timeout: 25_000 });
	await unlock(page);
	await expect(page.getByText('von 4 erledigt.')).toBeVisible({ timeout: 20_000 });
	await expect(page.getByText('fehlen Teile')).toHaveCount(0);
});
