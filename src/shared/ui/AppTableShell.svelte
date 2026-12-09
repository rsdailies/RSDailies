<script lang="ts">
let {
	tableId = '',
	columns = [],
	columnStyles = {},
	collapsed = false,
	showCompleted = true,
	containerClass = '',
	tableClass = '',
	header,
	children,
} = $props<{
	tableId?: string;
	columns?: string[];
	columnStyles?: Record<string, string>;
	collapsed?: boolean;
	showCompleted?: boolean;
	containerClass?: string;
	tableClass?: string;
	header?: import('svelte').Snippet;
	children?: import('svelte').Snippet;
}>();
</script>

<div
	class={`table_container ${containerClass}`.trim()}
	data-hide={collapsed ? 'hide' : undefined}
	data-show-completed={showCompleted ? 'true' : 'false'}
>
	<table class={`activity_table ds-data-table ${tableClass}`.trim()} id={tableId || undefined}>
		<colgroup>
			{#each columns as col}
				<col class={col} style={columnStyles[col] || undefined} />
			{/each}
		</colgroup>
		{@render header?.()}
		<tbody class="activity_body">
			{@render children?.()}
		</tbody>
	</table>
</div>
