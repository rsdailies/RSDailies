import type { DashboardLayout, DashboardWidgetId } from '@entities/dashboard/types';
import { DASHBOARD_WIDGET_BY_ID, DEFAULT_DASHBOARD_WIDGET_ORDER } from './widget-registry.ts';

export type { DashboardLayout, DashboardWidgetId } from '@entities/dashboard/types';

export const DEFAULT_DASHBOARD_LAYOUT: DashboardLayout = {
	version: 1,
	order: [...DEFAULT_DASHBOARD_WIDGET_ORDER],
	visible: Object.fromEntries(
		DEFAULT_DASHBOARD_WIDGET_ORDER.map((id) => [id, DASHBOARD_WIDGET_BY_ID[id].defaultVisible]),
	) as Record<DashboardWidgetId, boolean>,
};

const WIDGET_IDS = new Set<DashboardWidgetId>(DEFAULT_DASHBOARD_WIDGET_ORDER);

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
