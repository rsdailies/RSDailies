import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = fileURLToPath(new URL('../../', import.meta.url));
const astroDir = path.join(repoRoot, 'dist/client/_astro');
const warnBytes = 160 * 1024;
const failBytes = 220 * 1024;
const routeFailBytes = 240 * 1024;

const entries = await readdir(astroDir, { withFileTypes: true });
const cssAssets = entries.filter((entry) => entry.isFile() && entry.name.endsWith('.css'));
assert.ok(cssAssets.length > 0, 'No built CSS assets found in dist/client/_astro.');

const sizedAssets = await Promise.all(
	cssAssets.map(async (entry) => {
		const { size } = await stat(path.join(astroDir, entry.name));
		return { name: entry.name, size };
	}),
);

const largest = sizedAssets.reduce((current, entry) => (entry.size > current.size ? entry : current));
assert.ok(
	largest.size <= failBytes,
	`CSS asset budget failed. Largest bundle ${largest.name} is ${(largest.size / 1024).toFixed(1)} KB raw; limit is ${(failBytes / 1024).toFixed(0)} KB.`,
);

if (largest.size > warnBytes) {
	console.warn(
		`[asset-budget] Warning: largest CSS bundle ${largest.name} is ${(largest.size / 1024).toFixed(1)} KB raw; warning threshold is ${(warnBytes / 1024).toFixed(0)} KB.`,
	);
}

const routes = ['/rs3/tasks', '/rs3/gathering', '/rs3/timers', '/osrs/tasks', '/osrs/ironman'];
const routeBudgets = [];
for (const route of routes) {
	const htmlPath = path.join(repoRoot, 'dist/client', route.slice(1), 'index.html');
	const html = await readFile(htmlPath, 'utf8');
	const cssReferences = new Set(
		[...html.matchAll(/(?:href|src)="(\/_astro\/[^"?]+\.css)(?:\?[^" ]*)?"/g)].map((match) => match[1]),
	);
	const bytes = await Promise.all(
		[...cssReferences].map(async (reference) =>
			stat(path.join(repoRoot, 'dist/client', reference.slice(1))).then((entry) => entry.size),
		),
	);
	const totalBytes = bytes.reduce((sum, size) => sum + size, 0);
	routeBudgets.push({ route, totalBytes });
	assert.ok(
		totalBytes <= routeFailBytes,
		`Route asset budget failed for ${route}: ${(totalBytes / 1024).toFixed(1)} KB raw; limit is ${(routeFailBytes / 1024).toFixed(0)} KB.`,
	);
}

const largestRoute = routeBudgets.reduce((current, route) => (route.totalBytes > current.totalBytes ? route : current));

console.log(
	`Asset budget audit passed. Largest CSS bundle: ${largest.name} (${(largest.size / 1024).toFixed(1)} KB raw); largest route payload: ${largestRoute.route} (${(largestRoute.totalBytes / 1024).toFixed(1)} KB CSS raw).`,
);
