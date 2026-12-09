export type DashboardWidgetId = 'route' | 'requirements' | 'reset-horizon' | 'route-graph' | 'content-health';

export type DashboardWidgetDefinition = {
	id: DashboardWidgetId;
	label: string;
	description: string;
	advanced: boolean;
	defaultVisible: boolean;
};

export type DashboardLayout = {
	order: DashboardWidgetId[];
	visible: Record<DashboardWidgetId, boolean>;
	version: 1;
};
