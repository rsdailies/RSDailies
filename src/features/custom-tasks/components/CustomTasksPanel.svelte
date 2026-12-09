<script lang="ts">
import TaskRow from '@features/tracker/components/TaskRow.svelte';
import { tracker } from '@features/tracker/stores/tracker.svelte';
import { AppButton, AppEmptyState, ConfirmDialog } from '@shared/ui';
import { onMount } from 'svelte';
import { type CustomTask, getCustomTasks, removeCustomTask } from '../custom-task-state';
import CustomTaskModal from './CustomTaskModal.svelte';

let { game = 'rs3' } = $props<{ game?: 'rs3' | 'osrs' }>();
let tasks = $state<CustomTask[]>([]);
let isModalOpen = $state(false);
let taskToDelete = $state<CustomTask | null>(null);

function refresh() {
	tasks = getCustomTasks(game);
}

function deleteTask(task: CustomTask) {
	removeCustomTask(task.id);
	tracker.clearGroupCompletions('custom', [task.id]);
	tracker.restore('custom', task.id);
	refresh();
}

onMount(() => {
	tracker.loadSection('custom');
	refresh();
});
</script>

<section class="custom-tasks-panel" aria-labelledby="custom-tasks-title">
	<div class="custom-tasks-header">
		<div>
			<p class="tracker-kicker">Personal workspace</p>
			<h2 id="custom-tasks-title">Custom Tasks</h2>
		</div>
		<AppButton variant="secondary" size="sm" onclick={() => (isModalOpen = true)}>Add task</AppButton>
	</div>
	{#if tasks.length === 0}
		<AppEmptyState
			className="custom-tasks-empty"
			title="No custom tasks yet."
			description="Add a personal reminder, account goal, or repeating timer."
		/>
	{:else}
		<div class="table_container">
			<table class="activity_table ds-data-table" id="custom-tasks-table">
				<colgroup><col class="activity_col_name" /><col class="activity_col_notes" /><col class="activity_col_status" /></colgroup>
				<tbody class="activity_body">
					{#each tasks as task (task.id)}
						<TaskRow
							id={task.id}
							name={task.name}
							wiki={task.wiki}
							note={task.note}
							completed={!!tracker.completed.custom?.[task.id]}
							hidden={!!tracker.hiddenRows.custom?.[task.id]}
							pinned={!!tracker.overviewPins[`custom::${task.id}`]}
							sectionKey="custom"
							cooldownMinutes={task.cooldownMinutes}
							onDelete={() => (taskToDelete = task)}
						/>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</section>

<CustomTaskModal
	{game}
	isOpen={isModalOpen}
	onClose={() => (isModalOpen = false)}
	onSaved={refresh}
/>

<ConfirmDialog
	isOpen={taskToDelete !== null}
	title="Delete custom task"
	message={taskToDelete ? `Delete “${taskToDelete.name}”? This removes its local completion state.` : ''}
	confirmLabel="Delete task"
	onClose={() => (taskToDelete = null)}
	onConfirm={() => taskToDelete && deleteTask(taskToDelete)}
/>
