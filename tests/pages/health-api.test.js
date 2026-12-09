import assert from 'node:assert/strict';
import test from 'node:test';
import { GET } from '../../src/pages/api/health.ts';

test('health endpoint returns a cache-free ok contract', async () => {
	const response = await GET({});
	const payload = await response.json();

	assert.equal(response.status, 200);
	assert.equal(payload.status, 'ok');
	assert.equal(payload.service, 'dailyscape-profile-api');
	assert.equal(response.headers.get('cache-control'), 'no-store');
});
