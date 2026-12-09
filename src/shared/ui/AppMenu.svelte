<script lang="ts">
import { tick } from 'svelte';
import AppPanel from './AppPanel.svelte';

let {
	open = false,
	align = 'start',
	portal = false,
	className = '',
	panelClass = '',
	id = '',
	anchor = null,
	role = 'menu',
	labelledBy = '',
	onDismiss = undefined,
	children,
} = $props<{
	open?: boolean;
	align?: 'start' | 'end';
	portal?: boolean;
	className?: string;
	panelClass?: string;
	id?: string;
	anchor?: HTMLElement | null;
	role?: string;
	labelledBy?: string;
	onDismiss?: () => void;
	children?: import('svelte').Snippet;
}>();

let panelElement = $state<HTMLDivElement | null>(null);
let panelStyle = $state('');
let wasOpen = false;

function menuItems() {
	return panelElement
		? Array.from(panelElement.querySelectorAll<HTMLElement>('[role="menuitem"]')).filter(
				(item) => !item.hasAttribute('aria-disabled') && !item.hasAttribute('disabled'),
			)
		: [];
}

function handleMenuKeydown(event: KeyboardEvent) {
	if (role !== 'menu') return;
	const items = menuItems();
	if (items.length === 0) return;
	const currentIndex = items.indexOf(document.activeElement as HTMLElement);
	let nextIndex = -1;
	if (event.key === 'ArrowDown' || event.key === 'ArrowRight')
		nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % items.length;
	if (event.key === 'ArrowUp' || event.key === 'ArrowLeft')
		nextIndex = currentIndex <= 0 ? items.length - 1 : currentIndex - 1;
	if (event.key === 'Home') nextIndex = 0;
	if (event.key === 'End') nextIndex = items.length - 1;
	if (nextIndex < 0) return;
	event.preventDefault();
	event.stopPropagation();
	items[nextIndex]?.focus();
}

function portalAction(node: HTMLElement) {
	if (!portal || typeof document === 'undefined') return;
	document.body.appendChild(node);
	return {
		destroy() {
			node.remove();
		},
	};
}

async function updatePosition() {
	if (!open || !portal || !anchor || !panelElement || typeof window === 'undefined') return;
	await tick();
	const anchorRect = anchor.getBoundingClientRect();
	const panelRect = panelElement.getBoundingClientRect();
	const gap = 6;
	const viewportWidth = window.innerWidth;
	const viewportHeight = window.innerHeight;

	let left = align === 'end' ? anchorRect.right - panelRect.width : anchorRect.left;
	left = Math.max(8, Math.min(left, viewportWidth - panelRect.width - 8));

	let top = anchorRect.bottom + gap;
	if (top + panelRect.height > viewportHeight - 8) {
		top = Math.max(8, anchorRect.top - panelRect.height - gap);
	}

	panelStyle = `position: fixed; left: ${left}px; top: ${top}px; z-index: 3000;`;
}

$effect(() => {
	if (!open || !portal || typeof window === 'undefined') return;
	updatePosition();
	const handleViewport = () => updatePosition();
	window.addEventListener('resize', handleViewport);
	window.addEventListener('scroll', handleViewport, true);
	return () => {
		window.removeEventListener('resize', handleViewport);
		window.removeEventListener('scroll', handleViewport, true);
	};
});

$effect(() => {
	if (!open || !onDismiss || typeof document === 'undefined') return;
	wasOpen = true;
	const handleDocumentClick = (event: MouseEvent) => {
		const target = event.target;
		if (
			target instanceof Node &&
			((panelElement && panelElement.contains(target)) || (anchor && anchor.contains(target)))
		) {
			return;
		}
		onDismiss?.();
	};
	const handleKeydown = (event: KeyboardEvent) => {
		if (event.key !== 'Escape') return;
		event.stopPropagation();
		onDismiss?.();
	};

	document.addEventListener('click', handleDocumentClick, true);
	document.addEventListener('keydown', handleKeydown);
	return () => {
		document.removeEventListener('click', handleDocumentClick, true);
		document.removeEventListener('keydown', handleKeydown);
	};
});

$effect(() => {
	if (!open || role !== 'menu' || typeof window === 'undefined') return;
	const frame = window.requestAnimationFrame(() => menuItems()[0]?.focus());
	return () => window.cancelAnimationFrame(frame);
});

$effect(() => {
	if (open || !wasOpen) return;
	wasOpen = false;
	if (anchor && typeof window !== 'undefined') {
		window.requestAnimationFrame(() => anchor?.focus());
	}
});
</script>

<div class={`ds-menu-shell ${className}`.trim()} role="none">
	{#if open}
		<div bind:this={panelElement} use:portalAction style={panelStyle} onkeydown={handleMenuKeydown}>
			<AppPanel
				id={id}
				variant="menu"
				role={role}
				labelledBy={labelledBy}
				className={`${align === 'end' ? 'ds-menu-end' : ''} ${portal ? 'ds-menu-portal' : ''} ${panelClass}`.trim()}
			>
				{@render children?.()}
			</AppPanel>
		</div>
	{/if}
</div>
