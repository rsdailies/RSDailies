export type DashboardWidgetId = 'route' | 'requirements' | 'reset-horizon' | 'route-graph' | 'content-health';

export type DashboardLayout = {
	order: DashboardWidgetId[];
	visible: Record<DashboardWidgetId, boolean>;
	version: 1;
};

export const DEFAULT_DASHBOARD_LAYOUT: DashboardLayout = {
	version: 1,
	order: ['route', 'requirements', 'reset-horizon', 'route-graph', 'content-health'],
	visible: {
		route: true,
		requirements: true,
		'reset-horizon': true,
		'route-graph': true,
		'content-health': true,
	},
};

const WIDGET_IDS = new Set<DashboardWidgetId>(DEFAULT_DASHBOARD_LAYOUT.order);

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
		visible: {
			route: candidate.visible?.route !== false,
			requirements: candidate.visible?.requirements !== false,
			'reset-horizon': candidate.visible?.['reset-horizon'] !== false,
			'route-graph': candidate.visible?.['route-graph'] !== false,
			'content-health': candidate.visible?.['content-health'] !== false,
		},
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
