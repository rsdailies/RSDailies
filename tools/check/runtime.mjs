import assert from 'node:assert/strict';

const minimum = [22, 12, 0];
const actual = process.versions.node.split('.').map((part) => Number.parseInt(part, 10));

function compareVersions(left, right) {
	for (let index = 0; index < right.length; index += 1) {
		if ((left[index] || 0) !== right[index]) return (left[index] || 0) - right[index];
	}
	return 0;
}

assert.ok(
	compareVersions(actual, minimum) >= 0,
	`Unsupported Node.js version ${process.versions.node}. Dailyscape requires Node.js 22.12.0 or newer; use .nvmrc or .node-version.`,
);

console.log(`Runtime check passed: Node.js ${process.versions.node}.`);
