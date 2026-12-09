import assert from 'node:assert/strict';
import contentBaseline from '../../src/content/games/content-baseline.json' with { type: 'json' };
import { createContentManifest, diffContentManifest } from '../../src/entities/content/content-diff.ts';
import { TRACKER_SECTIONS } from '../../src/entities/task/section-definitions.ts';

const current = createContentManifest(TRACKER_SECTIONS);
const diff = diffContentManifest(current, contentBaseline);

assert.equal(
	diff.length,
	0,
	`Content baseline drift detected: ${diff.map((entry) => `${entry.id} (${entry.status})`).join(', ')}`,
);

console.log(`Content diff audit passed for ${current.length} sections; no baseline drift detected.`);
