<script lang="ts">
import TaskRow from '@features/tracker/components/TaskRow.svelte';
import { tracker } from '@features/tracker/stores/tracker.svelte';
import { STORAGE_EVENT_NAME } from '@shared/storage/namespace';
import { AppButton, ConfirmDialog } from '@shared/ui';
import { onMount } from 'svelte';
import {
	type CommunityPack,
	getCommunityPacks,
	getCommunitySectionKey,
	installCommunityPack,
	removeCommunityPack,
	setCommunityPackEnabled,
} from '../content-packs';

let { game = 'rs3' } = $props<{ game?: 'rs3' | 'osrs' }>();
let packs = $state<CommunityPack[]>([]);
let draft = $state('');
let message = $state('');
let packToRemove = $state<CommunityPack | null>(null);

const visiblePacks = $derived(packs.filter((pack) => pack.game === game));

function refresh() {
	packs = getCommunityPacks();
	for (const pack of packs.filter((entry) => entry.enabled && entry.game === game)) {
		for (const section of pack.sections) tracker.loadSection(getCommunitySectionKey(pack.id, section.id));
	}
}

function handleInstall() {
	if (!draft.trim()) {
		message = 'Paste a community pack JSON document first.';
		return;
	}
	try {
		const result = installCommunityPack(JSON.parse(draft));
		if (!result.valid) {
			message = result.message;
			return;
		}
		message = `${result.pack.name} installed and enabled for ${result.pack.game.toUpperCase()}.`;
		draft = '';
		refresh();
	} catch {
		message = 'The pack must be valid JSON.';
	}
}

function togglePack(pack: CommunityPack) {
	setCommunityPackEnabled(pack.id, !pack.enabled);
	refresh();
}

function confirmUninstall() {
	const pack = packToRemove;
	if (!pack) return;
	removeCommunityPack(pack.id);
	packToRemove = null;
	refresh();
}

onMount(() => {
	refresh();
	window.addEventListener(STORAGE_EVENT_NAME, refresh);
	return () => window.removeEventListener(STORAGE_EVENT_NAME, refresh);
});
</script>

<section class="community-packs-panel" aria-labelledby="community-packs-title">
	<div class="community-packs-header">
		<div>
			<p class="tracker-kicker">Opt-in extensions</p>
			<h2 id="community-packs-title">Community Content Packs</h2>
			<p>Install additional {game.toUpperCase()} activities only when their provenance and license are explicit.</p>
		</div>
		<span class="community-pack-count">{visiblePacks.length} installed</span>
	</div>

	<div class="community-pack-install">
		<label class="ds-field-label" for="community-pack-json">Pack JSON</label>
		<textarea id="community-pack-json" class="ds-field" rows="3" bind:value={draft} placeholder="Paste a schemaVersion 1 pack JSON document"></textarea>
		<div class="community-pack-actions">
			<AppButton variant="secondary" size="sm" onclick={handleInstall}>Validate and install</AppButton>
			<span class="community-pack-help">Stored locally per profile. Built-in content is never overwritten.</span>
		</div>
	</div>

	{#if message}<div class="ds-callout ds-callout-muted" aria-live="polite">{message}</div>{/if}

	{#if visiblePacks.length === 0}
		<p class="community-pack-empty">No community packs are installed for this game.</p>
	{:else}
		<div class="community-pack-list">
			{#each visiblePacks as pack (pack.id)}
				<article class:community-pack-disabled={!pack.enabled} class="community-pack-card">
					<header>
						<div><h3>{pack.name}</h3><span>v{pack.version} by {pack.author}</span></div>
						<div class="community-pack-card-actions">
							<button type="button" class="ds-button ds-button-ghost-primary" onclick={() => togglePack(pack)}>{pack.enabled ? 'Disable' : 'Enable'}</button>
							<button type="button" class="ds-button ds-button-ghost-danger" onclick={() => (packToRemove = pack)}>Remove</button>
						</div>
					</header>
					<p class="community-pack-provenance">{pack.provenance}</p>
					<p class="community-pack-source"><a href={pack.sourceUrl} target="_blank" rel="noopener noreferrer">Source and license: {pack.license}</a></p>
					{#if pack.enabled}
						{#each pack.sections as section (section.id)}
							<div class="table_container community-pack-table">
								<table class="activity_table ds-data-table">
									<caption>{section.label} · {section.resetFrequency}</caption>
									<tbody class="activity_body">
										{#each section.items as task (task.id)}
											<TaskRow
												id={task.id}
												name={task.name}
												wiki={task.wiki}
												note={task.note}
												requirements={task.requirements}
												activityTier={task.activityTier}
												completed={!!tracker.completed[getCommunitySectionKey(pack.id, section.id)]?.[task.id]}
												hidden={!!tracker.hiddenRows[getCommunitySectionKey(pack.id, section.id)]?.[task.id]}
												pinned={!!tracker.overviewPins[`${getCommunitySectionKey(pack.id, section.id)}::${task.id}`]}
												sectionKey={getCommunitySectionKey(pack.id, section.id)}
											/>
										{/each}
									</tbody>
								</table>
							</div>
						{/each}
					{/if}
				</article>
			{/each}
		</div>
	{/if}
</section>

<ConfirmDialog
	isOpen={packToRemove !== null}
	title="Remove community pack"
	message={packToRemove ? `Remove “${packToRemove.name}”? This deletes its local pack and task state.` : ''}
	confirmLabel="Remove pack"
	onClose={() => (packToRemove = null)}
	onConfirm={confirmUninstall}
/>

<style>
	.community-packs-panel { margin-top: 1rem; padding: 1rem; border: 1px solid var(--ds-panel-border); border-radius: 8px; background: rgba(17, 17, 17, 0.72); }
	.community-packs-header, .community-pack-card header, .community-pack-actions, .community-pack-card-actions { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; }
	.community-packs-header { align-items: flex-start; }
	.community-packs-panel h2, .community-pack-card h3 { margin: 0; color: #f1f5f9; }
	.community-packs-panel p { margin: 0.3rem 0 0; color: var(--ds-muted); font-size: 0.84rem; }
	.community-pack-count { color: #8fbce9; font-size: 0.78rem; }
	.community-pack-install { display: grid; gap: 0.4rem; margin-top: 0.8rem; }
	.community-pack-install textarea { width: 100%; box-sizing: border-box; resize: vertical; }
	.community-pack-help, .community-pack-card header span, .community-pack-source { color: var(--ds-muted); font-size: 0.75rem; }
	.community-pack-actions { justify-content: flex-start; }
	.community-pack-list { display: grid; gap: 0.65rem; margin-top: 0.8rem; }
	.community-pack-card { padding: 0.75rem; border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 7px; background: rgba(255, 255, 255, 0.025); }
	.community-pack-disabled { opacity: 0.65; }
	.community-pack-provenance { color: #cbd9e6 !important; }
	.community-pack-table { margin-top: 0.65rem; }
	.community-pack-table caption { padding: 0.45rem; color: #dcecff; text-align: left; font-weight: 700; }
	.community-pack-empty { padding: 0.65rem; border: 1px dashed rgba(255, 255, 255, 0.16); }
	@media (max-width: 640px) { .community-packs-header, .community-pack-card header { align-items: flex-start; flex-direction: column; } .community-pack-card-actions { width: 100%; justify-content: flex-start; } .community-pack-actions { align-items: flex-start; flex-direction: column; } }
</style>
