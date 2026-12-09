<script lang="ts">
let {
	title,
	description,
	className = '',
	children,
} = $props<{
	title: string;
	description: string;
	className?: string;
	children?: import('svelte').Snippet;
}>();
</script>

<div class={`ds-empty-state ${className}`.trim()}>
	<strong>{title}</strong>
	<div>{description}</div>
	{@render children?.()}
</div>
