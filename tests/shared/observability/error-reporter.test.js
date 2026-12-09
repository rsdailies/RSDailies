import assert from 'node:assert/strict';
import test from 'node:test';
import { buildSafeErrorPayload } from '../../../src/shared/observability/error-reporter.ts';

test('error reporter strips URLs, emails, ids, and query strings from payloads', () => {
	const payload = buildSafeErrorPayload(
		new Error('Failed for jane@example.com at https://example.com/profile?id=abc'),
		'window-error',
		'/osrs/tasks?profile=jane#secret',
	);

	assert.equal(payload.message.includes('jane@example.com'), false);
	assert.equal(payload.message.includes('https://'), false);
	assert.equal(payload.route, '/osrs/tasks');
	assert.equal(payload.source, 'window-error');
});

test('error reporter provides a safe fallback for unknown rejection values', () => {
	const payload = buildSafeErrorPayload({ secret: 'should not be serialized' }, 'unhandled-rejection');

	assert.equal(payload.message, 'Unknown client error');
	assert.equal('stack' in payload, false);
});
