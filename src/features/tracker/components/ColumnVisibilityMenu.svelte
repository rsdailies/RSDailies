<script lang="ts">
import { tracker } from '@features/tracker/stores/tracker.svelte';
import { AppButton, AppMenu } from '@shared/ui';
import { getTableColumnLabel } from '@shared/ui/table-columns';

let { sectionId, columns = [] } = $props<{ sectionId: string; columns?: string[] }>();
let open = $state(false);
let trigger = $state<HTMLButtonElement | null>(null);

const visibleColumns = $derived(tracker.getVisibleColumns(sectionId, columns));
const orderedColumns = $derived(tracker.getOrderedColumns(sectionId, columns));
const presets = $derived(tracker.getColumnPresets(sectionId));
let draggedColumn = $state<string | null>(null);
let dragOverColumn = $state<string | null>(null);
let presetName = $state('');

function toggleColumn(column: string) {
	tracker.toggleColumn(sectionId, column, columns);
}

function moveColumn(column: string, direction: -1 | 1) {
	tracker.moveColumn(sectionId, column, direction, columns);
}

function setColumnWidth(column: string, event: Event) {
	const input = event.currentTarget as HTMLInputElement;
	tracker.setColumnWidth(sectionId, column, Number(input.value));
}

function handleDragStart(column: string, event: DragEvent) {
	draggedColumn = column;
	if (event.dataTransfer) {
		event.dataTransfer.effectAllowed = 'move';
		event.dataTransfer.setData('text/plain', column);
	}
}

function handleDragOver(column: string, event: DragEvent) {
	event.preventDefault();
	dragOverColumn = column;
	if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
}

function handleDrop(targetColumn: string, event: DragEvent) {
	event.preventDefault();
	const sourceColumn = draggedColumn || event.dataTransfer?.getData('text/plain') || '';
	if (sourceColumn) tracker.moveColumnTo(sectionId, sourceColumn, targetColumn, columns);
	draggedColumn = null;
	dragOverColumn = null;
}

function savePreset() {
	if (tracker.saveColumnPreset(sectionId, presetName, columns)) presetName = '';
}

function applyPreset(name: string) {
	tracker.applyColumnPreset(sectionId, name, columns);
}

function deletePreset(name: string) {
	tracker.deleteColumnPreset(sectionId, name);
}
</script>

<div class="ds-menu-shell column-visibility-menu-shell" role="none">
	<AppButton
		bind:element={trigger}
		variant="secondary"
		size="sm"
		iconOnly={true}
		title="Choose visible columns"
		ariaLabel="Choose visible columns"
		ariaHaspopup="dialog"
		ariaControls={`column-visibility-menu-${sectionId}`}
		ariaExpanded={open}
		onclick={() => (open = !open)}
	>
		&#9776;
	</AppButton>
	<AppMenu
		{open}
		align="end"
		portal={true}
		anchor={trigger}
		onDismiss={() => (open = false)}
		role="dialog"
		id={`column-visibility-menu-${sectionId}`}
		labelledBy="column-visibility-menu-title"
		panelClass="column-visibility-menu"
	>
		<div id="column-visibility-menu-title" class="ds-menu-header">Visible columns</div>
		<div class="ds-menu-divider" role="separator"></div>
		<div class="column-visibility-list" role="list" aria-label="Reorder columns">
		{#each orderedColumns as column, index}
			<div
				class="column-visibility-row"
				role="listitem"
				aria-label={`${getTableColumnLabel(column)} column`}
				class:is-dragging={draggedColumn === column}
				class:is-drag-target={dragOverColumn === column}
				draggable="true"
				ondragstart={(event) => handleDragStart(column, event)}
				ondragend={() => {
					draggedColumn = null;
					dragOverColumn = null;
				}}
				ondragover={(event) => handleDragOver(column, event)}
				ondragleave={() => {
					if (dragOverColumn === column) dragOverColumn = null;
				}}
				ondrop={(event) => handleDrop(column, event)}
			>
			<button
				type="button"
				class="ds-menu-item column-visibility-item"
				class:is-active={visibleColumns.includes(column)}
				aria-pressed={visibleColumns.includes(column)}
				onclick={() => toggleColumn(column)}
			>
				<span aria-hidden="true">{visibleColumns.includes(column) ? '✓' : ''}</span>
				{getTableColumnLabel(column)}
			</button>
			<div class="column-order-controls" aria-label={`Reorder ${getTableColumnLabel(column)}`}>
				<button
					type="button"
					class="column-order-button"
					disabled={index === 0}
					title={`Move ${getTableColumnLabel(column)} left`}
					 aria-label={`Move ${getTableColumnLabel(column)} left`}
					onclick={() => moveColumn(column, -1)}
				>
					&#8592;
				</button>
				<button
					type="button"
					class="column-order-button"
					disabled={index === orderedColumns.length - 1}
					title={`Move ${getTableColumnLabel(column)} right`}
					 aria-label={`Move ${getTableColumnLabel(column)} right`}
					onclick={() => moveColumn(column, 1)}
				>
					&#8594;
				</button>
			</div>
				<input
					class="column-width-control"
					type="range"
					min="64"
					max="640"
					step="4"
					value={tracker.getColumnWidth(sectionId, column)}
					title={`Set ${getTableColumnLabel(column)} width`}
					aria-label={`Set ${getTableColumnLabel(column)} width`}
					oninput={(event) => setColumnWidth(column, event)}
				/>
			</div>
		{/each}
		</div>
		<div class="ds-menu-divider" role="separator"></div>
		<div class="column-preset-editor">
			<label for={`column-preset-${sectionId}`}>Save layout preset</label>
			<div class="column-preset-save-row">
				<input
					id={`column-preset-${sectionId}`}
					class="column-preset-input"
					type="text"
					maxlength="40"
					placeholder="Preset name"
					bind:value={presetName}
					onkeydown={(event) => event.key === 'Enter' && savePreset()}
				/>
				<button
					type="button"
					class="column-preset-save"
					disabled={!presetName.trim()}
					title={presetName.trim() ? 'Save layout preset' : 'Enter a preset name before saving'}
					onclick={savePreset}
				>
					Save
				</button>
			</div>
			{#each presets as preset}
				<div class="column-preset-row">
					<span title={preset.name}>{preset.name}</span>
					<button type="button" onclick={() => applyPreset(preset.name)}>Apply</button>
					<button
						type="button"
						onclick={() => deletePreset(preset.name)}
						aria-label={`Delete ${preset.name} preset`}
					>
						Delete
					</button>
				</div>
			{/each}
		</div>
		<div class="ds-menu-divider" role="separator"></div>
		<button type="button" class="ds-menu-item tracker-header-menu-item-emphasis" onclick={() => tracker.resetColumns(sectionId)}>
			Reset columns
		</button>
	</AppMenu>
</div>
