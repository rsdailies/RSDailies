<script lang="ts">
import type { TaskRequirement } from '@entities/task/types';
import { usePenguinStore } from '@features/penguins/stores/penguin.svelte';
import { settingsStore } from '@features/settings';
import { TimerDisplay, clearTimer, getTimers, startTimer } from '@features/timers';
import { STORAGE_EVENT_NAME } from '@shared/storage/namespace';
import { load, save } from '@shared/storage/storage-service';
import { nextDailyBoundary, nextMonthlyBoundary, nextWeeklyBoundary } from '@shared/time/boundaries';
import { formatDurationMs } from '@shared/time/formatters';
import { timeStore } from '@shared/time/time-store';
import { onMount } from 'svelte';

let {
	id,
	taskName = '',
	note,
	detailLines = [],
	requirements = [] as TaskRequirement[],
	activityTier = '',
	accountState = '',
	timerId,
	cooldownMinutes,
	completed,
	sectionKey = '',
	colspan = 1,
	useHerbSetting = false,
	timerCategory = '',
} = $props();

const penguins = usePenguinStore();
const displayNote = $derived(penguins.getLiveNote(id, note));
const activeTimerId = $derived(timerId || (cooldownMinutes ? id : ''));
let timerRevision = $state(0);

onMount(() => {
	const refreshTimerState = () => {
		timerRevision += 1;
	};
	window.addEventListener(STORAGE_EVENT_NAME, refreshTimerState);
	window.addEventListener('storage', refreshTimerState);
	return () => {
		window.removeEventListener(STORAGE_EVENT_NAME, refreshTimerState);
		window.removeEventListener('storage', refreshTimerState);
	};
});

const timerEntry = $derived.by(() => {
	timerRevision;
	$timeStore;
	return activeTimerId ? getTimers({ load })[activeTimerId] : undefined;
});
const activitySummary = $derived(
	[activityTier ? `Priority: ${activityTier}` : '', accountState ? `Account: ${accountState}` : '']
		.filter(Boolean)
		.join(' · '),
);

const nextBoundary = $derived.by(() => {
	if (!sectionKey || !completed || activeTimerId) return null;
	const now = new Date($timeStore);
	if (sectionKey.includes('daily')) {
		return nextDailyBoundary(now, settingsStore.value.resetTimezone);
	} else if (sectionKey.includes('weekly')) {
		return nextWeeklyBoundary(now, settingsStore.value.resetTimezone);
	} else if (sectionKey.includes('monthly')) {
		return nextMonthlyBoundary(now, settingsStore.value.resetTimezone);
	}
	return null;
});

const formattedCountdown = $derived.by(() => {
	if (!nextBoundary) return '';
	const diff = nextBoundary.getTime() - $timeStore;
	return formatDurationMs(diff);
});
const timerDurationLabel = $derived.by(() => {
	const minutes = Number(cooldownMinutes || 0);
	if (!Number.isFinite(minutes) || minutes <= 0) return '';
	const hours = Math.floor(minutes / 60);
	const remainder = minutes % 60;
	return hours > 0 ? `${hours}h${remainder ? ` ${remainder}m` : ''}` : `${minutes}m`;
});

function startTimerForTask(event: MouseEvent) {
	event.stopPropagation();
	if (!activeTimerId || timerEntry) return;
	if (
		startTimer({ id: activeTimerId, name: taskName, cooldownMinutes, useHerbSetting, timerCategory }, { load, save })
	) {
		timerRevision += 1;
	}
}

function clearTimerForTask(event: MouseEvent) {
	event.stopPropagation();
	if (!activeTimerId || !timerEntry) return;
	if (clearTimer(activeTimerId, { load, save })) {
		timerRevision += 1;
	}
}
</script>

<td class="activity_notes" {colspan}>
	<div class="notes-container">
		{#if displayNote}
			<span class="note-text">{displayNote}</span>
		{/if}

		{#each detailLines as line}
			<span class="detail-line {line.kind}">{line.text}</span>
		{/each}

		{#if requirements.length > 0}
			<span class="detail-line requirement">
				Requires: {requirements.map((requirement) => requirement.label).join(' / ')}
			</span>
		{/if}

		{#if activitySummary}
			<span class="detail-line activity-metadata">{activitySummary}</span>
		{/if}

		{#if activeTimerId && !timerEntry}
			<button
				type="button"
				class="ds-timer-start-control"
				aria-label={`Start timer for ${taskName}${timerDurationLabel ? ` (${timerDurationLabel})` : ''}`}
				title={timerDurationLabel ? `Start ${timerDurationLabel} timer` : 'Start timer'}
				onclick={startTimerForTask}
			>
				Start timer{timerDurationLabel ? ` · ${timerDurationLabel}` : ''}
			</button>
		{:else if activeTimerId}
			<TimerDisplay id={activeTimerId} {taskName} />
			<button type="button" class="ds-timer-clear-control" aria-label={`Clear timer for ${taskName}`} onclick={clearTimerForTask}>
				Clear timer
			</button>
		{/if}

		{#if completed && !activeTimerId}
			{#if formattedCountdown}
				<span class="activity_duration_note countdown">Resets in: {formattedCountdown}</span>
			{/if}
		{/if}
	</div>
</td>
