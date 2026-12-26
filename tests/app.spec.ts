import { expect, test } from '@playwright/test';
import {
	createPaper,
	expectNoSidewaysScrolling,
	LETTER,
	longText,
	OPENING,
	PASSWORD,
	TOPICS,
	unlock,
	useFewerRounds,
	write
} from './helpers';

// The real number of rounds takes seconds each time. Only one test here uses it, and those with a photo
// or a film; for the others a thousandth is enough.
const WITH_REAL_ROUNDS = 'the link in the PDF brings everything back for changes';

test.beforeEach(async ({ page, context }, { title }) => {
	page.on('pageerror', (error) => {
		throw error;
	});
	if (title !== WITH_REAL_ROUNDS) await context.addInitScript(useFewerRounds);
});

test('the notes of a single code open step by step', async ({ page, context }) => {
	await write(page, TOPICS);
	const { codes } = await createPaper(page);
	expect(codes).toHaveLength(1);

	const phone = await context.newPage();
	await phone.goto(`./#${codes[0]}`);
	await expect(phone.getByText('Damit deine Liebsten')).toHaveCount(0);
	await unlock(phone, 'ein falsches Passwort');
	await expect(phone.getByRole('alert')).toContainText('passt nicht');
	await unlock(phone);

	// The funeral comes first, because it is decided in the first days.
	await expect(phone.getByText('Keine große Feier. 猫の写真 🐈')).toBeVisible();
	await phone.getByRole('button', { name: 'Erledigt, weiter' }).click();
	await expect(phone.getByText('482915', { exact: true })).toBeVisible();
	await phone.getByRole('button', { name: 'Erledigt, weiter' }).click();
	await phone.getByRole('button', { name: 'Erledigt, weiter' }).click();
	await expect(phone.getByText('3 von 3 erledigt.')).toBeVisible();

	await phone.getByRole('button', { name: 'Alles als einen Text zeigen' }).click();
	await expect(phone.locator('pre')).toContainText('PIN: 482915');
	await expect(phone.locator('pre')).not.toContainText('letter');
	// The encrypted text does not stay in the address.
	expect(phone.url()).not.toContain(codes[0]);
});

test('several codes are collected in any order, also in several tabs', async ({
	page,
	context
}) => {
	await write(page, { ...TOPICS, Computer: longText(2500) });
	const { codes } = await createPaper(page);
	expect(codes.length).toBeGreaterThan(2);

	const phone = await context.newPage();
	await phone.goto(`./#${codes.at(-1)}`);
	await expect(phone.getByLabel('Code 1: fehlt')).toBeVisible();
	for (const code of codes.slice(0, -1)) {
		const tab = await context.newPage();
		await tab.goto(`./#${code}`);
		await expect(
			tab.getByText(/von 4 Codes gescannt|Diese Notizen sind für Sie/).first()
		).toBeVisible();
		await tab.close();
	}
	await unlock(phone);
	await expect(phone.getByText('0 von 4 erledigt.')).toBeVisible();
	await expect(phone.getByText('fehlen Teile')).toHaveCount(0);
});

test('a lost code costs only its own part', async ({ page }) => {
	await write(page, { ...TOPICS, Computer: longText(2500) });
	const { codes } = await createPaper(page);
	await page.goto('about:blank');
	await page.goto(`./#${codes[0]}`);
	await page.getByRole('button', { name: 'Ohne die fehlenden Codes weiter' }).click();
	await unlock(page);
	await expect(page.getByText('fehlen Teile')).toBeVisible();
	await expect(page.getByText('Keine große Feier')).toBeVisible();
	await expect(page.getByRole('button', { name: /Dieses Blatt ändern/ })).toHaveCount(0);
	await page.getByRole('button', { name: 'Die fehlenden Codes scannen' }).click();
	await expect(page.getByLabel('Code 2: fehlt')).toBeVisible();
});

test(WITH_REAL_ROUNDS, async ({ page }) => {
	// Opens four times with the real number of rounds, which takes long on a busy machine.
	test.slow();
	await write(page, TOPICS);
	// The topic written last is still open.
	await page.getByRole('checkbox').check();
	const { editLink } = await createPaper(page);

	await page.goto('about:blank');
	await page.goto(editLink);
	await unlock(page);
	await expect(page.getByLabel('Dein Brief', { exact: true })).toHaveValue(LETTER, OPENING);
	await expect(page.getByLabel('Passwort', { exact: true })).toHaveValue(PASSWORD);
	await page.getByRole('button', { name: /^Beerdigung/ }).click();
	await expect(page.getByLabel('In deinen Worten')).toHaveValue(TOPICS.Beerdigung);
	await expect(page.getByRole('checkbox')).toBeChecked();
	expect((await createPaper(page)).codes).toHaveLength(1);
});

test('no paper without text and a repeated password', async ({ page }) => {
	await page.goto('./');
	const create = page.getByRole('button', { name: 'PDF erstellen' });
	await expect(create).toBeDisabled();
	await write(page, { Handy: 'PIN: 1' });
	await expect(create).toBeEnabled();
	await page.getByLabel('Passwort wiederholen').fill('something else');
	await expect(create).toBeDisabled();
	await expect(page.getByText('Die beiden Passwörter sind nicht gleich.').first()).toBeVisible();
});

test('a suggested password is shown and ready to use', async ({ page }) => {
	await page.goto('./');
	await page.getByRole('button', { name: 'Passwort vorschlagen' }).click();
	const password = page.getByLabel('Passwort', { exact: true });
	await expect(password).toHaveValue(/^([a-z2-9]{4}-){3}[a-z2-9]{4}$/);
	await expect(password).toHaveAttribute('type', 'text');
	await expect(page.getByLabel('Passwort wiederholen')).toHaveValue(await password.inputValue());
});

test('a finished paper is withdrawn as soon as something changes', async ({ page }) => {
	await write(page, TOPICS);
	await createPaper(page);
	await expect(page.getByText('Dein PDF ist fertig.')).toBeVisible();
	await page.getByLabel('Dein Brief', { exact: true }).fill('Anders.');
	await expect(page.getByText('Dein PDF ist fertig.')).toHaveCount(0);
});

test('changing the language keeps the text', async ({ page }) => {
	await write(page, { Handy: 'PIN: 1234' });
	await page.getByRole('button', { name: '日本語' }).click();
	await expect(page.getByLabel('あなたの言葉で')).toHaveValue('PIN: 1234');
	await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
	await page.reload();
	await expect(page.getByText('大切な人が、困らないように。')).toBeVisible();
});

test('a paper of the first version still opens', async ({ page }) => {
	const cipher =
		'U2FsdGVkX18soMozNq0HkaV/JdEZHweFkOcuEIKKp/ReoRIAc4rxqWvDpDxvWJcqy9N28jij3Uco0Nk+6scccA==';
	for (const name of ['c', 'cipher']) {
		await page.goto(`./?${name}=${encodeURIComponent(cipher)}`);
		await unlock(page, 'wrong');
		await expect(page.getByRole('alert')).toBeVisible();
		await unlock(page, 'qwer1234');
		await expect(page.getByText('May this work till the end of (my) time.')).toBeVisible();
	}
});

test('damaged and forgotten codes are explained', async ({ page }) => {
	await page.goto('./#nonsense');
	await expect(page.getByText('ist beschädigt')).toBeVisible();
	await page.goto('about:blank');
	await page.goto('./#open=AAAAAAAAAAAAAAAAAAAAAA');
	await expect(page.getByText('nicht mehr gespeichert')).toBeVisible();
});

test('nothing sticks out on a phone, in any language', async ({ page }) => {
	await page.setViewportSize({ width: 360, height: 740 });
	await page.goto('./');
	// The cross stands in the middle and on its own.
	const languages = await page.getByRole('navigation', { name: 'Sprache' }).boundingBox();
	expect(languages!.x).toBeGreaterThan(360 / 2 + 50);
	await write(page, { ...TOPICS, Computer: longText(1500) });
	const { codes } = await createPaper(page);
	for (const language of ['English', '日本語', 'Deutsch']) {
		await page.getByRole('button', { name: language }).click();
		await expectNoSidewaysScrolling(page);
	}
	await page.goto('about:blank');
	await page.goto(`./#${codes[0]}`);
	await expectNoSidewaysScrolling(page);
	await page.getByRole('button', { name: 'Ohne die fehlenden Codes weiter' }).click();
	await unlock(page);
	await expect(page.getByText('fehlen Teile')).toBeVisible();
	await expectNoSidewaysScrolling(page);
});
