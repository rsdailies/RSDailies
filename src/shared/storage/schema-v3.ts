type ProfileStorageKey = (profileName: string, key: string) => string;
type StorageKeyBuilderLike = {
	timers: () => string;
	overviewPins: () => string;
	collapsedBlocks: () => string;
};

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

const LEGACY_TIMER_SECTION_KEY = 'rs3farming';
const TIMER_SECTION_KEY = 'timers';

export function renameValue(value: unknown, replacements: string[][]) {
	if (typeof value !== 'string') return value;
	return replacements.reduce((nextValue, [from, to]) => nextValue.split(from).join(to), value);
}

export function renameObjectKeys<T>(value: T, replacements: string[][]): T {
	if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
	return Object.entries(value as Record<string, unknown>).reduce<Record<string, unknown>>(
		(nextValue, [key, entryValue]) => {
			nextValue[String(renameValue(key, replacements))] = entryValue;
			return nextValue;
		},
		{},
	) as T;
}

export function migrateLegacySectionValue(
	storage: Storage,
	profileName: string,
	sectionValueKey: string,
	profileStorageKey: ProfileStorageKey,
	transform: (value: unknown) => unknown = (value) => value,
) {
	const legacyKey = profileStorageKey(profileName, `${sectionValueKey}:${LEGACY_TIMER_SECTION_KEY}`);
	const nextKey = profileStorageKey(profileName, `${sectionValueKey}:${TIMER_SECTION_KEY}`);
	const legacyValue = loadJson(legacyKey, null, storage);
	const hasLegacyValue = storage.getItem(legacyKey) !== null;

	if (!hasLegacyValue || storage.getItem(nextKey) !== null) return false;

	saveJson(nextKey, transform(legacyValue), storage);
	storage.removeItem(legacyKey);
	return true;
}

export function migrateLegacyPageMode(
	storage: Storage,
	profileName: string,
	key: string,
	profileStorageKey: ProfileStorageKey,
) {
	const storageKey = profileStorageKey(profileName, key);
	const storedValue = loadJson(storageKey, null, storage);
	const nextValue = renameValue(storedValue, [[LEGACY_TIMER_SECTION_KEY, TIMER_SECTION_KEY]]);

	if (nextValue === storedValue) return false;

	saveJson(storageKey, nextValue, storage);
	return true;
}

export function migrateLegacyTimerStorage(
	storage: Storage,
	profileName: string,
	profileStorageKey: ProfileStorageKey,
	StorageKeyBuilder: StorageKeyBuilderLike,
) {
	const legacyKey = profileStorageKey(profileName, 'farmingTimers');
	const nextKey = profileStorageKey(profileName, StorageKeyBuilder.timers());
	const hasLegacyValue = storage.getItem(legacyKey) !== null;

	if (!hasLegacyValue || storage.getItem(nextKey) !== null) return false;

	const legacyValue = loadJson(legacyKey, {}, storage);
	saveJson(nextKey, legacyValue, storage);
	storage.removeItem(legacyKey);
	return true;
}

export function migrateLegacyOverviewPins(
	storage: Storage,
	profileName: string,
	profileStorageKey: ProfileStorageKey,
	StorageKeyBuilder: StorageKeyBuilderLike,
) {
	const key = profileStorageKey(profileName, StorageKeyBuilder.overviewPins());
	const pins = loadJson(key, null, storage);
	const nextPins = renameObjectKeys(pins, [[`${LEGACY_TIMER_SECTION_KEY}::`, `${TIMER_SECTION_KEY}::`]]);

	if (!nextPins || JSON.stringify(nextPins) === JSON.stringify(pins)) return false;

	saveJson(key, nextPins, storage);
	return true;
}

export function migrateLegacyCollapsedBlocks(
	storage: Storage,
	profileName: string,
	profileStorageKey: ProfileStorageKey,
	StorageKeyBuilder: StorageKeyBuilderLike,
) {
	const key = profileStorageKey(profileName, StorageKeyBuilder.collapsedBlocks());
	const collapsedBlocks = loadJson(key, null, storage);
	const nextBlocks = renameObjectKeys(collapsedBlocks, [
		[`group-collapse-${LEGACY_TIMER_SECTION_KEY}`, `group-collapse-${TIMER_SECTION_KEY}`],
	]);

	if (!nextBlocks || JSON.stringify(nextBlocks) === JSON.stringify(collapsedBlocks)) return false;

	saveJson(key, nextBlocks, storage);
	return true;
}

export function migrateSectionTaskIds(
	storage: Storage,
	profileName: string,
	profileStorageKey: ProfileStorageKey,
	fromSection: string,
	toSection: string,
	taskIds: string[],
) {
	let changed = false;

	for (const valueKey of ['completed', 'hiddenRows', 'removedRows']) {
		const fromKey = profileStorageKey(profileName, `${valueKey}:${fromSection}`);
		const toKey = profileStorageKey(profileName, `${valueKey}:${toSection}`);
		const fromValue = loadJson<Record<string, unknown>>(fromKey, {}, storage);
		if (!storage.getItem(fromKey)) continue;
		const toValue = loadJson<Record<string, unknown>>(toKey, {}, storage);

		for (const taskId of taskIds) {
			if (!(taskId in fromValue)) continue;
			if (!(taskId in toValue)) toValue[taskId] = fromValue[taskId];
			delete fromValue[taskId];
			changed = true;
		}

		if (changed) {
			saveJson(fromKey, fromValue, storage);
			saveJson(toKey, toValue, storage);
		}
	}

	const pinsKey = profileStorageKey(profileName, 'overviewPins');
	const pins = loadJson<Record<string, unknown>>(pinsKey, {}, storage);
	for (const taskId of taskIds) {
		const fromPin = `${fromSection}::${taskId}`;
		const toPin = `${toSection}::${taskId}`;
		if (!(fromPin in pins)) continue;
		if (!(toPin in pins)) pins[toPin] = pins[fromPin];
		delete pins[fromPin];
		changed = true;
	}
	if (changed) saveJson(pinsKey, pins, storage);

	return changed;
}

export function migrateTaskIds(
	storage: Storage,
	profileName: string,
	profileStorageKey: ProfileStorageKey,
	sectionKey: string,
	replacements: Record<string, string>,
) {
	let changed = false;

	for (const valueKey of ['completed', 'hiddenRows', 'removedRows']) {
		const key = profileStorageKey(profileName, `${valueKey}:${sectionKey}`);
		const value = loadJson<Record<string, unknown>>(key, {}, storage);
		if (!storage.getItem(key)) continue;

		const nextValue = Object.entries(value).reduce<Record<string, unknown>>((next, [taskId, taskValue]) => {
			next[replacements[taskId] || taskId] = taskValue;
			if (replacements[taskId]) changed = true;
			return next;
		}, {});

		if (changed) saveJson(key, nextValue, storage);
	}

	const pinsKey = profileStorageKey(profileName, 'overviewPins');
	const pins = loadJson<Record<string, unknown>>(pinsKey, {}, storage);
	const nextPins = Object.entries(pins).reduce<Record<string, unknown>>((next, [pinKey, pinValue]) => {
		const [pinSection, taskId] = pinKey.split('::');
		const nextTaskId = pinSection === sectionKey ? replacements[taskId] || taskId : taskId;
		const nextKey = `${pinSection}::${nextTaskId}`;
		next[nextKey] = pinValue;
		if (nextKey !== pinKey) changed = true;
		return next;
	}, {});
	if (changed && storage.getItem(pinsKey)) saveJson(pinsKey, nextPins, storage);

	return changed;
}
