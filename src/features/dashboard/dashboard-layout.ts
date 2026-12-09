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
		// The route queue is the novice entry point. Clock diagnostics remain
		// available from Customize instead of pushing the actual task list below
		// several layers of dashboard instrumentation.
		'reset-horizon': false,
		// The graph is useful for advanced planning, but it is not a good first-run
		// surface. Keep it available through Customize without making the default
		// dashboard feel like a systems diagram.
		'route-graph': false,
		'content-health': false,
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
			route: candidate.visible?.route ?? DEFAULT_DASHBOARD_LAYOUT.visible.route,
			requirements: candidate.visible?.requirements ?? DEFAULT_DASHBOARD_LAYOUT.visible.requirements,
			'reset-horizon': candidate.visible?.['reset-horizon'] ?? DEFAULT_DASHBOARD_LAYOUT.visible['reset-horizon'],
			'route-graph': candidate.visible?.['route-graph'] ?? DEFAULT_DASHBOARD_LAYOUT.visible['route-graph'],
			'content-health': candidate.visible?.['content-health'] ?? DEFAULT_DASHBOARD_LAYOUT.visible['content-health'],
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
