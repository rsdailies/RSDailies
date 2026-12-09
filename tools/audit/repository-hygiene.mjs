import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const ignoredDirectories = [
	'dist/',
	'.astro/',
	'.astro-cache/',
	'.tmp/',
	'.vercel',
	'test-results/',
	'playwright-report/',
	'.playwright-mcp/',
	'user_data/',
];
const gitIgnore = await readFile(path.join(repoRoot, '.gitignore'), 'utf8');

for (const entry of ignoredDirectories) {
	assert.ok(gitIgnore.includes(entry), `Expected generated/runtime path ${entry} in .gitignore.`);
}

const gitDirectory = path.join(repoRoot, '.codex-gitdir');
const hasCodexGitDirectory = await stat(gitDirectory)
	.then((entry) => entry.isDirectory())
	.catch(() => false);

const gitArgs = hasCodexGitDirectory ? ['--git-dir=.codex-gitdir', '--work-tree=.', 'ls-files'] : ['ls-files'];

const trackedFiles = await new Promise((resolve, reject) => {
	execFile('git', gitArgs, { cwd: repoRoot, encoding: 'utf8' }, (error, stdout) => {
		if (error) reject(error);
		else resolve(stdout.split(/\r?\n/).filter(Boolean));
	});
});

const trackedRuntimeFiles = trackedFiles.filter((file) =>
	ignoredDirectories.some((directory) => file.startsWith(directory)),
);
const existingTrackedRuntimeFiles = [];
for (const file of trackedRuntimeFiles) {
	if (
		await stat(path.join(repoRoot, file))
			.then(() => true)
			.catch(() => false)
	) {
		existingTrackedRuntimeFiles.push(file);
	}
}
assert.deepEqual(
	existingTrackedRuntimeFiles,
	[],
	`Generated/runtime files are still present and tracked:\n${existingTrackedRuntimeFiles.join('\n')}`,
);

const packageJson = JSON.parse(await readFile(path.join(repoRoot, 'package.json'), 'utf8'));
assert.equal(packageJson.packageManager, 'npm@10.4.0', 'package.json must pin the supported npm version.');
assert.ok(await stat(path.join(repoRoot, 'package-lock.json')), 'package-lock.json is required.');
assert.ok(await stat(path.join(repoRoot, '.nvmrc')), '.nvmrc is required.');

console.log(`Repository hygiene audit passed for ${trackedFiles.length} tracked files.`);
