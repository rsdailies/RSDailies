export type DashboardAnomalySeverity = 'info' | 'warning';

export type DashboardAnomaly = {
	id: 'clock-drift' | 'content-freshness' | 'catch-up-reset' | 'clear';
	severity: DashboardAnomalySeverity;
	title: string;
	summary: string;
	evidence: string;
};

export type DashboardAnomalyInput = {
	clockShiftDetected?: boolean;
	shiftMs?: number;
	contentChangeCount?: number;
	systemResetCount?: number;
};

/** Builds explainable dashboard signals without guessing about missing user history. */
export function buildDashboardAnomalies(input: DashboardAnomalyInput): DashboardAnomaly[] {
	const anomalies: DashboardAnomaly[] = [];
	const contentChangeCount = Math.max(0, Math.round(input.contentChangeCount || 0));
	const systemResetCount = Math.max(0, Math.round(input.systemResetCount || 0));

	if (input.clockShiftDetected) {
		const direction = (input.shiftMs || 0) < 0 ? 'backward' : 'forward';
		anomalies.push({
			id: 'clock-drift',
			severity: 'warning',
			title: 'System clock shift detected',
			summary: 'Timer countdowns use the current system clock; review active timers before relying on their due times.',
			evidence: `The wall clock moved ${direction}; timer timing may need review.`,
		});
	}

	if (contentChangeCount > 0) {
		anomalies.push({
			id: 'content-freshness',
			severity: 'warning',
			title: 'Content changed since the audited baseline',
			summary: 'Review changed activity definitions or source links before treating route recommendations as current.',
			evidence: `${contentChangeCount} content section${contentChangeCount === 1 ? '' : 's'} differ from the stored audit baseline.`,
		});
	}

	if (systemResetCount > 0) {
		const repeated = systemResetCount > 1;
		anomalies.push({
			id: 'catch-up-reset',
			severity: repeated ? 'warning' : 'info',
			title: repeated ? 'Repeated catch-up resets recorded' : 'Catch-up reset recorded',
			summary: repeated
				? 'The app crossed multiple reset boundaries while away; check timers and any work you intended to carry forward.'
				: 'The app crossed a reset boundary while it was not open and reconciled local completion state.',
			evidence: `${systemResetCount} automatic reset event${systemResetCount === 1 ? '' : 's'} recorded in this window.`,
		});
	}

	if (anomalies.length === 0) {
		return [
			{
				id: 'clear',
				severity: 'info',
				title: 'No active anomaly signals',
				summary: 'No clock shift, audited content change, or automatic catch-up reset was recorded in this view.',
				evidence: 'This is a signal check, not a guarantee that every game state is current.',
			},
		];
	}

	return anomalies;
}
