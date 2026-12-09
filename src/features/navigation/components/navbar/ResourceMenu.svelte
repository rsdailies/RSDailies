<script lang="ts">
import { AppLink, AppMenu } from '@shared/ui';

const rs3Resources = [
	{ href: 'https://runescape.wiki/', label: 'RuneScape Wiki' },
	{ href: 'https://runescape.wiki/w/Money_making_guide', label: 'Money Making Guide' },
	{ href: 'https://runescape.wiki/w/Distractions_and_Diversions', label: 'Distractions and Diversions' },
	{ href: 'https://pvme.github.io', label: 'PVM Encyclopedia' },
	{ href: 'https://runepixels.com/', label: 'Runepixels' },
	{ href: 'https://discord.gg/rs', label: 'Official RuneScape' },
	{ href: 'https://discord.gg/ahelp', label: 'Achievement Help' },
	{ href: 'https://discord.gg/whirlpooldnd', label: 'Deep Sea Fishing' },
	{ href: 'https://discord.gg/nnrmtTU', label: 'Player Owned Farms' },
];

const osrsResources = [
	{ href: 'https://oldschool.runescape.wiki/', label: 'Old School RuneScape Wiki' },
	{ href: 'https://oldschool.runescape.wiki/w/Money_making_guide', label: 'Money Making Guide' },
	{ href: 'https://oldschool.runescape.wiki/w/Bird_house_trapping', label: 'Bird House Trapping' },
	{ href: 'https://oldschool.runescape.wiki/w/Farming/Patch_locations', label: 'Farming Patch Locations' },
	{ href: 'https://oldschool.runescape.wiki/w/Ironman_Guide', label: 'Ironman Guide' },
	{ href: 'https://discord.gg/oldschool', label: 'Official OSRS Community' },
];

let {
	game = 'rs3',
	isOpen,
	onToggle,
	onItemClick,
} = $props<{
	game?: 'rs3' | 'osrs';
	isOpen?: boolean;
	onToggle?: (event: MouseEvent) => void;
	onItemClick?: (event: MouseEvent) => void;
}>();

const resourceLinks = $derived(game === 'osrs' ? osrsResources : rs3Resources);
const resourceGroupLabel = $derived(game === 'osrs' ? 'OSRS resources' : 'RS3 resources');
</script>

<li class="ds-nav-entry ds-menu-shell">
	<button
		type="button"
		class="ds-nav-link ds-nav-button ds-nav-button-caret"
		id="resources-button"
		aria-controls="resources-control"
		aria-expanded={isOpen}
		aria-haspopup="menu"
		onclick={(event) => onToggle?.(event)}
	>
		More Resources
	</button>
	<AppMenu id="resources-control" open={isOpen} labelledBy="resources-button">
		<div class="ds-menu-header" role="presentation">{resourceGroupLabel}</div>
		{#each resourceLinks.slice(0, 5) as link}
			<AppLink variant="menu" href={link.href} target="_blank" rel="noreferrer noopener" onclick={onItemClick}>
				{link.label}
			</AppLink>
		{/each}
		<div class="ds-menu-divider" role="separator"></div>
		<h6 class="ds-menu-header" role="presentation">Community links</h6>
		{#each resourceLinks.slice(5) as link}
			<AppLink variant="menu" href={link.href} target="_blank" rel="noreferrer noopener" onclick={onItemClick}>
				{link.label}
			</AppLink>
		{/each}
	</AppMenu>
</li>
