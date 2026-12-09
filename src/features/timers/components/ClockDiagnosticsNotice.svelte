<script lang="ts">
import { clockDiagnosticsStore } from '@shared/time/clock-diagnostics-store';
import { formatDurationMs } from '@shared/time/formatters';

const details = $derived($clockDiagnosticsStore);
const shiftDirection = $derived(details.shiftMs < 0 ? 'backward' : 'forward');
const shiftDuration = $derived(formatDurationMs(Math.abs(details.shiftMs)));
</script>

{#if details.clockShiftDetected}
	<div class="ds-callout ds-callout-warning" role="status" aria-live="polite">
		<strong>System clock changed.</strong>
		Timer countdowns are using the current clock; the clock moved {shiftDuration} {shiftDirection}.
	</div>
{/if}

<style>
	.ds-callout-warning {
		margin: 0.75rem 0;
		border-color: rgba(240, 173, 78, 0.7);
		background: rgba(240, 173, 78, 0.12);
		color: #ffe2ae;
	}
</style>
