interface SyncPayload {
	profileName: string;
	data: Record<string, unknown>;
	timestamp: number;
}

export type ProfileSyncData = Record<string, unknown>;

export type ProfileMergeResult = {
	data: ProfileSyncData;
	conflicts: string[];
};

function serialized(value: unknown) {
	return JSON.stringify(value);
}

/**
 * Merge independent profile domains while making a same-key conflict explicit.
 * The remote value wins only for a true conflict, preventing an old device from
 * overwriting a newer server value while preserving unrelated local edits.
 */
export function mergeProfileEntries(
	base: ProfileSyncData,
	local: ProfileSyncData,
	remote: ProfileSyncData,
): ProfileMergeResult {
	const merged: ProfileSyncData = {};
	const conflicts: string[] = [];
	const keys = new Set([...Object.keys(base), ...Object.keys(local), ...Object.keys(remote)]);

	for (const key of keys) {
		const baseValue = base[key];
		const localHas = Object.hasOwn(local, key);
		const remoteHas = Object.hasOwn(remote, key);
		const baseHas = Object.hasOwn(base, key);
		const localChanged = localHas !== baseHas || serialized(local[key]) !== serialized(baseValue);
		const remoteChanged = remoteHas !== baseHas || serialized(remote[key]) !== serialized(baseValue);

		if (localChanged && remoteChanged && serialized(local[key]) !== serialized(remote[key])) {
			conflicts.push(key);
		}

		const winner = remoteChanged ? remote : localChanged ? local : remoteHas ? remote : local;
		if (Object.hasOwn(winner, key)) merged[key] = winner[key];
	}

	return { data: merged, conflicts };
}

type SyncResponse<T = Record<string, unknown>> = {
	ok: boolean;
	status: number;
	success?: boolean;
	message?: string;
	conflict?: boolean;
	serverTimestamp?: number;
	driver?: string;
	data?: T;
	syncedAt?: string;
};

type ClientEnvLike = Record<string, string | undefined>;

function getClientEnv(env?: ClientEnvLike) {
	if (env) return env;
	return ((import.meta.env as ClientEnvLike | undefined) ??
		(process.env as ClientEnvLike | undefined) ??
		{}) as ClientEnvLike;
}

function isTruthy(value: string | undefined) {
	return ['1', 'true', 'yes'].includes(
		String(value || '')
			.trim()
			.toLowerCase(),
	);
}

export function getClientServerSyncStatus(env?: ClientEnvLike) {
	const clientEnv = getClientEnv(env);
	const driver =
		String(clientEnv.PUBLIC_SERVER_SYNC_DRIVER || '')
			.trim()
			.toLowerCase() === 'filesystem'
			? 'filesystem'
			: 'disabled';
	const enabled = isTruthy(clientEnv.PUBLIC_ENABLE_SERVER_SYNC) && driver === 'filesystem';

	return {
		driver,
		enabled,
		message: enabled
			? 'Local server backup is enabled for this build.'
			: 'Server backup is disabled for this build. Use Import / Export to move or back up data.',
	};
}

async function readJson<T>(response: Response): Promise<SyncResponse<T>> {
	try {
		return {
			ok: response.ok,
			status: response.status,
			...((await response.json()) as Record<string, unknown>),
		} as SyncResponse<T>;
	} catch {
		return {
			ok: response.ok,
			status: response.status,
			success: false,
			message: `Server profile sync failed with status ${response.status}.`,
		};
	}
}

export async function fetchServerProfile(profileName: string) {
	const response = await fetch(`/api/profile?profileName=${encodeURIComponent(profileName)}`, {
		method: 'GET',
		headers: {
			Accept: 'application/json',
		},
	});

	return readJson<Record<string, unknown>>(response);
}

export async function syncServerProfile(payload: SyncPayload) {
	const response = await fetch('/api/profile', {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			Accept: 'application/json',
		},
		body: JSON.stringify(payload),
	});

	return readJson(response);
}
