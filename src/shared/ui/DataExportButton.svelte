<script lang="ts">
import { type CsvRow, downloadCsv } from '@shared/utils/csv';

let {
	filename,
	rows,
	label = 'Export CSV',
	ariaLabel = label,
} = $props<{
	filename: string;
	rows: readonly CsvRow[];
	label?: string;
	ariaLabel?: string;
}>();

function handleExport() {
	downloadCsv(filename, rows);
}
</script>

<button type="button" class="ds-data-export" aria-label={ariaLabel} onclick={handleExport}>{label}</button>

<style>
	.ds-data-export {
		min-height: 2rem;
		padding: 0.25rem 0.55rem;
		border: 1px solid rgba(120, 165, 207, 0.38);
		border-radius: 5px;
		background: rgba(64, 131, 202, 0.12);
		color: #c5e1f8;
		cursor: pointer;
		font: inherit;
		font-size: 0.7rem;
		font-weight: 700;
	}

	.ds-data-export:hover,
	.ds-data-export:focus-visible {
		border-color: rgba(137, 217, 155, 0.62);
		background: rgba(64, 131, 202, 0.24);
		color: #fff;
	}
</style>
