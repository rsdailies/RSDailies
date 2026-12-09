import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const watchFile = path.join(repoRoot, 'src', 'content', 'games', 'rs3', 'changelog-watch.json');
const watch = JSON.parse(await fs.readFile(watchFile, 'utf8'));
const now = Date.now();
const reviewedAt = Date.parse(`${watch.lastReviewedAt}T00:00:00Z`);
const reviewWindowMs = Number(watch.reviewWindowDays) * 24 * 60 * 60 * 1000;

assert.ok(Number.isFinite(reviewedAt), 'RS3 changelog watch needs a valid lastReviewedAt date.');
assert.ok(
	now - reviewedAt <= reviewWindowMs,
	'RS3 changelog review window is stale; review the watched sources and update the date.',
);

for (const source of watch.sources || []) {
	const response = await fetch(source.url, {
		headers: { 'User-Agent': 'Dailyscape-content-monitor/1.0' },
		signal: AbortSignal.timeout(15_000),
	});
	assert.ok(response.ok, `${source.id} responded with HTTP ${response.status}.`);
	const body = await response.text();
	for (const marker of source.markers || []) {
		assert.ok(
			body.toLowerCase().includes(String(marker).toLowerCase()),
			`${source.id} is missing expected marker: ${marker}`,
		);
	}
}

console.log(`RS3 changelog monitor passed for ${watch.sources.length} sources; reviewed ${watch.lastReviewedAt}.`);
