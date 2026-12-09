import { StorageKeyBuilder } from './keys-builder.ts';
import { migrateStorageShape } from './migrations.ts';
export { getLastMigrationTelemetry } from './migrations.ts';
import {
	ACTIVE_PROFILE_KEY,
	GLOBAL_PROFILES_KEY,
	STORAGE_EVENT_NAME,
	STORAGE_EXPORT_SCHEMA_VERSION,
	STORAGE_ROOT,
	STORAGE_SCHEMA_VERSION,
	createProfileKey,
	createProfilePrefix,
} from './namespace.ts';

type StoragePayload = Storage | null;
const MAX_IMPORT_TOKEN_LENGTH = 500_000;
const MAX_IMPORT_ENTRIES = 5_000;
export const MAX_PROFILE_NAME_LENGTH = 64;

let currentProfileName = 'default';
let currentProfilePrefix = createProfilePrefix('default');
let storageBackend: StoragePayload = typeof window !== 'undefined' ? window.localStorage : null;

function emitStorageChange(detail: Record<string, unknown>) {
	if (typeof window === 'undefined') {
		return;
	}

	window.dispatchEvent(
		new CustomEvent(STORAGE_EVENT_NAME, {
			detail: {
				profile: currentProfileName,
				...detail,
			},
		}),
	);
}

function loadJsonInternal<T>(key: string, fallback: T, storage: StoragePayload): T {
	if (!storage) return fallback;

	try {
		const raw = storage.getItem(key);
		return raw !== null ? JSON.parse(raw) : fallback;
	} catch {
		return fallback;
	}
}

function saveJsonInternal(key: string, value: unknown, storage: StoragePayload) {
	if (!storage) return;
	try {
		storage.setItem(key, JSON.stringify(value));
	} catch (e) {
		console.warn(`[StorageService] Failed to save key "${key}". Storage might be full.`, e);
	}
}

function removeKeyInternal(key: string, storage: StoragePayload) {
	if (!storage) return;
	storage.removeItem(key);
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

export function normalizeProfileName(value: unknown): string | null {
	if (typeof value !== 'string') return null;
	const normalized = value.trim();
	if (!normalized || normalized.length > MAX_PROFILE_NAME_LENGTH) return null;
	if (normalized.includes(':') || /[\u0000-\u001F\u007F]/u.test(normalized)) return null;
	return normalized;
}

export function isSafeProfileName(value: unknown): value is string {
	return normalizeProfileName(value) !== null;
}

type ValidImportPayload = Record<string, unknown> & {
	profile: string;
	profileData: Record<string, unknown>;
};

type ImportTokenInspection =
	| { valid: true; data: ValidImportPayload; entries: Array<[string, string | null]> }
	| { valid: false; message: string };

function ensureProfilesGlobal(storage: StoragePayload) {
	const profiles = loadJsonInternal<string[] | null>(GLOBAL_PROFILES_KEY, null, storage);
	if (!Array.isArray(profiles) || profiles.length === 0) {
		saveJsonInternal(GLOBAL_PROFILES_KEY, ['default'], storage);
	}
}

function ensureSchema(storage: StoragePayload) {
	const schemaVersion = loadJsonInternal(
		createProfileKey(createProfilePrefix(currentProfileName), StorageKeyBuilder.schemaVersion()),
		0,
		storage,
	);
	if (!schemaVersion) {
		save(StorageKeyBuilder.schemaVersion(), STORAGE_SCHEMA_VERSION);
	}
}

export function initStorageService(initialProfileName?: string, customStorage: StoragePayload = null) {
	if (customStorage) {
		storageBackend = customStorage;
	}

	ensureProfilesGlobal(storageBackend);
	if (storageBackend) {
		migrateStorageShape(storageBackend);
	}
	const globalActive = getActiveProfileGlobal();
	setActiveProfile(initialProfileName || globalActive || 'default');
	ensureSchema(storageBackend);
}

export function setActiveProfile(profileName: string, persistGlobal = true) {
	currentProfileName = normalizeProfileName(profileName) || 'default';
	currentProfilePrefix = createProfilePrefix(currentProfileName);

	const profiles = new Set(getAllProfilesGlobal());
	profiles.add(currentProfileName);
	saveAllProfilesGlobal(Array.from(profiles));

	if (persistGlobal) {
		saveGlobal(ACTIVE_PROFILE_KEY, currentProfileName);
	}

	ensureSchema(storageBackend);
	emitStorageChange({ scope: 'profile', key: ACTIVE_PROFILE_KEY });
}

export function getActiveProfile() {
	return currentProfileName;
}

export function getActiveProfileGlobal() {
	return normalizeProfileName(loadGlobal(ACTIVE_PROFILE_KEY, 'default')) || 'default';
}

export function getProfilePrefix() {
	return currentProfilePrefix;
}

export function getStorageBackend() {
	return storageBackend;
}

export function buildProfileKey(key: string) {
	return createProfileKey(currentProfilePrefix, key);
}

export function loadGlobal<T>(key: string, fallback: T): T {
	return loadJsonInternal<T>(key, fallback, storageBackend);
}

export function saveGlobal(key: string, value: unknown) {
	saveJsonInternal(key, value, storageBackend);
	emitStorageChange({ scope: 'global', key });
}

export function removeGlobal(key: string) {
	removeKeyInternal(key, storageBackend);
	emitStorageChange({ scope: 'global', key });
}

export function load<T>(key: string, fallback: T): T {
	return loadJsonInternal<T>(buildProfileKey(key), fallback, storageBackend);
}

export function save(key: string, value: unknown) {
	saveJsonInternal(buildProfileKey(key), value, storageBackend);
	emitStorageChange({ scope: 'profile', key });
}

export function remove(key: string) {
	removeKeyInternal(buildProfileKey(key), storageBackend);
	emitStorageChange({ scope: 'profile', key });
}

export function getAllProfilesGlobal(): string[] {
	const profiles = loadGlobal<string[]>(GLOBAL_PROFILES_KEY, ['default']);
	if (!Array.isArray(profiles)) return ['default'];
	const normalized = profiles
		.map((profile) => normalizeProfileName(profile))
		.filter((profile): profile is string => profile !== null);
	return Array.from(new Set(['default', ...normalized]));
}

export function saveAllProfilesGlobal(profileList: string[]) {
	const unique = Array.from(
		new Set(
			(Array.isArray(profileList) ? profileList : [])
				.map((profile) => normalizeProfileName(profile))
				.filter((profile): profile is string => profile !== null),
		),
	);
	saveGlobal(GLOBAL_PROFILES_KEY, Array.from(new Set(['default', ...unique])));
}

export function deleteProfile(profileName: string) {
	if (!storageBackend) return;

	const target = normalizeProfileName(profileName) || '';
	if (!target || target === 'default') return;

	const prefix = createProfilePrefix(target);
	const keysToDelete: string[] = [];

	for (let index = 0; index < storageBackend.length; index += 1) {
		const key = storageBackend.key(index);
		if (key && key.startsWith(prefix)) {
			keysToDelete.push(key);
		}
	}

	keysToDelete.forEach((key) => storageBackend?.removeItem(key));

	const remaining = getAllProfilesGlobal().filter((profile) => profile !== target);
	saveAllProfilesGlobal(remaining);

	if (getActiveProfileGlobal() === target) {
		setActiveProfile('default');
	} else {
		emitStorageChange({ scope: 'profile-list', key: GLOBAL_PROFILES_KEY });
	}
}

export function listCurrentProfileEntries() {
	if (!storageBackend) return {} as Record<string, unknown>;

	const payload: Record<string, unknown> = {};

	for (let index = 0; index < storageBackend.length; index += 1) {
		const key = storageBackend.key(index);
		if (key && key.startsWith(currentProfilePrefix)) {
			const localKey = key.slice(currentProfilePrefix.length);
			payload[localKey] = load(localKey, null);
		}
	}

	return payload;
}

export function hasCurrentProfileEntries() {
	return Object.keys(listCurrentProfileEntries()).length > 0;
}

export function replaceCurrentProfileEntries(entries: Record<string, unknown>, clearExisting = true) {
	if (!storageBackend) return;

	if (clearExisting) {
		const keysToDelete: string[] = [];
		for (let index = 0; index < storageBackend.length; index += 1) {
			const key = storageBackend.key(index);
			if (key && key.startsWith(currentProfilePrefix)) {
				keysToDelete.push(key);
			}
		}

		keysToDelete.forEach((key) => storageBackend?.removeItem(key));
	}

	for (const [localKey, value] of Object.entries(entries || {})) {
		saveJsonInternal(buildProfileKey(localKey), value, storageBackend);
	}

	emitStorageChange({ scope: 'profile', key: 'server-restore' });
}

function encodeBase64Unicode(value: string) {
	const bytes = new TextEncoder().encode(value);
	let binary = '';
	bytes.forEach((byte) => {
		binary += String.fromCharCode(byte);
	});
	return btoa(binary);
}

function decodeBase64Unicode(value: string) {
	const binary = atob(value);
	const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
	return new TextDecoder().decode(bytes);
}

export function buildExportToken() {
	if (!storageBackend) return '';

	const profile = getActiveProfile();
	const payload = {
		exportVersion: STORAGE_EXPORT_SCHEMA_VERSION,
		storageSchemaVersion: STORAGE_SCHEMA_VERSION,
		exportedAt: new Date().toISOString(),
		profile,
		globals: {
			root: STORAGE_ROOT,
			profiles: getAllProfilesGlobal(),
			activeProfile: getActiveProfileGlobal(),
		},
		profileData: {} as Record<string, string | null>,
	};

	for (let index = 0; index < storageBackend.length; index += 1) {
		const key = storageBackend.key(index);
		if (key && key.startsWith(getProfilePrefix())) {
			payload.profileData[key] = storageBackend.getItem(key);
		}
	}

	return encodeBase64Unicode(JSON.stringify(payload));
}

export function inspectImportToken(rawToken: string): ImportTokenInspection {
	if (!storageBackend) return { valid: false, message: 'Local storage is unavailable.' };
	if (String(rawToken || '').trim().length > MAX_IMPORT_TOKEN_LENGTH) {
		return { valid: false, message: 'This token is too large to import safely.' };
	}

	try {
		const decoded = decodeBase64Unicode(String(rawToken || '').trim());
		const data: unknown = JSON.parse(decoded);

		if (!isRecord(data) || !isSafeProfileName(data.profile)) {
			return { valid: false, message: 'The token does not contain a valid profile.' };
		}

		if (!isRecord(data.profileData)) {
			return { valid: false, message: 'The token does not contain profile data.' };
		}
		const entries = Object.entries(data.profileData);
		const prefix = createProfilePrefix(data.profile);
		if (entries.length > MAX_IMPORT_ENTRIES) {
			return { valid: false, message: 'The token contains too many profile entries.' };
		}
		const validEntries: Array<[string, string | null]> = [];

		for (const [key, value] of entries) {
			if (!key.startsWith(prefix) || (typeof value !== 'string' && value !== null)) {
				return { valid: false, message: 'The token contains an unscoped or invalid profile entry.' };
			}
			if (value !== null) {
				try {
					JSON.parse(value);
				} catch {
					return { valid: false, message: 'The token contains malformed stored data.' };
				}
			}
			validEntries.push([key, value]);
		}

		return { valid: true, data: data as ValidImportPayload, entries: validEntries };
	} catch {
		return { valid: false, message: 'The token is not valid encoded JSON.' };
	}
}

export function importProfileToken(rawToken: string) {
	const inspection = inspectImportToken(rawToken);
	if (!inspection.valid) return null;

	try {
		const { data, entries: validEntries } = inspection;

		if (isRecord(data.globals) && Array.isArray(data.globals.profiles)) {
			const profiles = data.globals.profiles.filter(isSafeProfileName);
			if (profiles.length > 0 && profiles.length <= MAX_IMPORT_ENTRIES) {
				saveAllProfilesGlobal(profiles);
			}
		}

		validEntries.forEach(([key, value]) => {
			if (value === null) {
				storageBackend?.removeItem(key);
			} else {
				storageBackend?.setItem(key, value);
			}
		});

		setActiveProfile(data.profile);

		emitStorageChange({ scope: 'import', key: 'token' });
		return data;
	} catch {
		return null;
	}
}
