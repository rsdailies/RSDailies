<script lang="ts">
import { type Settings, settingsStore } from '@features/settings';
import { nextDailyBoundary, nextMonthlyBoundary, nextWeeklyBoundary } from '@shared/time/boundaries';
import { AppButton, AppPanel } from '@shared/ui';

let { isOpen, onToggle } = $props();

let settings = $state<Settings>({ ...settingsStore.value });
let message = $state('');
let saving = $state(false);

function formatBoundary(date: Date, timezone: Settings['resetTimezone']) {
	const options: Intl.DateTimeFormatOptions = {
		dateStyle: 'medium',
		timeStyle: 'short',
		...(timezone === 'UTC' ? { timeZone: 'UTC' } : {}),
	};
	return new Intl.DateTimeFormat(undefined, options).format(date);
}

const boundaryPreview = $derived.by(() => {
	const now = new Date();
	return {
		daily: formatBoundary(nextDailyBoundary(now, settings.resetTimezone), settings.resetTimezone),
		weekly: formatBoundary(nextWeeklyBoundary(now, settings.resetTimezone), settings.resetTimezone),
		monthly: formatBoundary(nextMonthlyBoundary(now, settings.resetTimezone), settings.resetTimezone),
	};
});

async function handleSave() {
	if (saving) return;
	saving = true;
	message = 'Saving…';
	try {
		if (settings.browserNotif && typeof window !== 'undefined' && 'Notification' in window) {
			const permission = await Notification.requestPermission();
			if (permission !== 'granted') {
				settings.browserNotif = false;
				message = permission === 'denied' ? 'Notifications blocked by browser' : 'Notifications not enabled';
			}
		}
		settings = { ...settingsStore.save(settings) };
		if (typeof document !== 'undefined') {
			document.documentElement.dataset.density = settings.densityMode;
		}
		if (message === 'Saving…') message = 'Saved';
		setTimeout(() => (message = ''), 2000);
	} finally {
		saving = false;
	}
}

function handleToggle(event: MouseEvent) {
	event.stopPropagation();
	if (!isOpen) settings = { ...settingsStore.value };
	onToggle(event);
}
</script>

<li class="ds-nav-entry ds-menu-shell">
	<button
		type="button"
		class="ds-nav-link ds-nav-expand ds-nav-button"
		id="settings-button"
		title="Settings"
		aria-expanded={isOpen}
		aria-controls="settings-control"
		aria-haspopup="dialog"
		onclick={handleToggle}
	>
		&#9881;<span class="ds-expand-label">&nbsp;Settings</span>
	</button>

	{#if isOpen}
		<AppPanel id="settings-control" variant="popover" className="ds-nav-popover" role="dialog" labelledBy="settings-panel-title">
			<strong id="settings-panel-title">Settings</strong>
			<div class="ds-checkbox">
				<input type="checkbox" id="split-dailies" bind:checked={settings.splitDailyTables} />
				<label for="split-dailies">Split Dailies</label>
			</div>

			<div class="ds-checkbox">
				<input type="checkbox" id="split-weeklies" bind:checked={settings.splitWeeklyTables} />
				<label for="split-weeklies">Split Weeklies</label>
			</div>

			<div class="ds-checkbox">
				<input type="checkbox" id="show-completed" bind:checked={settings.showCompletedTasks} />
				<label for="show-completed">Show completed tasks</label>
			</div>

			<div class="ds-checkbox">
				<input type="checkbox" id="show-overview" bind:checked={settings.overviewVisible} />
				<label for="show-overview">Show pinned overview</label>
			</div>

			<div class="ds-checkbox">
				<input type="checkbox" id="browser-notifications" bind:checked={settings.browserNotif} />
				<label for="browser-notifications">Enable browser notifications</label>
			</div>
			{#if settings.browserNotif && typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'denied'}
				<small class="settings-help">Notifications are blocked in browser permissions.</small>
			{/if}

			<div class="ds-checkbox">
				<label for="setting-density-mode">Density</label>
				<select id="setting-density-mode" bind:value={settings.densityMode}>
					<option value="compact">Compact</option>
					<option value="comfortable">Comfortable</option>
				</select>
			</div>

			<div class="ds-checkbox">
				<label for="setting-reset-timezone">Reset timezone</label>
				<select id="setting-reset-timezone" bind:value={settings.resetTimezone}>
					<option value="UTC">RuneScape reset (UTC)</option>
					<option value="local">My local timezone</option>
				</select>
			</div>
			<div class="settings-boundary-preview" aria-label="Upcoming reset boundaries">
				<strong>Upcoming boundaries</strong>
				<span>Daily: {boundaryPreview.daily}</span>
				<span>Weekly: {boundaryPreview.weekly}</span>
				<span>Monthly: {boundaryPreview.monthly}</span>
			</div>

			<div class="ds-checkbox">
				<input
					type="checkbox"
					id="speedy-growth"
					checked={settings.herbTicks === 3}
					onchange={(e) => (settings.herbTicks = e.currentTarget.checked ? 3 : 4)}
				/>
				<label for="speedy-growth">Speedy Growth</label>
			</div>

			<div class="settings-actions">
				<AppButton id="save-settings-button" variant="primary" size="sm" disabled={saving} onclick={handleSave}>{saving ? 'Saving…' : 'Save'}</AppButton>
				{#if message}<span role="status" aria-live="polite" aria-atomic="true">{message}</span>{/if}
			</div>
		</AppPanel>
	{/if}
</li>
