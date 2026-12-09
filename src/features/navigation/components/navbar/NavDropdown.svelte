<script lang="ts">
import { AppLink, AppMenu } from '@shared/ui';

let {
	id = 'nav-dropdown',
	label,
	items = [],
	isOpen = false,
	onToggle,
	onItemClick,
	isActive,
} = $props<{
	id?: string;
	label: string;
	items?: { mode: string; label: string; href: string }[];
	isOpen?: boolean;
	onToggle?: (event: MouseEvent) => void;
	onItemClick?: (event: MouseEvent) => void;
	isActive: (mode: string) => boolean;
}>();

const buttonId = $derived(`${id}-button`);
const menuId = $derived(`${id}-menu`);
</script>

<li class="ds-nav-entry ds-menu-shell">
	<button
		type="button"
		class="ds-nav-link ds-nav-button ds-nav-button-caret"
		id={buttonId}
		aria-controls={menuId}
		aria-expanded={isOpen}
		aria-haspopup="menu"
		onclick={onToggle}
	>
		{label}
	</button>
	<AppMenu id={menuId} labelledBy={buttonId} open={isOpen}>
		{#each items as subItem}
			<AppLink
				variant="menu"
				active={isActive(subItem.mode)}
				href={subItem.href}
				prefetch={true}
				onclick={onItemClick}
			>
				{subItem.label}
			</AppLink>
		{/each}
	</AppMenu>
</li>
