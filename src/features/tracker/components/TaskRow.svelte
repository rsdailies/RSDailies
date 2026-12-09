<script lang="ts">
import type { TaskRequirement } from '@entities/task/types';
import { tracker } from '@features/tracker/stores/tracker.svelte';
import { AppRow } from '@shared/ui';
import RowName from './row/RowName.svelte';
import RowNotes from './row/RowNotes.svelte';
import RowStatus from './row/RowStatus.svelte';

let {
	id,
	name,
	wiki = '',
	note = '',
	detailLines = [],
	requirements = [] as TaskRequirement[],
	activityTier = '',
	accountState = '',
	completed = false,
	hidden = false,
	timerActive = false,
	pinned = false,
	sectionKey = '',
	extraClass = '',
	cooldownMinutes = 0,
	timerId = '',
	useHerbSetting = false,
	timerCategory = '',
	onDelete = undefined,
	notesColspan = 1,
	columns = ['activity_col_name', 'activity_col_notes', 'activity_col_status'],
} = $props();

const hasColumn = (column: string) => columns.includes(column);

function handleToggle() {
	tracker.toggleComplete(sectionKey, id, name);
}
function handlePin() {
	tracker.togglePin(sectionKey, id, name);
}
function handleHide() {
	tracker.hide(sectionKey, id, name);
}
</script>

<AppRow {id} {completed} {hidden} {timerActive} extraClass={extraClass}>
	{#if hasColumn('activity_col_name')}
		<RowName
			{id}
			{name}
			{wiki}
			{pinned}
			{hidden}
			onPin={handlePin}
			onHide={handleHide}
			onDelete={onDelete}
		/>
	{/if}
	{#if hasColumn('activity_col_notes')}
			<RowNotes
				{id}
				taskName={name}
				{note}
				{detailLines}
				{requirements}
				{activityTier}
				{accountState}
				{timerId}
				{cooldownMinutes}
				{useHerbSetting}
				{timerCategory}
				{completed}
				{sectionKey}
				colspan={notesColspan}
			/>
	{/if}
	{#if hasColumn('activity_col_status')}
		<RowStatus {completed} onToggle={handleToggle} ariaLabel={`${completed ? 'Mark task incomplete' : 'Mark task complete'}: ${name}`} />
	{/if}
</AppRow>
