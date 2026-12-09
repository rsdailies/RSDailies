<script lang="ts">
import { load, save } from '@shared/storage/storage-service';
import { formatDurationMs } from '@shared/time/formatters';
import { timeStore } from '@shared/time/time-store';
import { getTimers, pauseTimer, resumeTimer } from '../services/timer-runtime';

let { id = '', taskName = '' } = $props();

const timers = $derived.by(() => {
	$timeStore;
	return getTimers({ load });
});
const timerEntry = $derived(timers[id]);
const remainingMs = $derived.by(() => {
	if (!timerEntry) return 0;
	if (timerEntry.pausedAt) return Math.max(0, timerEntry.pausedRemainingMs || 0);
	return Math.max(0, timerEntry.readyAt - $timeStore);
});

const isReady = $derived(timerEntry && remainingMs <= 0);
const isPaused = $derived(Boolean(timerEntry?.pausedAt));
const text = $derived(
	isReady ? 'Ready' : isPaused ? `Paused: ${formatDurationMs(remainingMs)}` : formatDurationMs(remainingMs),
);

function togglePause(event: MouseEvent) {
	event.stopPropagation();
	if (!timerEntry || isReady) return;
	if (isPaused) resumeTimer(id, { load, save });
	else pauseTimer(id, { load, save });
}
</script>

{#if timerEntry}
	<span class="ds-timer-display" class:ready={isReady} class:paused={isPaused}>
		{text}
		{#if !isReady}
			<button type="button" class="ds-timer-control" onclick={togglePause} aria-label={`${isPaused ? 'Resume timer' : 'Pause timer'}${taskName ? `: ${taskName}` : ''}`}>
				{isPaused ? 'Resume' : 'Pause'}
			</button>
		{/if}
	</span>
{/if}

<style>
	.ds-timer-display {
		font-variant-numeric: tabular-nums;
		font-weight: 600;
		color: var(--ds-link-hover);
		font-size: 0.85em;
		background: rgba(64, 131, 202, 0.1);
		padding: 1px 6px;
		border-radius: 4px;
	}

	.ds-timer-display.ready {
		color: #52c41a;
		background: rgba(82, 196, 26, 0.1);
	}

	.ds-timer-display.paused {
		color: #f0ad4e;
		background: rgba(240, 173, 78, 0.12);
	}

	.ds-timer-control {
		margin-left: 0.35rem;
		border: 0;
		border-radius: 3px;
		padding: 1px 4px;
		background: rgba(255, 255, 255, 0.12);
		color: inherit;
		font: inherit;
		font-size: 0.9em;
		min-height: 24px;
		min-width: 24px;
		box-sizing: border-box;
		cursor: pointer;
	}
</style>
