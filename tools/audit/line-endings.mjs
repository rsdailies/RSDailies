import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const roots = [
	'README.md',
	'astro.config.mjs',
	'playwright.config.js',
	'svelte.config.js',
	'tsconfig.json',
	'vercel.json',
	'package.json',
	'biome.json',
	'src',
	'tests',
	'tools',
];
const textExtensions = new Set(['.astro', '.css', '.js', '.json', '.md', '.mdx', '.mjs', '.svelte', '.ts']);

async function collectFiles(entryPath) {
	const fullPath = path.join(repoRoot, entryPath);
	const stat = await fs.stat(fullPath);
	if (stat.isFile()) return [fullPath];

	const files = [];
	for (const child of await fs.readdir(fullPath, { withFileTypes: true })) {
		const childPath = path.join(fullPath, child.name);
		if (child.isDirectory()) files.push(...(await collectFiles(path.relative(repoRoot, childPath))));
		else if (textExtensions.has(path.extname(child.name))) files.push(childPath);
	}
	return files;
}

const files = (await Promise.all(roots.map((root) => collectFiles(root)))).flat();
const invalid = [];

for (const filePath of files) {
	const content = await fs.readFile(filePath, 'utf8');
	if (content.includes('\r\n') || content.includes('\r')) invalid.push(path.relative(repoRoot, filePath));
}

assert.equal(invalid.length, 0, `Expected LF-only text files; found other line endings in:\n${invalid.join('\n')}`);
console.log(`Line-ending audit passed for ${files.length} text files.`);
