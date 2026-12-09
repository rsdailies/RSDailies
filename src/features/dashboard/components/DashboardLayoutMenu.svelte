<script lang="ts">
import { AppButton, AppMenu } from '@shared/ui';
import type { DashboardLayout, DashboardWidgetId } from '../dashboard-layout';
import { getDashboardWidgetDefinition } from '../widget-registry';

let { layout, onToggle, onMove, onReset } = $props<{
	layout: DashboardLayout;
	onToggle: (id: DashboardWidgetId) => void;
	onMove: (id: DashboardWidgetId, direction: -1 | 1) => void;
	onReset: () => void;
}>();

let open = $state(false);
let anchor = $state<HTMLButtonElement | null>(null);

function widgetLabel(id: DashboardWidgetId) {
	const widget = getDashboardWidgetDefinition(id);
	return widget.advanced ? `${widget.label} (advanced)` : widget.label;
}
</script>

<div class="dashboard-layout-menu-shell">
	<AppButton
		bind:element={anchor}
		variant="secondary"
		size="sm"
		ariaLabel="Customize dashboard widgets"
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
		panelClass="dashboard-layout-menu"
	>
		<div class="ds-menu-header">Dashboard widgets</div>
		<div class="ds-menu-divider"></div>
		{#each layout.order as id, index (id)}
			<div class="dashboard-layout-row">
				<label title={getDashboardWidgetDefinition(id).description}>
					<input type="checkbox" checked={layout.visible[id]} onchange={() => onToggle(id)} />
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
	.dashboard-layout-row { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; padding: 0.35rem 0.65rem; color: #edf2f8; }
	.dashboard-layout-row label { display: flex; align-items: center; gap: 0.5rem; cursor: pointer; }
	.dashboard-layout-row input { accent-color: var(--ds-link-hover); }
	.dashboard-layout-move { display: inline-flex; gap: 0.25rem; }
	.dashboard-layout-move button { width: 28px; height: 28px; border: 1px solid rgba(255, 255, 255, 0.16); border-radius: 4px; background: transparent; color: #dcecff; cursor: pointer; }
	.dashboard-layout-move button:disabled { opacity: 0.4; cursor: not-allowed; }
	.dashboard-layout-move button:hover:not(:disabled), .dashboard-layout-move button:focus-visible { background: rgba(64, 131, 202, 0.22); }
</style>
