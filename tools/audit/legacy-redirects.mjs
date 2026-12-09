import assert from 'node:assert/strict';

const expectedRedirects = {
	'/rs3': '/rs3/tasks',
	'/osrs': '/osrs/tasks',
	'/rs3/dailies': '/rs3/tasks',
	'/rs3/farming': '/rs3/timers',
	'/osrs/dailies': '/osrs/tasks',
};

const fs = await import('node:fs/promises');
const path = await import('node:path');
const { fileURLToPath } = await import('node:url');
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

for (const [legacyRoute, canonicalRoute] of Object.entries(expectedRedirects)) {
	const segments = legacyRoute.split('/').filter(Boolean);
	const filePath =
		segments.length === 1
			? path.join(repoRoot, 'src', 'pages', segments[0], 'index.astro')
			: path.join(repoRoot, 'src', 'pages', ...segments.slice(0, -1), `${segments.at(-1)}.astro`);
	const source = await fs.readFile(filePath, 'utf8');
	assert.match(source, new RegExp(`Astro\\.redirect\\(['"]${canonicalRoute.replace('/', '\\/')}['"],\\s*308\\)`));
}

console.log(`Legacy redirect audit passed for ${Object.keys(expectedRedirects).length} aliases.`);
