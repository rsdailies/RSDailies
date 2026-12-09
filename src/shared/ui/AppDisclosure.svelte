<script lang="ts">
let {
	title,
	open = false,
	className = '',
	children,
} = $props<{
	title: string;
	open?: boolean;
	className?: string;
	children?: import('svelte').Snippet;
}>();
</script>

<details class={`ds-disclosure ${className}`.trim()} {open}>
	<summary>{title}</summary>
	<div class="ds-disclosure-body">{@render children?.()}</div>
</details>
