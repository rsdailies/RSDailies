<script lang="ts">
import { AppDisclosure } from '@shared/ui';
import ModalFrame from '@shared/ui/modal/ModalFrame.svelte';
import { buildCustomTask, isValidOptionalUrl } from '../builders';
import { upsertCustomTask } from '../custom-task-state';

let {
	isOpen,
	onClose,
	game = 'rs3',
	onSaved,
} = $props<{
	isOpen: boolean;
	onClose: () => void;
	game?: 'rs3' | 'osrs';
	onSaved?: () => void;
}>();

let name = $state('');
let note = $state('');
let wiki = $state('');
let reset = $state<'daily' | 'weekly' | 'monthly' | 'timer'>('daily');
let alertDays = $state('0');
let timerMinutes = $state('60');
let error = $state('');

function clearForm() {
	name = '';
	note = '';
	wiki = '';
	reset = 'daily';
	alertDays = '0';
	timerMinutes = '60';
	error = '';
}

function handleSubmit(event: SubmitEvent) {
	event.preventDefault();
	if (!name.trim()) {
		error = 'A task name is required.';
		return;
	}
	if (!isValidOptionalUrl(wiki)) {
		error = 'The optional link must start with http:// or https://.';
		return;
	}
	const task = buildCustomTask({
		rawName: name.trim(),
		rawNote: note.trim(),
		rawWiki: wiki.trim(),
		rawReset: reset,
		rawAlertDaysBeforeReset: alertDays,
		rawTimerMinutes: timerMinutes,
	});
	upsertCustomTask({ ...task, game });
	clearForm();
	onSaved?.();
	onClose();
}
</script>

<ModalFrame title="Add custom task" titleId="custom-task-title" {isOpen} {onClose}>
	<form class="custom-task-form" onsubmit={handleSubmit}>
		<label for="custom-task-name">Task name</label>
		<input id="custom-task-name" type="text" maxlength="120" bind:value={name} required />
		<label for="custom-task-note">Notes</label>
		<textarea id="custom-task-note" rows="3" maxlength="500" bind:value={note}></textarea>
		<label for="custom-task-wiki">Reference URL</label>
		<input id="custom-task-wiki" type="url" placeholder="https://..." bind:value={wiki} />
		<label for="custom-task-reset">Cadence</label>
		<select id="custom-task-reset" bind:value={reset}>
			<option value="daily">Daily</option>
			<option value="weekly">Weekly</option>
			<option value="monthly">Monthly</option>
			<option value="timer">Repeating timer</option>
		</select>
		{#if reset === 'timer'}
			<label for="custom-task-timer">Timer minutes</label>
			<input id="custom-task-timer" type="number" min="1" max="10080" bind:value={timerMinutes} />
		{:else}
			<label for="custom-task-alert">Alert days before reset</label>
			<input id="custom-task-alert" type="number" min="0" max="30" bind:value={alertDays} />
		{/if}
		<AppDisclosure title="Cadence details" className="custom-task-help">
			<p>Calendar tasks follow the selected reset boundary. Repeating timers start again after the configured number of minutes.</p>
		</AppDisclosure>
		{#if error}<p class="form-error" role="alert">{error}</p>{/if}
		<div class="ds-modal-footer">
			<button type="button" class="ds-button ds-button-secondary" onclick={onClose}>Cancel</button>
			<button type="submit" class="ds-button ds-button-primary">Add task</button>
		</div>
	</form>
</ModalFrame>
