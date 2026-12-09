export type DashboardWidgetId =
	| 'route'
	| 'requirements'
	| 'reset-horizon'
	| 'route-graph'
	| 'activity-analytics'
	| 'market-intelligence'
	| 'content-health';

export type DashboardDataSourceKind = 'live-snapshot' | 'local-history' | 'external-feed' | 'unavailable';

export type DashboardDataSource = {
	kind: DashboardDataSourceKind;
	asOf?: number;
	stale?: boolean;
};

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
