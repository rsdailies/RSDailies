<script lang="ts">
import { AppButton, AppMenu } from '@shared/ui';
import type { DashboardLayout, DashboardPresetId, DashboardWidgetId } from '../dashboard-layout';
import { DASHBOARD_PRESETS, getDashboardPreset, getMatchingDashboardPreset } from '../dashboard-layout';
import { getDashboardWidgetDefinition } from '../widget-registry';

let { layout, onToggle, onMove, onReset, onPreset } = $props<{
	layout: DashboardLayout;
	onToggle: (id: DashboardWidgetId) => void;
	onMove: (id: DashboardWidgetId, direction: -1 | 1) => void;
	onReset: () => void;
	onPreset: (id: DashboardPresetId) => void;
}>();

let open = $state(false);
let anchor = $state<HTMLButtonElement | null>(null);
let selectedPreset = $state<DashboardPresetId | 'custom'>(getMatchingDashboardPreset(layout) || 'custom');

$effect(() => {
	selectedPreset = getMatchingDashboardPreset(layout) || 'custom';
});

function widgetLabel(id: DashboardWidgetId) {
	const widget = getDashboardWidgetDefinition(id);
	return widget.advanced ? `${widget.label} (advanced)` : widget.label;
}

function applyPreset(event: Event) {
	const value = (event.currentTarget as HTMLSelectElement).value;
	if (value === 'custom') return;
	onPreset(value as DashboardPresetId);
}
</script>

<div class="dashboard-layout-menu-shell">
	<AppButton
		bind:element={anchor}
		variant="secondary"
		size="sm"
		ariaLabel="Customize dashboard widgets"
		ariaHaspopup="dialog"
		ariaControls="dashboard-widget-menu"
		ariaExpanded={open}
		onclick={() => (open = !open)}
	>
		Customize
	</AppButton>
	<AppMenu
		{open}
		portal={true}
		align="end"
		anchor={anchor}
		onDismiss={() => (open = false)}
		role="dialog"
		id="dashboard-widget-menu"
		labelledBy="dashboard-widget-menu-title"
		panelClass="dashboard-layout-menu"
	>
		<div id="dashboard-widget-menu-title" class="ds-menu-header">Dashboard widgets</div>
		<div class="dashboard-preset-picker">
			<label for="dashboard-workspace-preset">Workspace preset</label>
			<select id="dashboard-workspace-preset" value={selectedPreset} onchange={applyPreset}>
				<option value="custom">Custom layout</option>
				{#each DASHBOARD_PRESETS as preset}
					<option value={preset.id} title={preset.description}>{preset.label}</option>
				{/each}
			</select>
			{#if selectedPreset !== 'custom'}
				<small>{getDashboardPreset(selectedPreset).description}</small>
			{:else}
				<small>Choose a starting arrangement, then move or hide individual widgets below.</small>
			{/if}
		</div>
		<div class="ds-menu-divider"></div>
		{#each layout.order as id, index (id)}
			<div class="dashboard-layout-row">
				<label title={getDashboardWidgetDefinition(id).description}>
									<input
										type="checkbox"
										aria-label={`Show ${widgetLabel(id)}`}
										checked={layout.visible[id]}
										onchange={() => onToggle(id)}
									/>
					<span>{widgetLabel(id)}</span>
				</label>
				<div class="dashboard-layout-move">
					<button type="button" aria-label={`Move ${widgetLabel(id)} up`} disabled={index === 0} onclick={() => onMove(id, -1)}>↑</button>
					<button type="button" aria-label={`Move ${widgetLabel(id)} down`} disabled={index === layout.order.length - 1} onclick={() => onMove(id, 1)}>↓</button>
				</div>
			</div>
		{/each}
		<div class="ds-menu-divider"></div>
		<button type="button" class="ds-menu-item" onclick={onReset}>Reset dashboard layout</button>
	</AppMenu>
</div>

<style>
	.dashboard-layout-menu-shell { display: inline-flex; }
	:global(.dashboard-layout-menu) { min-width: 280px; }
	.dashboard-preset-picker { display: grid; gap: 0.3rem; padding: 0.45rem 0.65rem 0.6rem; }
	.dashboard-preset-picker label { color: #dcecff; font-size: 0.72rem; font-weight: 700; }
	.dashboard-preset-picker select { min-height: 2rem; padding: 0.25rem 0.4rem; border: 1px solid rgba(255, 255, 255, 0.18); border-radius: 4px; background: rgba(0, 0, 0, 0.28); color: #edf4fb; font: inherit; font-size: 0.72rem; }
	.dashboard-preset-picker small { color: #8295a7; font-size: 0.66rem; line-height: 1.35; }
	.dashboard-layout-row { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; padding: 0.35rem 0.65rem; color: #edf2f8; }
	.dashboard-layout-row label { display: flex; align-items: center; gap: 0.5rem; cursor: pointer; }
	.dashboard-layout-row input { width: 24px; height: 24px; min-width: 24px; min-height: 24px; accent-color: var(--ds-link-hover); }
	.dashboard-layout-move { display: inline-flex; gap: 0.25rem; }
	.dashboard-layout-move button { width: 28px; height: 28px; border: 1px solid rgba(255, 255, 255, 0.16); border-radius: 4px; background: transparent; color: #dcecff; cursor: pointer; }
	.dashboard-layout-move button:disabled { opacity: 0.4; cursor: not-allowed; }
	.dashboard-layout-move button:hover:not(:disabled), .dashboard-layout-move button:focus-visible { background: rgba(64, 131, 202, 0.22); }
</style>
