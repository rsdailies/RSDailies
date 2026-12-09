import type { TaskRequirement } from '../../../entities/task/types.ts';
import type { RoutePlanItem, RoutePlanSnapshot } from '../../tracker/services/route-planner.ts';

export type RouteGraphNodeKind = 'start' | 'activity' | 'requirement';

export type RouteGraphNode = {
	id: string;
	kind: RouteGraphNodeKind;
	label: string;
	meta: string;
	x: number;
	y: number;
};

export type RouteGraphEdge = { from: string; to: string };

export type RouteGraph = {
	nodes: RouteGraphNode[];
	edges: RouteGraphEdge[];
	items: RoutePlanItem[];
};

const MAX_ACTIVITIES = 4;
const MAX_REQUIREMENTS = 4;

function trimLabel(value: string, max = 22) {
	return value.length > max ? `${value.slice(0, max - 1).trimEnd()}…` : value;
}

function requirementKey(requirement: TaskRequirement) {
	return `${requirement.kind}:${requirement.label}`;
}

/** Builds a bounded, deterministic route dependency graph for the dashboard. */
export function buildRouteGraph(snapshot: RoutePlanSnapshot): RouteGraph {
	const items = (snapshot.selectedItems.length > 0 ? snapshot.selectedItems : snapshot.activeItems).slice(
		0,
		MAX_ACTIVITIES,
	);
	const requirements = new Map<string, TaskRequirement>();
	for (const item of items) {
		for (const requirement of item.requirements) {
			const key = requirementKey(requirement);
			if (!requirements.has(key)) requirements.set(key, requirement);
		}
	}
	const requirementList = Array.from(requirements.values()).slice(0, MAX_REQUIREMENTS);
	const nodes: RouteGraphNode[] = [
		{ id: 'start', kind: 'start', label: 'Start run', meta: `${items.length} stops`, x: 12, y: 50 },
	];
	const edges: RouteGraphEdge[] = [];

	items.forEach((item, index) => {
		const y = items.length === 1 ? 50 : 16 + (index / (items.length - 1)) * 68;
		const id = `activity:${item.key}`;
		nodes.push({
			id,
			kind: 'activity',
			label: trimLabel(item.name),
			meta: item.timerState === 'ready' ? 'Ready now' : item.sectionLabel,
			x: 43,
			y,
		});
		edges.push({ from: 'start', to: id });
	});

	requirementList.forEach((requirement, index) => {
		const y = requirementList.length === 1 ? 50 : 16 + (index / (requirementList.length - 1)) * 68;
		const id = `requirement:${requirementKey(requirement)}`;
		nodes.push({ id, kind: 'requirement', label: trimLabel(requirement.label), meta: requirement.kind, x: 78, y });
		for (const item of items) {
			if (item.requirements.some((entry) => requirementKey(entry) === requirementKey(requirement))) {
				edges.push({ from: `activity:${item.key}`, to: id });
			}
		}
	});

	return { nodes, edges, items };
}

export function getRouteGraphNode(graph: RouteGraph, id: string) {
	return graph.nodes.find((node) => node.id === id);
}
