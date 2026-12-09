import type { TrackerTask } from '@entities/task/types';
import { cleanupReadyCooldowns } from '@features/cooldowns/cooldown-service';
import { maybeNotifyTaskAlert } from '@features/notifications/notification-bridge';
import { checkAutoReset } from '@features/sections/auto-reset';
import { cleanupReadyTimers, getTimers } from '@features/timers';
import {
	fetchServerProfile,
	getClientServerSyncStatus,
	mergeProfileEntries,
	syncServerProfile,
} from '@features/tracker/services/server-sync';
import { recordActivityEvent } from '@shared/observability/activity-events';
import { STORAGE_EVENT_NAME } from '@shared/storage/namespace';
import {
	getActiveProfile,
	getProfilePrefix,
	hasCurrentProfileEntries,
	listCurrentProfileEntries,
	load,
	replaceCurrentProfileEntries,
	save,
} from '@shared/storage/storage-service';

import { TRACKER_SECTIONS } from '@entities/task/section-definitions';
import { CollapsedStore } from './collapsed.svelte';
import { ColumnVisibilityStore } from './columns.svelte';
import { CompletionsStore } from './completions.svelte';
import { HiddenStore } from './hidden.svelte';
import { PinsStore } from './pins.svelte';

function flattenAlertTasks(tasks: TrackerTask[] = []): TrackerTask[] {
	return tasks.flatMap((task) => [
		task,
		...(Array.isArray(task.children) ? flattenAlertTasks(task.children) : []),
		...(Array.isArray(task.childRows) ? flattenAlertTasks(task.childRows) : []),
	]);
}

type ServerSyncState = {
	state: 'disabled' | 'idle' | 'syncing' | 'synced' | 'conflict' | 'error';
	lastAttemptAt: number | null;
	lastSuccessAt: number | null;
	lastServerTimestamp: number | null;
};

class TrackerFacade {
	readonly completions = new CompletionsStore();
	readonly hidden = new HiddenStore();
	readonly pins = new PinsStore();
	readonly collapsed = new CollapsedStore();
	readonly columns = new ColumnVisibilityStore();

	private boundaryTimer: number | null = null;
	private syncDebounceTimer: number | null = null;
	private undoTimer: number | null = null;
	private readonly loadedSections = new Set<string>();
	private syncNotice = $state(getClientServerSyncStatus().message);
	private syncState = $state<ServerSyncState>({
		state: 'idle',
		lastAttemptAt: null,
		lastSuccessAt: null,
		lastServerTimestamp: null,
	});
	private lastSyncedData = $state<Record<string, unknown>>({});
	private hydration = $state<'idle' | 'loading' | 'ready' | 'error'>('idle');
	private undoState = $state<{ sectionKey: string; taskId: string; wasPinned: boolean } | null>(null);
	private announcementState = $state('');

	constructor() {
		if (typeof window !== 'undefined') {
			window.addEventListener(STORAGE_EVENT_NAME, this.handleStorageEvent);
			window.addEventListener('storage', this.handleStorageEvent);
			this.hydration = 'loading';
			void this.initialize();
			this.startBoundaryMonitor();
		}
	}

	async initialize() {
		try {
			await this.refreshActiveProfile();
			this.hydration = 'ready';
		} catch {
			this.hydration = 'error';
		}
	}

	private handleStorageEvent = (event: Event) => {
		if (event.type === 'storage') {
			const storageEvent = event as StorageEvent;
			const profilePrefix = getProfilePrefix();
			if (storageEvent.storageArea && storageEvent.storageArea !== getClientStorage()) return;
			if (storageEvent.key && !storageEvent.key.startsWith(profilePrefix)) return;
		}

		this.reloadAll();
	};

	async refreshActiveProfile() {
		this.pins.load();
		this.collapsed.load();
		for (const key of this.loadedSections) {
			this.loadSection(key);
		}
		this.completions.load('custom');

		const syncStatus = getClientServerSyncStatus();
		this.syncNotice = syncStatus.message;
		this.syncState.state = syncStatus.enabled ? 'idle' : 'disabled';

		if (!syncStatus.enabled) return;
		if (hasCurrentProfileEntries()) {
			this.lastSyncedData = { ...listCurrentProfileEntries() };
			return;
		}

		const profileName = getActiveProfile();
		try {
			this.syncState.lastAttemptAt = Date.now();
			this.syncState.state = 'syncing';
			const response = await fetchServerProfile(profileName);
			if (response.success && response.data) {
				replaceCurrentProfileEntries(response.data);
				this.lastSyncedData = { ...response.data };
				this.syncState.state = 'synced';
				this.syncState.lastSuccessAt = Date.now();
				this.syncState.lastServerTimestamp = response.serverTimestamp ?? null;
				this.reloadAll();
				return;
			}

			if (response.message) {
				this.syncNotice = response.message;
			}
			this.syncState.state = 'idle';
		} catch {
			this.syncNotice = 'Server backup could not be reached. Local storage remains active.';
			this.syncState.state = 'error';
		}
	}

	get completed() {
		return this.completions.map;
	}

	get hiddenRows() {
		return this.hidden.map;
	}

	get overviewPins() {
		return this.pins.map;
	}

	get serverSyncNotice() {
		return this.syncNotice;
	}

	get serverSyncStatus() {
		return this.syncState;
	}

	get hydrationStatus() {
		return this.hydration;
	}

	get pendingUndo() {
		return this.undoState;
	}

	get announcement() {
		return this.announcementState;
	}

	private announce(message: string) {
		this.announcementState = '';
		if (typeof window === 'undefined') return;
		window.setTimeout(() => {
			this.announcementState = message;
		}, 0);
	}

	isCollapsedBlock(blockId: string) {
		return this.collapsed.isCollapsed(blockId);
	}

	setCollapsedBlock(blockId: string, collapsed: boolean) {
		this.collapsed.set(blockId, collapsed);
		this.syncToServer();
	}

	loadSection(sectionKey: string) {
		this.loadedSections.add(sectionKey);
		this.completions.load(sectionKey);
		this.hidden.load(sectionKey);
		this.columns.load(sectionKey);
	}

	getVisibleColumns(sectionKey: string, availableColumns: string[]) {
		return this.columns.getVisibleColumns(sectionKey, availableColumns);
	}

	getOrderedColumns(sectionKey: string, availableColumns: string[]) {
		return this.columns.getOrderedColumns(sectionKey, availableColumns);
	}

	toggleColumn(sectionKey: string, column: string, availableColumns: string[]) {
		this.columns.toggle(sectionKey, column, availableColumns);
		this.syncToServer();
	}

	moveColumn(sectionKey: string, column: string, direction: -1 | 1, availableColumns: string[]) {
		this.columns.move(sectionKey, column, direction, availableColumns);
		this.syncToServer();
	}

	moveColumnTo(sectionKey: string, column: string, targetColumn: string, availableColumns: string[]) {
		this.columns.moveTo(sectionKey, column, targetColumn, availableColumns);
		this.syncToServer();
	}

	getColumnWidth(sectionKey: string, column: string) {
		return this.columns.getColumnWidth(sectionKey, column);
	}

	getColumnStyle(sectionKey: string, column: string) {
		return this.columns.getColumnStyle(sectionKey, column);
	}

	setColumnWidth(sectionKey: string, column: string, width: number) {
		this.columns.setWidth(sectionKey, column, width);
		this.syncToServer();
	}

	getColumnPresets(sectionKey: string) {
		return this.columns.getPresets(sectionKey);
	}

	saveColumnPreset(sectionKey: string, name: string, availableColumns: string[]) {
		const saved = this.columns.savePreset(sectionKey, name, availableColumns);
		if (saved) this.syncToServer();
		return saved;
	}

	applyColumnPreset(sectionKey: string, name: string, availableColumns: string[]) {
		const applied = this.columns.applyPreset(sectionKey, name, availableColumns);
		if (applied) this.syncToServer();
		return applied;
	}

	deleteColumnPreset(sectionKey: string, name: string) {
		this.columns.deletePreset(sectionKey, name);
		this.syncToServer();
	}

	resetColumns(sectionKey: string) {
		this.columns.reset(sectionKey);
		this.syncToServer();
	}

	toggleComplete(sectionKey: string, taskId: string, taskName = '') {
		const nextCompleted = !this.completions.map[sectionKey]?.[taskId];
		this.completions.toggle(sectionKey, taskId);
		recordActivityEvent({ kind: nextCompleted ? 'complete' : 'incomplete', sectionId: sectionKey, taskId });
		this.announce(`${taskName || 'Task'} marked ${nextCompleted ? 'complete' : 'incomplete'}.`);
		this.syncToServer();
	}

	hide(sectionKey: string, taskId: string, _taskName = '') {
		const wasPinned = Boolean(this.pins.map[`${sectionKey}::${taskId}`]);
		this.hidden.hide(sectionKey, taskId);
		recordActivityEvent({ kind: 'hide', sectionId: sectionKey, taskId });
		if (wasPinned) {
			this.pins.toggle(sectionKey, taskId);
		}
		this.undoState = { sectionKey, taskId, wasPinned };
		this.announce(`${_taskName || 'Task'} hidden. Use Undo to restore it.`);
		if (typeof window !== 'undefined') {
			if (this.undoTimer !== null) window.clearTimeout(this.undoTimer);
			this.undoTimer = window.setTimeout(() => {
				this.undoState = null;
				this.undoTimer = null;
			}, 6000);
		}
		this.syncToServer();
	}

	undoHide() {
		const pending = this.undoState;
		if (!pending) return;
		this.hidden.restore(pending.sectionKey, pending.taskId);
		recordActivityEvent({ kind: 'restore', sectionId: pending.sectionKey, taskId: pending.taskId });
		if (pending.wasPinned && !this.pins.map[`${pending.sectionKey}::${pending.taskId}`]) {
			this.pins.toggle(pending.sectionKey, pending.taskId);
		}
		this.undoState = null;
		this.announce('Task restored.');
		if (typeof window !== 'undefined' && this.undoTimer !== null) {
			window.clearTimeout(this.undoTimer);
			this.undoTimer = null;
		}
		this.syncToServer();
	}

	restore(sectionKey: string, taskId: string) {
		this.hidden.restore(sectionKey, taskId);
		recordActivityEvent({ kind: 'restore', sectionId: sectionKey, taskId });
		this.announce('Task restored.');
		this.syncToServer();
	}

	restoreGroup(sectionKey: string, taskIds: string[]) {
		this.hidden.restoreGroup(sectionKey, taskIds);
		this.syncToServer();
	}

	restoreAll(sectionKey: string) {
		this.hidden.restoreAll(sectionKey);
		this.syncToServer();
	}

	clearCompletions(sectionKey: string) {
		this.completions.clear(sectionKey);
		recordActivityEvent({ kind: 'reset', sectionId: sectionKey, source: 'user' });
		this.syncToServer();
	}

	clearGroupCompletions(sectionKey: string, taskIds: string[]) {
		this.completions.clearGroup(sectionKey, taskIds);
		recordActivityEvent({ kind: 'reset', sectionId: sectionKey, source: 'user' });
		this.syncToServer();
	}

	togglePin(sectionKey: string, taskId: string, taskName = '') {
		const nextPinned = !this.pins.map[`${sectionKey}::${taskId}`];
		this.pins.toggle(sectionKey, taskId);
		recordActivityEvent({ kind: nextPinned ? 'pin' : 'unpin', sectionId: sectionKey, taskId });
		this.announce(`${taskName || 'Task'} ${nextPinned ? 'pinned to Overview' : 'removed from Overview'}.`);
		this.syncToServer();
	}

	reloadAll() {
		for (const key of this.loadedSections) {
			this.loadSection(key);
		}
		this.completions.load('custom');
		this.pins.load();
		this.collapsed.load();
		for (const key of this.loadedSections) this.columns.load(key);
	}

	async syncToServer() {
		if (typeof window === 'undefined') return;
		if (!this.serverSyncEnabled()) return;

		if (this.syncDebounceTimer) {
			window.clearTimeout(this.syncDebounceTimer);
		}

		this.syncDebounceTimer = window.setTimeout(async () => {
			const profileName = getActiveProfile();
			const data = listCurrentProfileEntries();
			this.syncState.lastAttemptAt = Date.now();
			this.syncState.state = 'syncing';
			try {
				const timestamp = Date.now();
				const response = await syncServerProfile({ profileName, data, timestamp });
				if (response.success) {
					this.syncNotice = getClientServerSyncStatus().message;
					this.lastSyncedData = { ...data };
					this.syncState.state = 'synced';
					this.syncState.lastSuccessAt = Date.now();
					this.syncState.lastServerTimestamp = response.serverTimestamp ?? timestamp;
					return;
				}

				if (response.conflict) {
					this.syncState.state = 'conflict';
					this.syncState.lastServerTimestamp = response.serverTimestamp ?? null;
					const latest = await fetchServerProfile(profileName);
					if (latest.success && latest.data) {
						const merge = mergeProfileEntries(this.lastSyncedData, data, latest.data);
						replaceCurrentProfileEntries(merge.data);
						this.lastSyncedData = { ...merge.data };
						this.reloadAll();
						const retry = await syncServerProfile({ profileName, data: merge.data, timestamp: Date.now() });
						if (retry.success) {
							this.syncState.state = 'synced';
							this.syncState.lastSuccessAt = Date.now();
							this.syncState.lastServerTimestamp = retry.serverTimestamp ?? null;
						}
						this.syncNotice = merge.conflicts.length
							? 'Profile merged with a newer server copy; conflicting values kept from the server.'
							: 'Profile merged with a newer server copy.';
						return;
					}
					this.syncNotice = response.message || 'A newer server profile was restored; local changes were not uploaded.';
					return;
				}

				if (response.message) {
					this.syncNotice = response.message;
				}
				this.syncState.state = 'error';
			} catch {
				this.syncNotice = 'Server backup could not be reached. Local storage remains active.';
				this.syncState.state = 'error';
			}
		}, 2000);
	}

	private startBoundaryMonitor() {
		if (typeof window === 'undefined' || this.boundaryTimer !== null) return;
		const check = () => {
			const loadValue = <T>(key: string, fallback?: T) => load(key, fallback as T) as T;
			for (const section of TRACKER_SECTIONS) {
				if (!section.supportsTaskNotifications) continue;
				for (const task of flattenAlertTasks(section.items || [])) {
					maybeNotifyTaskAlert(task, section.id, { load: loadValue, save });
				}
			}

			const boundaryChanged = checkAutoReset({ load: loadValue, save });
			const readyTimerNames = Object.values(getTimers({ load: loadValue }))
				.filter((entry) => !entry.pausedAt && Number.isFinite(entry.readyAt) && entry.readyAt <= Date.now())
				.map((entry) => entry.name)
				.filter(Boolean);
			const cooldownsChanged = cleanupReadyCooldowns({ load: loadValue, save });
			const timersChanged = cleanupReadyTimers({ load: loadValue, save });

			if (boundaryChanged || cooldownsChanged || timersChanged) {
				if (readyTimerNames.length > 0) {
					const label =
						readyTimerNames.length === 1 ? `${readyTimerNames[0]} ready.` : `${readyTimerNames.length} timers ready.`;
					this.announce(label);
				}
				this.reloadAll();
			}
		};
		check();
		this.boundaryTimer = window.setInterval(check, 10000);
	}

	private serverSyncEnabled() {
		return getClientServerSyncStatus().enabled;
	}
}

function getClientStorage() {
	return typeof window === 'undefined' ? null : window.localStorage;
}

export const tracker = new TrackerFacade();
