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
	<CommandCenter {sections} {allSections} {contentDiff} {game} />
	{#if tracker.pendingUndo}
		<div class="ds-undo-toast" role="status">
			<span>Task hidden</span>
			<button type="button" class="ds-button ds-button-secondary" onclick={() => tracker.undoHide()}>Undo</button>
		</div>
	{/if}
	{#each sections as sectionEntry (sectionEntry.data.id)}
		<Section section={sectionEntry.data} tasks={sectionEntry.data.items || []} />
	{/each}
	<CommunityPacksPanel {game} />
	<CustomTasksPanel {game} />
</div>
