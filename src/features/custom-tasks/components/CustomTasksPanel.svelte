<script lang="ts">
import { clearCooldown } from '@features/cooldowns/cooldown-service';
import { clearTimer } from '@features/timers';
import TaskRow from '@features/tracker/components/TaskRow.svelte';
import { tracker } from '@features/tracker/stores/tracker.svelte';
import { load, save } from '@shared/storage/storage-service';
import { AppButton, AppEmptyState, ConfirmDialog } from '@shared/ui';
import { onMount } from 'svelte';
import { type CustomTask, getCustomTasks, removeCustomTask } from '../custom-task-state';
import CustomTaskModal from './CustomTaskModal.svelte';

let { game = 'rs3' } = $props<{ game?: 'rs3' | 'osrs' }>();
let tasks = $state<CustomTask[]>([]);
let isModalOpen = $state(false);
let taskToDelete = $state<CustomTask | null>(null);
const hiddenTasks = $derived(tasks.filter((task) => tracker.hiddenRows.custom?.[task.id]));

function refresh() {
	tasks = getCustomTasks(game);
}

function deleteTask(task: CustomTask) {
	removeCustomTask(task.id);
	if (tracker.completed.custom?.[task.id]) tracker.clearGroupCompletions('custom', [task.id]);
	if (tracker.hiddenRows.custom?.[task.id]) tracker.restore('custom', task.id);
	if (tracker.overviewPins[`custom::${task.id}`]) tracker.togglePin('custom', task.id, task.name);
	clearTimer(task.id, { load, save });
	clearCooldown(task.id, { load, save });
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
	{#if hiddenTasks.length > 0}
		<div class="custom-tasks-hidden" aria-labelledby="custom-tasks-hidden-title">
			<div class="custom-tasks-hidden-header">
				<strong id="custom-tasks-hidden-title">Hidden custom tasks</strong>
				<span>{hiddenTasks.length} hidden task{hiddenTasks.length === 1 ? '' : 's'}</span>
			</div>
			{#each hiddenTasks as task (task.id)}
				<div class="custom-task-hidden-row">
					<span>{task.name}</span>
					<div class="custom-task-hidden-actions">
						<AppButton variant="secondary" size="sm" onclick={() => tracker.restore('custom', task.id)}>Restore</AppButton>
						<AppButton variant="ghost-danger" size="sm" onclick={() => (taskToDelete = task)}>Delete</AppButton>
					</div>
				</div>
			{/each}
		</div>
	{/if}
</section>

<style>
	.custom-tasks-hidden {
		margin-top: 0.8rem;
		padding: 0.7rem;
		border: 1px solid rgba(220, 169, 92, 0.28);
		border-radius: 8px;
		background: rgba(220, 169, 92, 0.07);
	}

	.custom-tasks-hidden-header,
	.custom-task-hidden-row,
	.custom-task-hidden-actions {
		display: flex;
		align-items: center;
		gap: 0.55rem;
	}

	.custom-tasks-hidden-header {
		justify-content: space-between;
		margin-bottom: 0.45rem;
		color: #e4c58f;
		font-size: 0.76rem;
	}

	.custom-task-hidden-row {
		justify-content: space-between;
		padding: 0.45rem 0;
		border-top: 1px solid rgba(220, 169, 92, 0.16);
		color: #d9e5ef;
		font-size: 0.78rem;
	}

	@media (max-width: 520px) {
		.custom-task-hidden-row {
			align-items: flex-start;
			flex-direction: column;
		}
	}
</style>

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
