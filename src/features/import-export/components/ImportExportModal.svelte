<script lang="ts">
import { settingsStore } from '@features/settings';
import { tracker } from '@features/tracker/stores/tracker.svelte';
import { buildExportToken, importProfileToken, inspectImportToken } from '@shared/storage/storage-service';
import ModalFrame from '@shared/ui/modal/ModalFrame.svelte';

let { isOpen, onClose } = $props();

let token = $state('');
let importValue = $state('');
let message = $state('');
let preview = $state<{ profile: string; tasks: number } | null>(null);
const syncTimestamp = $derived(
	tracker.serverSyncStatus.lastSuccessAt
		? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(
				new Date(tracker.serverSyncStatus.lastSuccessAt),
			)
		: 'Not synced this session',
);

function handleExport() {
	token = buildExportToken();
	message = 'Token generated.';
}

function handleImportInput() {
	if (!importValue.trim()) {
		preview = null;
		message = '';
		return;
	}

	const inspection = inspectImportToken(importValue);
	if (inspection.valid) {
		preview = { profile: inspection.data.profile, tasks: inspection.entries.length };
		message = '';
	} else {
		preview = null;
		message = inspection.message;
	}
}

function handleImport() {
	if (importProfileToken(importValue)) {
		message = 'Import complete. The active profile and tracker are updated.';
		preview = null;
		importValue = '';
	} else {
		const inspection = inspectImportToken(importValue);
		message = inspection.valid ? 'Import failed unexpectedly.' : inspection.message;
	}
}
</script>

<ModalFrame id="token-modal" titleId="token-modal-title" title="Import / Export" {isOpen} {onClose}>
	<p class="ds-muted-copy ds-modal-copy">Transfer your tracker state between devices.</p>
	<div class="ds-callout ds-callout-muted">{tracker.serverSyncNotice}</div>
	<div class="ds-help-text" aria-live="polite">
		Sync status: {tracker.serverSyncStatus.state}. Last successful sync: {syncTimestamp}.
	</div>
	{#if settingsStore.value.webhookUrl}
		<div class="ds-callout ds-callout-warning" role="note">
			<strong>Export warning:</strong> this profile contains a webhook URL. Treat the export token as sensitive and remove it from shared logs or chats.
		</div>
	{/if}
	
	<div class="ds-modal-field-block">
		<label class="ds-field-label" for="export-token">Export token</label>
		<textarea id="export-token" class="ds-field" rows="3" readonly bind:value={token}></textarea>
		<button type="button" class="ds-button ds-button-ghost-primary ds-mt-1" onclick={handleExport}>Generate Export</button>
	</div>

	<div class="ds-modal-field-block">
		<label class="ds-field-label" for="import-token">Import token</label>
		<textarea id="import-token" class="ds-field" rows="3" bind:value={importValue} oninput={handleImportInput}></textarea>
	</div>

	{#if preview}
		<div class="ds-callout ds-callout-info">
			<strong>Preview:</strong> {preview.profile} ({preview.tasks} tasks)
			<button type="button" class="ds-button ds-button-primary ds-mt-1" onclick={handleImport}>Confirm Import</button>
		</div>
	{/if}

	{#if message}<div class="ds-callout ds-callout-muted">{message}</div>{/if}

	<div class="ds-modal-footer ds-mt-2">
		<button type="button" class="ds-button ds-button-secondary" onclick={onClose}>Close</button>
	</div>
</ModalFrame>

<style>
	.ds-callout-warning {
		border-color: rgba(240, 173, 78, 0.7);
		background: rgba(240, 173, 78, 0.12);
		color: #ffe2ae;
	}
</style>
