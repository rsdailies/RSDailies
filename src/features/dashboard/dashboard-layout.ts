import type { DashboardLayout, DashboardWidgetId } from '@entities/dashboard/types';
import { DASHBOARD_WIDGET_BY_ID, DEFAULT_DASHBOARD_WIDGET_ORDER } from './widget-registry.ts';

export type { DashboardLayout, DashboardWidgetId } from '@entities/dashboard/types';

export type DashboardPresetId = 'command' | 'timer-loop' | 'ironman' | 'market' | 'minimal';

export type DashboardPreset = {
	id: DashboardPresetId;
	label: string;
	description: string;
	visible: DashboardWidgetId[];
	order: DashboardWidgetId[];
};

export const DEFAULT_DASHBOARD_LAYOUT: DashboardLayout = {
	version: 1,
	order: [...DEFAULT_DASHBOARD_WIDGET_ORDER],
	visible: Object.fromEntries(
		DEFAULT_DASHBOARD_WIDGET_ORDER.map((id) => [id, DASHBOARD_WIDGET_BY_ID[id].defaultVisible]),
	) as Record<DashboardWidgetId, boolean>,
};

const WIDGET_IDS = new Set<DashboardWidgetId>(DEFAULT_DASHBOARD_WIDGET_ORDER);

export const DASHBOARD_PRESETS: readonly DashboardPreset[] = [
	{
		id: 'command',
		label: 'Command center',
		description: 'The novice-safe route and requirements view.',
		visible: ['route', 'requirements'],
		order: [
			'route',
			'requirements',
			'reset-horizon',
			'route-graph',
			'activity-analytics',
			'market-intelligence',
			'content-health',
		],
	},
	{
		id: 'timer-loop',
		label: 'Timer loop',
		description: 'Reset clocks and route flow for repeatable farming and cooldowns.',
		visible: ['route', 'requirements', 'reset-horizon', 'route-graph'],
		order: [
			'reset-horizon',
			'route',
			'route-graph',
			'requirements',
			'activity-analytics',
			'market-intelligence',
			'content-health',
		],
	},
	{
		id: 'ironman',
		label: 'Ironman planning',
		description: 'Route dependencies and content integrity for account-gated planning.',
		visible: ['route', 'requirements', 'route-graph', 'content-health'],
		order: [
			'route',
			'requirements',
			'route-graph',
			'content-health',
			'reset-horizon',
			'activity-analytics',
			'market-intelligence',
		],
	},
	{
		id: 'market',
		label: 'Market desk',
		description: 'Route context, activity history, and the opt-in market intelligence surface.',
		visible: ['route', 'requirements', 'activity-analytics', 'market-intelligence'],
		order: [
			'market-intelligence',
			'route',
			'activity-analytics',
			'requirements',
			'reset-horizon',
			'route-graph',
			'content-health',
		],
	},
	{
		id: 'minimal',
		label: 'Minimal checklist',
		description: 'Only the next route, with fewer decisions on screen.',
		visible: ['route'],
		order: [
			'route',
			'requirements',
			'reset-horizon',
			'route-graph',
			'activity-analytics',
			'market-intelligence',
			'content-health',
		],
	},
];

const DASHBOARD_PRESET_BY_ID = Object.fromEntries(DASHBOARD_PRESETS.map((preset) => [preset.id, preset])) as Record<
	DashboardPresetId,
	DashboardPreset
>;

export function normalizeDashboardLayout(value: unknown): DashboardLayout {
	if (!value || typeof value !== 'object') return structuredClone(DEFAULT_DASHBOARD_LAYOUT);
	const candidate = value as Partial<DashboardLayout>;
	const order = Array.isArray(candidate.order)
		? Array.from(
				new Set(
					candidate.order.filter(
						(id): id is DashboardWidgetId => typeof id === 'string' && WIDGET_IDS.has(id as DashboardWidgetId),
					),
				),
			)
		: [];
	for (const id of DEFAULT_DASHBOARD_LAYOUT.order) {
		if (!order.includes(id)) order.push(id);
	}
	return {
		version: 1,
		order,
		visible: Object.fromEntries(
			DEFAULT_DASHBOARD_WIDGET_ORDER.map((id) => [id, candidate.visible?.[id] ?? DEFAULT_DASHBOARD_LAYOUT.visible[id]]),
		) as Record<DashboardWidgetId, boolean>,
	};
}

export function toggleDashboardWidget(layout: DashboardLayout, id: DashboardWidgetId): DashboardLayout {
	return normalizeDashboardLayout({ ...layout, visible: { ...layout.visible, [id]: !layout.visible[id] } });
}

export function moveDashboardWidget(
	layout: DashboardLayout,
	id: DashboardWidgetId,
	direction: -1 | 1,
): DashboardLayout {
	const currentIndex = layout.order.indexOf(id);
	const targetIndex = currentIndex + direction;
	if (currentIndex < 0 || targetIndex < 0 || targetIndex >= layout.order.length)
		return normalizeDashboardLayout(layout);
	const order = [...layout.order];
	[order[currentIndex], order[targetIndex]] = [order[targetIndex], order[currentIndex]];
	return normalizeDashboardLayout({ ...layout, order });
}

export function resetDashboardLayout(): DashboardLayout {
	return structuredClone(DEFAULT_DASHBOARD_LAYOUT);
}

export function getDashboardPreset(id: DashboardPresetId) {
	return DASHBOARD_PRESET_BY_ID[id];
}

export function applyDashboardPreset(id: DashboardPresetId): DashboardLayout {
	const preset = getDashboardPreset(id);
	return normalizeDashboardLayout({
		version: 1,
		order: [...preset.order],
		visible: Object.fromEntries(
			DEFAULT_DASHBOARD_WIDGET_ORDER.map((widgetId) => [widgetId, preset.visible.includes(widgetId)]),
		),
	});
}

export function getMatchingDashboardPreset(layout: DashboardLayout): DashboardPresetId | null {
	const normalized = normalizeDashboardLayout(layout);
	for (const preset of DASHBOARD_PRESETS) {
		const candidate = applyDashboardPreset(preset.id);
		if (
			candidate.order.every((id, index) => id === normalized.order[index]) &&
			DEFAULT_DASHBOARD_WIDGET_ORDER.every((id) => candidate.visible[id] === normalized.visible[id])
		) {
			return preset.id;
		}
	}
	return null;
}
