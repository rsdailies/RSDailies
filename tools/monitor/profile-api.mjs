const healthUrl = String(process.env.PROFILE_API_HEALTH_URL || '').trim();

if (!healthUrl) {
	console.log('Profile API monitor skipped: set PROFILE_API_HEALTH_URL to a deployed /api/health URL.');
	process.exit(0);
}

const startedAt = Date.now();
const response = await fetch(healthUrl, { headers: { Accept: 'application/json' } });
const elapsedMs = Date.now() - startedAt;
let payload = null;
try {
	payload = await response.json();
} catch {
	// The assertion below reports the useful failure.
}

if (!response.ok || payload?.status !== 'ok') {
	throw new Error(
		`Profile API health check failed: HTTP ${response.status}; payload status=${payload?.status || 'missing'}`,
	);
}

console.log(`Profile API healthy: ${healthUrl} (${elapsedMs} ms).`);
