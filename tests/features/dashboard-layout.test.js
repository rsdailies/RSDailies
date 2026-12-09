import assert from 'node:assert/strict';
import test from 'node:test';
import {
	DEFAULT_DASHBOARD_LAYOUT,
	applyDashboardPreset,
	getMatchingDashboardPreset,
	moveDashboardWidget,
	normalizeDashboardLayout,
	resetDashboardLayout,
	toggleDashboardWidget,
} from '../../src/features/dashboard/dashboard-layout.ts';
import { DASHBOARD_WIDGETS } from '../../src/features/dashboard/widget-registry.ts';

test('dashboard widget registry provides one honest contract per widget', () => {
	assert.equal(new Set(DASHBOARD_WIDGETS.map((widget) => widget.id)).size, DASHBOARD_WIDGETS.length);
	assert.ok(DASHBOARD_WIDGETS.every((widget) => widget.label && widget.description));
	assert.deepEqual(
		DASHBOARD_WIDGETS.filter((widget) => widget.defaultVisible).map((widget) => widget.id),
		['route', 'requirements'],
	);
});

test('dashboard layout normalization repairs unknown, duplicate, and missing widgets', () => {
	const layout = normalizeDashboardLayout({
		order: ['requirements', 'requirements', 'unknown'],
		visible: { requirements: false },
	});

	assert.deepEqual(layout.order, [
		'requirements',
		'route',
		'reset-horizon',
		'route-graph',
		'activity-analytics',
		'market-intelligence',
		'content-health',
	]);
	assert.equal(layout.visible.requirements, false);
	assert.equal(layout.visible.route, true);
	assert.equal(layout.visible['reset-horizon'], false);
	assert.equal(layout.visible['route-graph'], false);
	assert.equal(layout.visible['content-health'], false);
});

test('dashboard layout toggles visibility and moves widgets within bounds', () => {
	const hidden = toggleDashboardWidget(DEFAULT_DASHBOARD_LAYOUT, 'requirements');
	assert.equal(hidden.visible.requirements, false);

	const moved = moveDashboardWidget(hidden, 'reset-horizon', -1);
	assert.deepEqual(moved.order, [
		'route',
		'reset-horizon',
		'requirements',
		'route-graph',
		'activity-analytics',
		'market-intelligence',
		'content-health',
	]);
	assert.deepEqual(moveDashboardWidget(moved, 'route', -1).order, moved.order);
});

test('dashboard layout reset returns an independent default value', () => {
	const reset = resetDashboardLayout();
	reset.order.reverse();
	reset.visible.route = false;

	assert.deepEqual(DEFAULT_DASHBOARD_LAYOUT.order, [
		'route',
		'requirements',
		'reset-horizon',
		'route-graph',
		'activity-analytics',
		'market-intelligence',
		'content-health',
	]);
	assert.equal(DEFAULT_DASHBOARD_LAYOUT.visible.route, true);
});

test('dashboard workspace presets create bounded, understandable arrangements', () => {
	const market = applyDashboardPreset('market');
	assert.equal(market.visible['market-intelligence'], true);
	assert.equal(market.visible['content-health'], false);
	assert.equal(market.order[0], 'market-intelligence');
	assert.equal(getMatchingDashboardPreset(market), 'market');

	const custom = toggleDashboardWidget(market, 'content-health');
	assert.equal(getMatchingDashboardPreset(custom), null);
});
