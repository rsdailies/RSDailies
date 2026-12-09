export type BoundaryTimezone = 'UTC' | 'local';

function isLocal(timezone: BoundaryTimezone) {
	return timezone === 'local';
}

function startOfDay(now: Date, timezone: BoundaryTimezone) {
	return isLocal(timezone)
		? new Date(now.getFullYear(), now.getMonth(), now.getDate())
		: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

function addCalendarDays(date: Date, days: number, timezone: BoundaryTimezone) {
	const next = new Date(date);
	if (isLocal(timezone)) next.setDate(next.getDate() + days);
	else next.setUTCDate(next.getUTCDate() + days);
	return next;
}

function dayOfWeek(date: Date, timezone: BoundaryTimezone) {
	return isLocal(timezone) ? date.getDay() : date.getUTCDay();
}

export function currentDailyBoundary(now = new Date(), timezone: BoundaryTimezone = 'UTC') {
	return startOfDay(now, timezone);
}

export function previousDailyBoundary(now = new Date(), timezone: BoundaryTimezone = 'UTC') {
	return currentDailyBoundary(now, timezone);
}

export function nextDailyBoundary(now = new Date(), timezone: BoundaryTimezone = 'UTC') {
	return addCalendarDays(startOfDay(now, timezone), 1, timezone);
}

export function currentWeeklyBoundary(now = new Date(), timezone: BoundaryTimezone = 'UTC') {
	const today = startOfDay(now, timezone);
	const daysSinceWednesday = (dayOfWeek(today, timezone) - 3 + 7) % 7;
	return addCalendarDays(today, -daysSinceWednesday, timezone);
}

export function nextWeeklyBoundary(now = new Date(), timezone: BoundaryTimezone = 'UTC') {
	return addCalendarDays(currentWeeklyBoundary(now, timezone), 7, timezone);
}

export function currentMonthlyBoundary(now = new Date(), timezone: BoundaryTimezone = 'UTC') {
	return isLocal(timezone)
		? new Date(now.getFullYear(), now.getMonth(), 1)
		: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

export function nextMonthlyBoundary(now = new Date(), timezone: BoundaryTimezone = 'UTC') {
	const current = currentMonthlyBoundary(now, timezone);
	if (isLocal(timezone)) return new Date(current.getFullYear(), current.getMonth() + 1, 1);
	return new Date(Date.UTC(current.getUTCFullYear(), current.getUTCMonth() + 1, 1));
}
