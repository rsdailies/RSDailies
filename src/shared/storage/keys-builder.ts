function buildSectionValueKey(sectionKey: string, key: string) {
	return `${key}:${sectionKey}`;
}

export const StorageKeyBuilder = Object.freeze({
	schemaVersion() {
		return 'schemaVersion';
	},

	settings() {
		return 'settings';
	},

	lastVisit() {
		return 'lastVisit';
	},

	resetHistory() {
		return 'resetHistory';
	},

	overviewPins() {
		return 'overviewPins';
	},

	customTasks() {
		return 'customTasks';
	},

	contentPacks() {
		return 'contentPacks';
	},

	activityEvents() {
		return 'activityEvents';
	},

	dashboardLayout() {
		return 'dashboardLayout';
	},

	dashboardRequirements() {
		return 'dashboardRequirements';
	},

	marketWatchlist(game: 'osrs' | 'rs3') {
		return `marketWatchlist:${game}`;
	},

	timers() {
		return 'timers';
	},

	cooldowns() {
		return 'cooldowns';
	},

	collapsedBlocks() {
		return 'collapsedBlocks';
	},

	columnVisibility(sectionKey: string) {
		return buildSectionValueKey(sectionKey, 'columnVisibility');
	},

	columnOrder(sectionKey: string) {
		return buildSectionValueKey(sectionKey, 'columnOrder');
	},

	columnWidths(sectionKey: string) {
		return buildSectionValueKey(sectionKey, 'columnWidths');
	},

	columnPresets(sectionKey: string) {
		return buildSectionValueKey(sectionKey, 'columnPresets');
	},

	sectionValue(sectionKey: string, key: string) {
		return buildSectionValueKey(sectionKey, key);
	},

	sectionCompletion(sectionKey: string) {
		return buildSectionValueKey(sectionKey, 'completed');
	},

	sectionHiddenRows(sectionKey: string) {
		return buildSectionValueKey(sectionKey, 'hiddenRows');
	},

	sectionSort(sectionKey: string) {
		return buildSectionValueKey(sectionKey, 'sort');
	},

	sectionOrder(sectionKey: string) {
		return buildSectionValueKey(sectionKey, 'order');
	},

	sectionRemovedRows(sectionKey: string) {
		return buildSectionValueKey(sectionKey, 'removedRows');
	},

	sectionHidden(sectionKey: string) {
		return buildSectionValueKey(sectionKey, 'hideSection');
	},

	sectionShowHidden(sectionKey: string) {
		return buildSectionValueKey(sectionKey, 'showHidden');
	},

	childTaskStorageId(sectionKey: string, parentId: string, childId: string) {
		return `${sectionKey}::${parentId}::${childId}`;
	},

	overviewPinStorageId(sectionKey: string, taskId: string) {
		return `${sectionKey}::${taskId}`;
	},
});

export function getSectionStorageKeys(sectionKey: string) {
	return {
		completion: StorageKeyBuilder.sectionCompletion(sectionKey),
		hiddenRows: StorageKeyBuilder.sectionHiddenRows(sectionKey),
		removedRows: StorageKeyBuilder.sectionRemovedRows(sectionKey),
		hidden: StorageKeyBuilder.sectionHidden(sectionKey),
		showHidden: StorageKeyBuilder.sectionShowHidden(sectionKey),
		columnVisibility: StorageKeyBuilder.columnVisibility(sectionKey),
		columnOrder: StorageKeyBuilder.columnOrder(sectionKey),
		columnWidths: StorageKeyBuilder.columnWidths(sectionKey),
		columnPresets: StorageKeyBuilder.columnPresets(sectionKey),
		sort: StorageKeyBuilder.sectionSort(sectionKey),
		order: StorageKeyBuilder.sectionOrder(sectionKey),
	};
}
