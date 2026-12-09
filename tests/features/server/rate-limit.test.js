import assert from 'node:assert/strict';
import test from 'node:test';

import { consumeRateLimit, resetRateLimitsForTests } from '../../../src/shared/server/rate-limit.ts';

test.afterEach(() => resetRateLimitsForTests());

test('rate limiter allows a bounded window and returns retry timing after exhaustion', () => {
	assert.equal(consumeRateLimit('test', { limit: 2, windowMs: 1000, now: 0 }).allowed, true);
	assert.equal(consumeRateLimit('test', { limit: 2, windowMs: 1000, now: 100 }).allowed, true);

	const limited = consumeRateLimit('test', { limit: 2, windowMs: 1000, now: 200 });
	assert.equal(limited.allowed, false);
	assert.equal(limited.retryAfterSeconds, 1);

	assert.equal(consumeRateLimit('test', { limit: 2, windowMs: 1000, now: 1001 }).allowed, true);
});
