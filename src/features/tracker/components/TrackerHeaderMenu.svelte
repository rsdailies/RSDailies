<script lang="ts">
import { usePenguinStore } from '@features/penguins/stores/penguin.svelte';
import { AppButton, AppMenu } from '@shared/ui';

type MenuTaskEntry = {
	id: string;
	name: string;
	sectionKey?: string;
};

let {
	open = $bindable(false),
	completedTasks = [],
	hiddenTasks = [],
	onToggleComplete,
	onRestore,
	onResetAll,
	onRestoreAll,
	buttonClass = '',
	menuId = 'tracker-header-menu',
} = $props<{
	open?: boolean;
	completedTasks?: MenuTaskEntry[];
	hiddenTasks?: MenuTaskEntry[];
	onToggleComplete: (task: MenuTaskEntry) => void;
	onRestore: (task: MenuTaskEntry) => void;
	onResetAll: () => void;
	onRestoreAll: () => void;
	buttonClass?: string;
	menuId?: string;
}>();

const penguins = usePenguinStore();

let triggerButton = $state<HTMLButtonElement | null>(null);
let confirmingReset = $state(false);

function closeDropdown() {
	open = false;
	confirmingReset = false;
}

function toggleDropdown(event: MouseEvent) {
	event.stopPropagation();
	open = !open;
}

function handleWindowClick(event: MouseEvent) {
	if (!open) return;
	const target = event.target;
	if (
		triggerButton instanceof Node &&
		target instanceof Node &&
		(triggerButton.contains(target) ||
			!!(target as HTMLElement | null)?.closest?.('[data-app-menu-root="tracker-header"]'))
	) {
		return;
	}
	closeDropdown();
}

function handleEscape(event: KeyboardEvent) {
	if (event.key === 'Escape' && open) closeDropdown();
}

function handleToggleComplete(task: MenuTaskEntry) {
	onToggleComplete(task);
	closeDropdown();
}

function handleRestore(task: MenuTaskEntry) {
	onRestore(task);
	closeDropdown();
}

function requestResetAll(event: MouseEvent) {
	event.stopPropagation();
	confirmingReset = true;
}

function confirmResetAll() {
	onResetAll();
	closeDropdown();
}

function cancelResetAll() {
	confirmingReset = false;
}

function handleRestoreAll() {
	onRestoreAll();
	closeDropdown();
}
</script>

<svelte:window onclick={handleWindowClick} onkeydown={handleEscape} />

<div class:menu-open={open} class="ds-menu-shell tracker-header-menu-shell" role="none">
	<AppButton
		bind:element={triggerButton}
		variant="secondary"
		className={buttonClass}
		onclick={toggleDropdown}
		title="Open task actions"
		aria-expanded={open}
		ariaHaspopup="dialog"
		ariaControls={menuId}
		ariaLabel="Open task actions"
	>
		<span aria-hidden="true">&#8943;</span>
	</AppButton>
	<AppMenu
		{open}
		align="end"
		portal={true}
		anchor={triggerButton}
		onDismiss={closeDropdown}
		role="dialog"
		id={menuId}
		labelledBy="tracker-header-menu-title"
		panelClass="tracker-header-menu"
	>
		<div data-app-menu-root="tracker-header">
			<div id="tracker-header-menu-title" class="ds-menu-header" role="presentation">Task actions</div>
			<div class="ds-menu-header">Completed</div>
			<div class="ds-menu-divider"></div>
			<div class="ds-menu-header">Tasks</div>
			{#each completedTasks as task}
				<button type="button" class="ds-menu-item" aria-label={`Mark ${penguins.getLiveName(task.id, task.name)} incomplete`} onclick={() => handleToggleComplete(task)}>
					{penguins.getLiveName(task.id, task.name)}
				</button>
			{/each}
			{#if completedTasks.length === 0}
				<div class="ds-menu-item tracker-header-menu-item-muted">None</div>
			{/if}
			<div class="ds-menu-divider"></div>
			{#if confirmingReset}
				<div class="ds-menu-confirm" role="group" aria-label="Confirm completed task reset">
					<strong>Clear all completed tasks?</strong>
					<div class="ds-menu-confirm-actions">
						<button type="button" class="ds-menu-item tracker-header-menu-item-emphasis" onclick={confirmResetAll}>Confirm reset</button>
						<button type="button" class="ds-menu-item" onclick={cancelResetAll}>Cancel</button>
					</div>
				</div>
			{:else}
				<button type="button" class="ds-menu-item tracker-header-menu-item-emphasis" onclick={requestResetAll}>
					Clear all completed
				</button>
			{/if}

			<div class="ds-menu-header tracker-header-menu-section-gap">Hidden</div>
			<div class="ds-menu-divider"></div>
			<div class="ds-menu-header">Tasks</div>
			{#each hiddenTasks as task}
				<button type="button" class="ds-menu-item" aria-label={`Restore ${penguins.getLiveName(task.id, task.name)}`} onclick={() => handleRestore(task)}>
					{penguins.getLiveName(task.id, task.name)}
				</button>
			{/each}
			{#if hiddenTasks.length === 0}
				<div class="ds-menu-item tracker-header-menu-item-muted">None</div>
			{/if}
			<div class="ds-menu-divider"></div>
			<button type="button" class="ds-menu-item tracker-header-menu-item-emphasis" onclick={handleRestoreAll}>
				Restore all hidden
			</button>
		</div>
	</AppMenu>
</div>
