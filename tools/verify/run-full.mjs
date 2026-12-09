import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const repoRoot = fileURLToPath(new URL('../../', import.meta.url));
const isWindows = process.platform === 'win32';
const npmStep = (...args) =>
	isWindows ? { command: 'cmd.exe', args: ['/c', 'npm', ...args] } : { command: 'npm', args };

const nodeWithTypeStripping = (scriptPath) => ({
	command: 'node',
	args: ['--experimental-strip-types', scriptPath],
});

const steps = [
	{
		label: 'check:runtime',
		...nodeWithTypeStripping('tools/check/runtime.mjs'),
	},
	{
		label: 'check',
		...npmStep('run', 'check'),
	},
	{
		label: 'test',
		command: 'node',
		args: ['--experimental-strip-types', '--test', 'tests/**/*.test.js'],
	},
	{
		label: 'audit:content',
		...nodeWithTypeStripping('tools/audit/validate-content.mjs'),
	},
	{
		label: 'audit:content-ids',
		...nodeWithTypeStripping('tools/audit/content-ids.mjs'),
	},
	{
		label: 'audit:content-freshness',
		...nodeWithTypeStripping('tools/audit/content-freshness.mjs'),
	},
	{
		label: 'audit:content-diff',
		...nodeWithTypeStripping('tools/audit/content-diff.mjs'),
	},
	{
		label: 'audit:rs3-content',
		...nodeWithTypeStripping('tools/audit/rs3-content.mjs'),
	},
	{
		label: 'audit:domain-invariants',
		...nodeWithTypeStripping('tools/audit/domain-invariants.mjs'),
	},
	{
		label: 'audit:no-bootstrap',
		...nodeWithTypeStripping('tools/audit/no-bootstrap-js-controls.mjs'),
	},
	{
		label: 'audit:no-bootstrap-vocabulary',
		...nodeWithTypeStripping('tools/audit/no-bootstrap-class-vocabulary.mjs'),
	},
	{
		label: 'audit:no-legacy-surface',
		...nodeWithTypeStripping('tools/audit/no-legacy-shipped-surface.mjs'),
	},
	{
		label: 'audit:no-hash-links',
		...nodeWithTypeStripping('tools/audit/no-hash-action-links.mjs'),
	},
	{
		label: 'audit:control-semantics',
		...nodeWithTypeStripping('tools/audit/control-semantics.mjs'),
	},
	{
		label: 'audit:no-mojibake',
		...nodeWithTypeStripping('tools/audit/no-mojibake.mjs'),
	},
	{
		label: 'audit:line-endings',
		...nodeWithTypeStripping('tools/audit/line-endings.mjs'),
	},
	{
		label: 'audit:dependencies',
		...nodeWithTypeStripping('tools/audit/dependency-audit.mjs'),
	},
	{
		label: 'audit:hygiene',
		...nodeWithTypeStripping('tools/audit/repository-hygiene.mjs'),
	},
	{
		label: 'audit:routes',
		...nodeWithTypeStripping('tools/audit/verify-routes.mjs'),
	},
	{
		label: 'audit:legacy-redirects',
		...nodeWithTypeStripping('tools/audit/legacy-redirects.mjs'),
	},
	{
		label: 'audit:timers',
		...nodeWithTypeStripping('tools/audit/validate-timers.mjs'),
	},
	{
		label: 'build',
		...npmStep('run', 'build'),
	},
	{
		label: 'audit:control-coverage',
		command: 'node',
		args: ['tools/audit/control-coverage.mjs'],
	},
	{
		label: 'audit:headings',
		...nodeWithTypeStripping('tools/audit/heading-audit.mjs'),
	},
	{
		label: 'audit:asset-budget',
		...nodeWithTypeStripping('tools/audit/asset-budget.mjs'),
	},
	{
		label: 'test:e2e',
		command: 'node',
		args: ['tools/e2e/run-playwright.mjs'],
	},
];

function runStep(step) {
	return new Promise((resolve, reject) => {
		console.log(`\n[verify:full] ${step.label}`);
		const stdout = [];
		const stderr = [];
		const child = spawn(step.command, step.args, {
			cwd: repoRoot,
			stdio: ['ignore', 'pipe', 'pipe'],
			shell: false,
		});

		child.stdout?.on('data', (chunk) => {
			const text = chunk.toString();
			stdout.push(text);
			process.stdout.write(text);
		});

		child.stderr?.on('data', (chunk) => {
			const text = chunk.toString();
			stderr.push(text);
			process.stderr.write(text);
		});

		child.on('error', reject);
		child.on('exit', (code) => {
			if (code === 0) {
				resolve();
				return;
			}

			reject(new Error(`Step failed: ${step.label} (${code ?? 1})`));
		});
	});
}

for (const step of steps) {
	await runStep(step);
}
