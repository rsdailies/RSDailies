import type { DashboardWidgetDefinition, DashboardWidgetId } from '../../entities/dashboard/types.ts';

export const DASHBOARD_WIDGETS: readonly DashboardWidgetDefinition[] = [
	{
		id: 'route',
		label: 'Next best route',
		description: 'A reset-aware queue of the next activities to consider.',
		advanced: false,
		defaultVisible: true,
	},
	{
		id: 'requirements',
		label: 'Stage requirements',
		description: 'A checklist of items, quests, skills, and account gates for the route.',
		advanced: false,
		defaultVisible: true,
	},
	{
		id: 'reset-horizon',
		label: 'Reset horizon',
		description: 'Separate rolling, daily, weekly, and monthly clocks.',
		advanced: true,
		defaultVisible: false,
	},
	{
		id: 'route-graph',
		label: 'Run flow',
		description: 'A bounded dependency map with an ordered-list fallback.',
		advanced: true,
		defaultVisible: false,
	},
	{
		id: 'activity-analytics',
		label: 'Activity analytics',
		description: 'Honest local-history metrics with selectable windows and reset-load breakdowns.',
		advanced: true,
		defaultVisible: false,
	},
	{
		id: 'market-intelligence',
		label: 'Market intelligence',
		description: 'Provenance-first market surface with an honest unavailable state until a feed is verified.',
		advanced: true,
		defaultVisible: false,
	},
	{
		id: 'content-health',
		label: 'Content integrity',
		description: 'Whether loaded content matches the audited baseline.',
		advanced: true,
		defaultVisible: false,
	},
];

export const DASHBOARD_WIDGET_BY_ID: Readonly<Record<DashboardWidgetId, DashboardWidgetDefinition>> =
	Object.fromEntries(DASHBOARD_WIDGETS.map((widget) => [widget.id, widget])) as Record<
		DashboardWidgetId,
		DashboardWidgetDefinition
	>;

export const DEFAULT_DASHBOARD_WIDGET_ORDER = DASHBOARD_WIDGETS.map((widget) => widget.id);

export function getDashboardWidgetDefinition(id: DashboardWidgetId) {
	return DASHBOARD_WIDGET_BY_ID[id];
}
