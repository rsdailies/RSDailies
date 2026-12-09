<script lang="ts">
import { AppTableShell } from '@shared/ui';

let {
	tableId = '',
	columns = [],
	columnStyles = {},
	collapsed = false,
	showCompleted = true,
	header,
	children,
} = $props();
</script>

<AppTableShell {tableId} {columns} {columnStyles} {collapsed} {showCompleted} {header} {children} />
