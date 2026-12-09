<script lang="ts">
import type { ContentDiffEntry } from '@entities/content/content-diff';
import type { TrackerSection } from '@entities/task/types';
import CommunityPacksPanel from '@features/content-packs/components/CommunityPacksPanel.svelte';
import CustomTasksPanel from '@features/custom-tasks/components/CustomTasksPanel.svelte';
import { ClockDiagnosticsNotice } from '@features/timers';
import { tracker } from '@features/tracker/stores/tracker.svelte';
import { installGlobalErrorReporter } from '@shared/observability/error-reporter';
import { onMount } from 'svelte';
import CommandCenter from './CommandCenter.svelte';
import Section from './Section.svelte';

type SectionEntry = { data: TrackerSection };

let {
	sections = [] as SectionEntry[],
	allSections = [] as SectionEntry[],
	contentDiff = [] as ContentDiffEntry[],
	game = 'rs3',
} = $props<{
	sections?: SectionEntry[];
	allSections?: SectionEntry[];
	contentDiff?: ContentDiffEntry[];
	game?: string;
}>();

onMount(() => {
	const endpoint = (window as Window & { __DailyscapeErrorReportUrl?: string }).__DailyscapeErrorReportUrl;
	return installGlobalErrorReporter({ endpoint });
});
</script>

<div class="ds-layout-row" id="dashboard-root" data-hydration-status={tracker.hydrationStatus}>
	<div class="visually-hidden" aria-live="polite" aria-atomic="true">{tracker.announcement}</div>
	<ClockDiagnosticsNotice />
	{#if tracker.pendingUndo}
		<div class="ds-undo-toast" role="status">
			<span>Task hidden</span>
			<button type="button" class="ds-button ds-button-secondary" onclick={() => tracker.undoHide()}>Undo</button>
		</div>
	{/if}
	{#each sections as sectionEntry (sectionEntry.data.id)}
		<Section section={sectionEntry.data} tasks={sectionEntry.data.items || []} />
	{/each}

	<details class="ds-workspace-drawer ds-insights-drawer">
		<summary>
			<span class="ds-workspace-drawer-title">Dashboard &amp; insights</span>
			<span class="ds-workspace-drawer-meta">Route planning, reset charts, and advanced widgets</span>
		</summary>
		<CommandCenter {sections} {allSections} {contentDiff} {game} />
	</details>

	<details class="ds-workspace-drawer ds-extensions-drawer">
		<summary>
			<span class="ds-workspace-drawer-title">Extensions &amp; custom tasks</span>
			<span class="ds-workspace-drawer-meta">Optional content packs and personal reminders</span>
		</summary>
		<div class="ds-extensions-grid">
			<CommunityPacksPanel {game} />
			<CustomTasksPanel {game} />
		</div>
	</details>
</div>

<style>
	.ds-workspace-drawer {
		margin: 1rem 0;
		border: 1px solid rgba(112, 145, 177, 0.3);
		border-radius: 10px;
		background: linear-gradient(145deg, rgba(18, 27, 36, 0.94), rgba(9, 13, 18, 0.94));
		overflow: hidden;
	}

	.ds-workspace-drawer summary {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding: 0.85rem 1rem;
		color: #f0f5fa;
		cursor: pointer;
		list-style-position: inside;
	}

	.ds-workspace-drawer summary::marker {
		color: #82b7e7;
	}

	.ds-workspace-drawer-title {
		font-weight: 800;
	}

	.ds-workspace-drawer-meta {
		color: #91a7ba;
		font-size: 0.78rem;
		text-align: right;
	}

	.ds-workspace-drawer[open] summary {
		border-bottom: 1px solid rgba(112, 145, 177, 0.22);
		background: rgba(64, 131, 202, 0.08);
	}

	.ds-insights-drawer :global(.ds-command-center) {
		margin: 0;
		border: 0;
		border-radius: 0;
		box-shadow: none;
	}

	.ds-extensions-grid {
		display: grid;
		grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
		gap: 1rem;
		padding: 1rem;
	}

	.ds-extensions-grid :global(.community-packs-panel),
	.ds-extensions-grid :global(.custom-tasks-panel) {
		margin: 0;
	}

	@media (max-width: 720px) {
		.ds-workspace-drawer summary {
			align-items: flex-start;
			flex-direction: column;
			gap: 0.2rem;
		}

		.ds-workspace-drawer-meta {
			text-align: left;
		}

		.ds-extensions-grid {
			grid-template-columns: 1fr;
		}
	}
</style>
