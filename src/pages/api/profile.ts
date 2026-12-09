import type { APIRoute } from 'astro';
import {
	ServerSyncDisabledError,
	readProfileBackup,
	resolveServerSyncConfig,
	writeProfileBackup,
} from '../../shared/server/profile-storage.ts';
import { consumeRateLimit } from '../../shared/server/rate-limit.ts';

function json(body: unknown, init: ResponseInit = {}) {
	return new Response(JSON.stringify(body), {
		...init,
		headers: {
			'Content-Type': 'application/json; charset=utf-8',
			...(init.headers || {}),
		},
	});
}

function clientKey(request: Request | undefined, profileName: string) {
	const forwarded = request?.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
	const address = forwarded || request?.headers.get('x-real-ip') || 'anonymous';
	return `${address}:${profileName}`;
}

function rateLimited(request: Request | undefined, profileName: string, limit: number) {
	const result = consumeRateLimit(clientKey(request, profileName), { limit });
	if (result.allowed) return null;
	return json(
		{ success: false, message: 'Too many profile sync requests. Try again later.' },
		{ status: 429, headers: { 'Retry-After': String(result.retryAfterSeconds) } },
	);
}

function withoutServerMetadata(data: Record<string, unknown>) {
	const entries = { ...data };
	delete entries._syncedAt;
	delete entries._timestamp;
	return entries;
}

export const GET: APIRoute = async ({ url, request }) => {
	const syncConfig = resolveServerSyncConfig();
	if (!syncConfig.enabled) {
		return json({ success: false, driver: syncConfig.driver, message: syncConfig.message }, { status: 503 });
	}

	const profileName = String(url.searchParams.get('profileName') || '').trim();

	if (!profileName) {
		return json({ success: false, message: 'profileName is required.' }, { status: 400 });
	}

	const limited = rateLimited(request, profileName, 60);
	if (limited) return limited;

	try {
		return json({
			success: true,
			driver: syncConfig.driver,
			data: withoutServerMetadata(await readProfileBackup(profileName)),
		});
	} catch (error) {
		if (error instanceof ServerSyncDisabledError) {
			return json({ success: false, driver: syncConfig.driver, message: error.message }, { status: 503 });
		}

		return json({ success: false, message: 'No backup found on server.' }, { status: 404 });
	}
};

export const POST: APIRoute = async ({ request }) => {
	const syncConfig = resolveServerSyncConfig();
	if (!syncConfig.enabled) {
		return json({ success: false, driver: syncConfig.driver, message: syncConfig.message }, { status: 503 });
	}

	try {
		const payload = await request.json();
		const profileName = String(payload?.profileName || '').trim();
		const data = payload?.data;
		const timestamp = Number(payload?.timestamp || Date.now());

		if (!profileName || !data || typeof data !== 'object') {
			return json({ success: false, message: 'Invalid profile sync payload.' }, { status: 400 });
		}

		const limited = rateLimited(request, profileName, 20);
		if (limited) return limited;

		const writeResult = await writeProfileBackup(profileName, data as Record<string, unknown>, timestamp);
		if (writeResult.conflict) {
			return json(
				{
					success: false,
					conflict: true,
					serverTimestamp: writeResult.serverTimestamp,
					message: 'A newer server profile exists. It was kept to prevent an older device from overwriting it.',
				},
				{ status: 409 },
			);
		}

		return json({
			success: true,
			driver: syncConfig.driver,
			syncedAt: new Date().toISOString(),
			serverTimestamp: writeResult.serverTimestamp,
		});
	} catch (error) {
		if (error instanceof ServerSyncDisabledError) {
			return json({ success: false, driver: syncConfig.driver, message: error.message }, { status: 503 });
		}

		return json({ success: false, message: 'Server failed to write data to disk.' }, { status: 500 });
	}
};
