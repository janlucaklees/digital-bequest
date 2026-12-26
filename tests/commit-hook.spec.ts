import { expect, test } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Runs the real commit hook in a small repository of its own, with a build that only copies one file.
test.skip(({ browserName }) => browserName !== 'chromium', 'needs no browser');

const FAKE_BUILD = `#!/bin/sh
[ "$2" = build ] || exit 0
mkdir -p docs/assets
rm -f docs/assets/app-*
cp src/app.txt "docs/assets/app-$(cksum < src/app.txt | cut -d ' ' -f 1).txt"
cp src/app.txt docs/index.html
`;

test('a commit never holds a site that does not belong to its source', () => {
	const testInfo = test.info();
	const folder = testInfo.outputPath('repository');
	const tools = testInfo.outputPath('tools');
	const put = (file: string, text: string): void => writeFileSync(join(folder, file), text);
	const git = (...options: string[]): { isDone: boolean; output: string } => {
		const { status, stdout, stderr } = spawnSync('git', options, {
			cwd: folder,
			encoding: 'utf8',
			env: {
				PATH: `${tools}:${process.env.PATH}`,
				GIT_CONFIG_GLOBAL: '/dev/null',
				GIT_AUTHOR_NAME: 'Test',
				GIT_AUTHOR_EMAIL: 'test@example.org',
				GIT_COMMITTER_NAME: 'Test',
				GIT_COMMITTER_EMAIL: 'test@example.org'
			}
		});
		return { isDone: status === 0, output: stdout + stderr };
	};
	const committed = (file: string): string => git('show', `HEAD:${file}`).output;
	const stageSite = (): unknown => git('add', 'docs/index.html', 'docs/assets');

	for (const path of [tools, 'src', 'docs/todos', 'hooks'].map((path) =>
		path === tools ? tools : join(folder, path)
	))
		mkdirSync(path, { recursive: true });
	for (const tool of ['bun', 'bunx']) writeFileSync(join(tools, tool), FAKE_BUILD, { mode: 0o755 });
	for (const file of ['.husky', 'tests/papers/check-unchanged.sh'])
		cpSync(file, join(folder, file), { recursive: true });
	writeFileSync(join(folder, 'hooks/pre-commit'), '#!/bin/sh\nexec sh -e .husky/pre-commit\n', {
		mode: 0o755
	});
	git('init');
	git('commit', '--allow-empty', '-m', 'first');
	git('config', 'core.hooksPath', 'hooks');

	put('src/app.txt', 'one');
	git('add', 'src');
	const forgotten = git('commit', '-m', 'without the site');
	expect(forgotten.isDone).toBe(false);
	expect(forgotten.output).toContain('git add docs/index.html docs/assets');
	stageSite();
	expect(git('commit', '-m', 'with the site')).toMatchObject({ isDone: true });
	expect(committed('docs/index.html')).toBe('one');

	// Half-staged work: the build on disk holds more than what would be committed.
	put('src/app.txt', 'two');
	git('add', 'src');
	put('src/app.txt', 'three');
	git('commit', '-m', 'builds the site');
	stageSite();
	const half = git('commit', '-m', 'half');
	expect(half.isDone).toBe(false);
	expect(half.output).toContain('src/app.txt');
	expect(committed('docs/index.html')).toBe('one');

	// A new file that was forgotten counts as well.
	git('add', 'src');
	put('src/new.txt', 'new');
	expect(git('commit', '-m', 'forgotten file').isDone).toBe(false);
	git('add', 'src');
	expect(git('commit', '-m', 'whole')).toMatchObject({ isDone: true });
	expect(committed('docs/index.html')).toBe(readFileSync(join(folder, 'src/app.txt'), 'utf8'));

	// Notes in docs/ are never added, and unfinished work does not keep anyone from committing them.
	put('src/app.txt', 'unfinished');
	put('docs/todos/first.md', 'a');
	put('docs/todos/second.md', 'b');
	git('add', 'docs/todos/first.md');
	expect(git('commit', '-m', 'a note')).toMatchObject({ isDone: true });
	expect(git('show', '--name-only', '--format=', 'HEAD').output.trim()).toBe('docs/todos/first.md');
});
