import { StorageKeyBuilder } from './keys-builder.ts';
import {
	ACTIVE_PROFILE_KEY,
	GLOBAL_PROFILES_KEY,
	STORAGE_EXPORT_SCHEMA_VERSION,
	STORAGE_SCHEMA_VERSION,
	createProfilePrefix,
} from './namespace.ts';
import {
	migrateLegacyCollapsedBlocks,
	migrateLegacyOverviewPins,
	migrateLegacyPageMode,
	migrateLegacySectionValue,
	migrateLegacyTimerStorage,
	migrateSectionTaskIds,
	migrateTaskIds,
	renameObjectKeys,
	renameValue,
} from './schema-v3.ts';

function loadJson<T>(key: string, fallback: T, storage: Storage): T {
	try {
		const raw = storage.getItem(key);
		return raw !== null ? JSON.parse(raw) : fallback;
	} catch {
		return fallback;
	}
}

function saveJson(key: string, value: unknown, storage: Storage) {
	storage.setItem(key, JSON.stringify(value));
}

export const CURRENT_STORAGE_SCHEMA_VERSION = STORAGE_SCHEMA_VERSION;
export const CURRENT_EXPORT_SCHEMA_VERSION = STORAGE_EXPORT_SCHEMA_VERSION;

export type MigrationTelemetry = {
	profilesScanned: number;
	profilesMigrated: number;
	oldestSourceVersion: number;
	targetVersion: number;
	durationMs: number;
	rolledBack: boolean;
};

let lastMigrationTelemetry: MigrationTelemetry | null = null;

export function getLastMigrationTelemetry() {
	return lastMigrationTelemetry ? { ...lastMigrationTelemetry } : null;
}

const LEGACY_TIMER_SECTION_KEY = 'rs3farming';
const TIMER_SECTION_KEY = 'timers';

function profileStorageKey(profileName: string, key: string) {
	return `${createProfilePrefix(profileName)}${key}`;
}

function getProfiles(storage: Storage) {
	const profiles = loadJson(GLOBAL_PROFILES_KEY, ['default'], storage);
	return Array.isArray(profiles) && profiles.length > 0 ? profiles : ['default'];
}

function ensureActiveProfile(profiles: string[], storage: Storage) {
	const activeProfile = storage.getItem(ACTIVE_PROFILE_KEY) || 'default';
	if (profiles.includes(activeProfile)) {
		return activeProfile;
	}

	const fallbackProfile = profiles[0] || 'default';
	storage.setItem(ACTIVE_PROFILE_KEY, fallbackProfile);
	return fallbackProfile;
}

function snapshotStorage(storage: Storage) {
	const snapshot: Array<[string, string]> = [];
	for (let index = 0; index < storage.length; index += 1) {
		const key = storage.key(index);
		const value = key === null ? null : storage.getItem(key);
		if (key !== null && value !== null) snapshot.push([key, value]);
	}
	return snapshot;
}

function restoreStorage(storage: Storage, snapshot: Array<[string, string]>) {
	const currentKeys: string[] = [];
	for (let index = 0; index < storage.length; index += 1) {
		const key = storage.key(index);
		if (key !== null) currentKeys.push(key);
	}
	currentKeys.forEach((key) => storage.removeItem(key));
	snapshot.forEach(([key, value]) => storage.setItem(key, value));
}

function migrateProfileStorage(profileName: string, storage: Storage) {
	const schemaVersionKey = profileStorageKey(profileName, StorageKeyBuilder.schemaVersion());
	const storedSchemaVersion = Number(loadJson(schemaVersionKey, 0, storage) || 0);
	let changed = false;

	if (storedSchemaVersion < 1) {
		const pageModeKey = profileStorageKey(profileName, 'pageMode');
		const viewModeKey = profileStorageKey(profileName, 'viewMode');
		const hasPageMode = storage.getItem(pageModeKey) !== null;
		const legacyViewMode = loadJson<string | null>(viewModeKey, null, storage);

		if (!hasPageMode && typeof legacyViewMode === 'string' && legacyViewMode.trim() !== '') {
			saveJson(pageModeKey, legacyViewMode, storage);
			changed = true;
		}
	}

	if (storedSchemaVersion < 2) {
		const pageModeKey = profileStorageKey(profileName, 'pageMode');
		const rs3PageModeKey = profileStorageKey(profileName, 'pageMode:rs3');
		const existingRs3PageMode = storage.getItem(rs3PageModeKey);
		const storedPageMode = loadJson<string | null>(pageModeKey, null, storage);
		const legacyViewMode = loadJson<string | null>(profileStorageKey(profileName, 'viewMode'), null, storage);
		const nextRs3PageMode =
			typeof storedPageMode === 'string' && storedPageMode.trim() !== ''
				? storedPageMode
				: typeof legacyViewMode === 'string' && legacyViewMode.trim() !== ''
					? legacyViewMode
					: null;

		if (existingRs3PageMode === null && nextRs3PageMode) {
			saveJson(rs3PageModeKey, nextRs3PageMode, storage);
			changed = true;
		}
	}

	if (storedSchemaVersion < 3) {
		const timerChildPrefix = `${LEGACY_TIMER_SECTION_KEY}::`;
		const replacements = [[timerChildPrefix, `${TIMER_SECTION_KEY}::`]];

		changed = migrateLegacyPageMode(storage, profileName, 'pageMode', profileStorageKey) || changed;
		changed = migrateLegacyPageMode(storage, profileName, 'pageMode:rs3', profileStorageKey) || changed;
		changed = migrateLegacyTimerStorage(storage, profileName, profileStorageKey, StorageKeyBuilder) || changed;
		changed = migrateLegacyOverviewPins(storage, profileName, profileStorageKey, StorageKeyBuilder) || changed;
		changed = migrateLegacyCollapsedBlocks(storage, profileName, profileStorageKey, StorageKeyBuilder) || changed;

		['completed', 'hiddenRows', 'removedRows'].forEach((key) => {
			changed =
				migrateLegacySectionValue(storage, profileName, key, profileStorageKey, (value) =>
					renameObjectKeys(value, replacements),
				) || changed;
		});

		['order'].forEach((key) => {
			changed =
				migrateLegacySectionValue(storage, profileName, key, profileStorageKey, (value) =>
					Array.isArray(value) ? value.map((entry) => renameValue(entry, replacements)) : value,
				) || changed;
		});

		['hideSection', 'showHidden', 'sort'].forEach((key) => {
			changed = migrateLegacySectionValue(storage, profileName, key, profileStorageKey) || changed;
		});
	}

	if (storedSchemaVersion < 4) {
		changed =
			migrateSectionTaskIds(storage, profileName, profileStorageKey, 'osrs-weekly', 'osrs-daily', [
				'miscellania-approval',
				'miscellania-resources',
			]) || changed;
	}

	if (storedSchemaVersion < 5) {
		changed =
			migrateTaskIds(storage, profileName, profileStorageKey, 'osrs-daily', {
				'zaff-battlestaves': 'osrs-zaff-battlestaves',
				'bert-sand': 'osrs-bert-sand',
			}) || changed;
		changed =
			migrateTaskIds(storage, profileName, profileStorageKey, 'osrs-weekly', {
				'tears-of-guthix': 'osrs-tears-of-guthix',
			}) || changed;
	}

	if (storedSchemaVersion !== CURRENT_STORAGE_SCHEMA_VERSION) {
		saveJson(schemaVersionKey, CURRENT_STORAGE_SCHEMA_VERSION, storage);
		changed = true;
	}

	return changed;
}

export function migrateStorageShape(storage = window.localStorage) {
	const startedAt = Date.now();
	const snapshot = snapshotStorage(storage);
	let profiles: string[] = [];
	let profilesMigrated = 0;
	let oldestSourceVersion = CURRENT_STORAGE_SCHEMA_VERSION;

	try {
		profiles = getProfiles(storage);
		let changed = false;

		if (storage.getItem(GLOBAL_PROFILES_KEY) === null) {
			saveJson(GLOBAL_PROFILES_KEY, profiles, storage);
			changed = true;
		}

		ensureActiveProfile(profiles, storage);

		profiles.forEach((profileName) => {
			const sourceVersion = Number(
				loadJson(profileStorageKey(profileName, StorageKeyBuilder.schemaVersion()), 0, storage) || 0,
			);
			oldestSourceVersion = Math.min(oldestSourceVersion, sourceVersion);
			if (migrateProfileStorage(profileName, storage)) {
				changed = true;
				profilesMigrated += 1;
			}
		});

		lastMigrationTelemetry = {
			profilesScanned: profiles.length,
			profilesMigrated,
			oldestSourceVersion,
			targetVersion: CURRENT_STORAGE_SCHEMA_VERSION,
			durationMs: Math.max(0, Date.now() - startedAt),
			rolledBack: false,
		};
		return changed;
	} catch (error) {
		try {
			restoreStorage(storage, snapshot);
		} catch (rollbackError) {
			throw new AggregateError([error, rollbackError], 'Storage migration failed and rollback could not be completed.');
		}

		lastMigrationTelemetry = {
			profilesScanned: profiles.length,
			profilesMigrated,
			oldestSourceVersion,
			targetVersion: CURRENT_STORAGE_SCHEMA_VERSION,
			durationMs: Math.max(0, Date.now() - startedAt),
			rolledBack: true,
		};
		throw error;
	}
}
