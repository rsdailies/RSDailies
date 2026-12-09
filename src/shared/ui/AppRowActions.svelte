<script lang="ts">
import AppButton from './AppButton.svelte';

let {
	pinned = false,
	hidden = false,
	showHide = true,
	showDelete = false,
	taskName = '',
	onPin,
	onHide,
	onDelete,
} = $props<{
	pinned?: boolean;
	hidden?: boolean;
	showHide?: boolean;
	showDelete?: boolean;
	taskName?: string;
	onPin?: () => void;
	onHide?: () => void;
	onDelete?: () => void;
}>();

function handleAction(fn?: () => void) {
	return (event: MouseEvent) => {
		event.stopPropagation();
		fn?.();
	};
}

const context = $derived(taskName ? `: ${taskName}` : '');
</script>

<AppButton
	variant="secondary"
	size="sm"
	iconOnly={true}
	className="pin-button"
	active={pinned}
	ariaPressed={pinned}
	title={`${pinned ? 'Unpin from overview' : 'Pin to overview'}${context}`}
	ariaLabel={`${pinned ? 'Unpin from overview' : 'Pin to overview'}${context}`}
	onclick={handleAction(onPin)}
>
	&#128204;
</AppButton>

{#if showHide && !hidden}
	<AppButton
		variant="secondary"
		size="sm"
		className="hide-button"
		title={`Hide task${context}`}
		ariaLabel={`Hide task${context}`}
		onclick={handleAction(onHide)}
	>
		&times;
	</AppButton>
{/if}

{#if showDelete}
	<AppButton
		variant="ghost-danger"
		size="sm"
		className="delete-button"
		title={`Delete custom task${context}`}
		ariaLabel={`Delete custom task${context}`}
		onclick={handleAction(onDelete)}
	>
		&times;
	</AppButton>
{/if}
