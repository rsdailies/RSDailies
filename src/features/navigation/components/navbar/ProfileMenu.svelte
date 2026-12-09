<script lang="ts">
import { getSettings } from '@features/settings';
import { settingsStore } from '@features/settings';
import { tracker } from '@features/tracker/stores/tracker.svelte';
import { STORAGE_EVENT_NAME } from '@shared/storage/namespace';
import {
	deleteProfile,
	getActiveProfile,
	getAllProfilesGlobal,
	setActiveProfile,
} from '@shared/storage/storage-service';
import { AppButton, AppPanel } from '@shared/ui';
import { onMount } from 'svelte';

let { isOpen, onToggle } = $props();

let profiles = $state(getAllProfilesGlobal());
let activeProfile = $state(getActiveProfile());
let newProfileName = $state('');

function closeAndRestoreFocus() {
	onToggle?.();
	if (typeof window !== 'undefined') {
		window.requestAnimationFrame(() => document.getElementById('profile-button')?.focus());
	}
}

onMount(() => {
	const handleStorageChange = () => refresh();
	window.addEventListener(STORAGE_EVENT_NAME, handleStorageChange);
	window.addEventListener('storage', handleStorageChange);
	return () => {
		window.removeEventListener(STORAGE_EVENT_NAME, handleStorageChange);
		window.removeEventListener('storage', handleStorageChange);
	};
});

function refresh() {
	profiles = getAllProfilesGlobal();
	activeProfile = getActiveProfile();
}

function handleSelect(name: string) {
	setActiveProfile(name);
	refresh();
	const settings = getSettings();
	settingsStore.reload();
	if (typeof document !== 'undefined') {
		document.documentElement.dataset.density = settings.densityMode;
	}
	void tracker.refreshActiveProfile();
	closeAndRestoreFocus();
}

function handleAdd(event: SubmitEvent) {
	event.preventDefault();
	const name = newProfileName.trim();
	if (!name) return;
	setActiveProfile(name);
	newProfileName = '';
	refresh();
	settingsStore.reload();
	void tracker.refreshActiveProfile();
	closeAndRestoreFocus();
}

function handleRemove(event: MouseEvent, name: string) {
	event.stopPropagation();
	deleteProfile(name);
	refresh();
	settingsStore.reload();
	void tracker.refreshActiveProfile();
}
</script>

<li class="ds-nav-entry ds-menu-shell">
	<button
		type="button"
		class="ds-nav-link ds-nav-expand ds-nav-button"
		id="profile-button"
		title="Profiles"
		aria-expanded={isOpen}
		aria-controls="profile-control"
		onclick={onToggle}
	>
		<span id="profile-name">{activeProfile}</span>&#128100;<span class="ds-expand-label">&nbsp;Profiles</span>
	</button>

	{#if isOpen}
		<AppPanel id="profile-control" variant="popover" className="ds-nav-popover" role="dialog" labelledBy="profile-panel-title">
			<strong id="profile-panel-title">Profiles</strong>
			<ul id="profile-list">
				{#each profiles as profile}
					<li class="profile-row">
						<button type="button" class="profile-link" class:active={profile === activeProfile} onclick={() => handleSelect(profile)}>
							{profile}
						</button>
						{#if profile !== 'default'}
							<AppButton
								variant="ghost-danger"
								size="sm"
								className="profile-delete"
								ariaLabel={`Delete ${profile} profile`}
								title={`Delete ${profile} profile`}
								onclick={(e) => handleRemove(e, profile)}
							>
								&times;
							</AppButton>
						{/if}
					</li>
				{/each}
			</ul>
			<form id="profile-form" onsubmit={handleAdd}>
				<div class="profile-form-row">
					<label class="visually-hidden" for="new-profile-name">New profile name</label>
					<input id="new-profile-name" type="text" class="ds-field" placeholder="New Profile" bind:value={newProfileName} required />
					<AppButton type="submit" variant="primary" ariaLabel="Create profile">+</AppButton>
				</div>
			</form>
		</AppPanel>
	{/if}
</li>
