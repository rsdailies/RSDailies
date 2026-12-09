import assert from 'node:assert/strict';
import test from 'node:test';

import { createClockDiagnostics } from '../../../src/shared/time/clock-diagnostics.ts';

test('clock diagnostics ignores normal elapsed time', () => {
	let wallClock = 1_000_000;
	let monotonic = 50_000;
	const diagnostics = createClockDiagnostics({
		wallClockNow: () => wallClock,
		monotonicNow: () => monotonic,
	});

	wallClock += 1_000;
	monotonic += 1_000;
	assert.equal(diagnostics.observe().clockShiftDetected, false);
});

test('clock diagnostics detects a forward wall-clock adjustment', () => {
	let wallClock = 1_000_000;
	let monotonic = 50_000;
	const diagnostics = createClockDiagnostics({
		wallClockNow: () => wallClock,
		monotonicNow: () => monotonic,
		thresholdMs: 30_000,
	});

	wallClock += 91_000;
	monotonic += 1_000;
	const result = diagnostics.observe();
	assert.equal(result.clockShiftDetected, true);
	assert.equal(result.shiftMs, 90_000);
	assert.equal(result.wallClockDeltaMs, 91_000);
	assert.equal(result.monotonicDeltaMs, 1_000);
});

test('clock diagnostics detects a backward wall-clock adjustment', () => {
	let wallClock = 1_000_000;
	let monotonic = 50_000;
	const diagnostics = createClockDiagnostics({
		wallClockNow: () => wallClock,
		monotonicNow: () => monotonic,
		thresholdMs: 30_000,
	});

	wallClock -= 59_000;
	monotonic += 1_000;
	const result = diagnostics.observe();
	assert.equal(result.clockShiftDetected, true);
	assert.equal(result.shiftMs, -60_000);
});
