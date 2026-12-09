type RateLimitBucket = {
	count: number;
	windowStartedAt: number;
};

const buckets = new Map<string, RateLimitBucket>();

export function consumeRateLimit(
	key: string,
	{ limit, windowMs = 60_000, now = Date.now() }: { limit: number; windowMs?: number; now?: number },
) {
	const current = buckets.get(key);
	if (!current || now - current.windowStartedAt >= windowMs) {
		buckets.set(key, { count: 1, windowStartedAt: now });
		return { allowed: true, remaining: Math.max(0, limit - 1), retryAfterSeconds: 0 };
	}

	if (current.count >= limit) {
		return {
			allowed: false,
			remaining: 0,
			retryAfterSeconds: Math.max(1, Math.ceil((windowMs - (now - current.windowStartedAt)) / 1000)),
		};
	}

	current.count += 1;
	return { allowed: true, remaining: Math.max(0, limit - current.count), retryAfterSeconds: 0 };
}

export function resetRateLimitsForTests() {
	buckets.clear();
}
