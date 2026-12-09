export const DEFAULT_CLOCK_SHIFT_THRESHOLD_MS = 2 * 60 * 1000;

export type ClockDiagnostics = {
	clockShiftDetected: boolean;
	shiftMs: number;
	wallClockDeltaMs: number;
	monotonicDeltaMs: number;
	observedAt: number;
};

type ClockSource = {
	wallClockNow?: () => number;
	monotonicNow?: () => number;
	thresholdMs?: number;
};

type ClockSample = {
	wallClockMs: number;
	monotonicMs: number;
};

function defaultMonotonicNow() {
	return typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now();
}

/**
 * Compares wall-clock time (used by persisted timers) with a monotonic clock.
 * A system clock adjustment is reported without sending any user or task data.
 */
export function createClockDiagnostics({
	wallClockNow = () => Date.now(),
	monotonicNow = defaultMonotonicNow,
	thresholdMs = DEFAULT_CLOCK_SHIFT_THRESHOLD_MS,
}: ClockSource = {}) {
	let previous: ClockSample = {
		wallClockMs: wallClockNow(),
		monotonicMs: monotonicNow(),
	};
	let latest: ClockDiagnostics = {
		clockShiftDetected: false,
		shiftMs: 0,
		wallClockDeltaMs: 0,
		monotonicDeltaMs: 0,
		observedAt: previous.wallClockMs,
	};

	return {
		observe(): ClockDiagnostics {
			const current = {
				wallClockMs: wallClockNow(),
				monotonicMs: monotonicNow(),
			};
			const wallClockDeltaMs = current.wallClockMs - previous.wallClockMs;
			const monotonicDeltaMs = current.monotonicMs - previous.monotonicMs;
			const shiftMs = wallClockDeltaMs - monotonicDeltaMs;

			latest = {
				clockShiftDetected: Math.abs(shiftMs) >= thresholdMs,
				shiftMs,
				wallClockDeltaMs,
				monotonicDeltaMs,
				observedAt: current.wallClockMs,
			};
			previous = current;
			return latest;
		},
		getLast(): ClockDiagnostics {
			return latest;
		},
	};
}
