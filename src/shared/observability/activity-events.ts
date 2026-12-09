import { StorageKeyBuilder } from '../storage/keys-builder.ts';
import { load, save } from '../storage/storage-service.ts';

export type ActivityEventKind =
	| 'complete'
	| 'incomplete'
	| 'pin'
	| 'unpin'
	| 'hide'
	| 'restore'
	| 'timer-start'
	| 'timer-pause'
	| 'timer-resume'
	| 'timer-clear'
	| 'reset'
	| 'route-select';

export type ActivityEvent = {
	id: string;
	kind: ActivityEventKind;
	at: number;
	sectionId?: string;
	taskId?: string;
	source: 'user' | 'system';
};

export type ActivityHistoryBucket = {
	date: string;
	completed: number;
	timerStarts: number;
	resets: number;
	routeSelections: number;
};

const MAX_ACTIVITY_EVENTS = 1_000;

function isEventKind(value: unknown): value is ActivityEventKind {
	return [
		'complete',
		'incomplete',
		'pin',
		'unpin',
		'hide',
		'restore',
		'timer-start',
		'timer-pause',
		'timer-resume',
		'timer-clear',
		'reset',
		'route-select',
	].includes(value as ActivityEventKind);
}

function safePart(value: unknown) {
	if (typeof value !== 'string') return undefined;
	const trimmed = value.trim();
	return trimmed.length > 0 && trimmed.length <= 160 ? trimmed : undefined;
}

function normalizeEvent(value: unknown): ActivityEvent | null {
	if (!value || typeof value !== 'object') return null;
	const candidate = value as Partial<ActivityEvent>;
	if (!isEventKind(candidate.kind) || !Number.isFinite(candidate.at)) return null;
	return {
		id: safePart(candidate.id) || `${candidate.at}:${candidate.kind}:${Math.random().toString(36).slice(2, 8)}`,
		kind: candidate.kind,
		at: Math.max(0, Math.round(candidate.at as number)),
		sectionId: safePart(candidate.sectionId),
		taskId: safePart(candidate.taskId),
		source: candidate.source === 'system' ? 'system' : 'user',
	};
}

export function listActivityEvents() {
	const stored = load<unknown>(StorageKeyBuilder.activityEvents(), []);
	if (!Array.isArray(stored)) return [] as ActivityEvent[];
	return stored.map(normalizeEvent).filter((event): event is ActivityEvent => Boolean(event));
}

export function recordActivityEvent(
	event: Omit<ActivityEvent, 'id' | 'at' | 'source'> & { id?: string; at?: number; source?: ActivityEvent['source'] },
	options: { load?: typeof load; save?: typeof save } = {},
) {
	const read = options.load || load;
	const write = options.save || save;
	const next = normalizeEvent({ ...event, id: event.id, at: event.at ?? Date.now() });
	if (!next) return false;
	const previous = read<unknown>(StorageKeyBuilder.activityEvents(), []);
	const events = Array.isArray(previous)
		? previous.map(normalizeEvent).filter((entry): entry is ActivityEvent => Boolean(entry))
		: [];
	write(StorageKeyBuilder.activityEvents(), [...events, next].slice(-MAX_ACTIVITY_EVENTS));
	return true;
}

export function clearActivityEvents(options: { save?: typeof save } = {}) {
	(options.save || save)(StorageKeyBuilder.activityEvents(), []);
}

export function buildActivityHistory(
	events: ActivityEvent[],
	options: { now?: Date; days?: number } = {},
): ActivityHistoryBucket[] {
	const now = options.now || new Date();
	const days = Math.max(1, Math.min(90, Math.round(options.days || 30)));
	const end = new Date(now);
	end.setHours(0, 0, 0, 0);
	const buckets = Array.from({ length: days }, (_, index) => {
		const date = new Date(end);
		date.setDate(end.getDate() - (days - index - 1));
		return {
			date: date.toISOString().slice(0, 10),
			completed: 0,
			timerStarts: 0,
			resets: 0,
			routeSelections: 0,
		};
	});
	const byDate = new Map(buckets.map((bucket) => [bucket.date, bucket]));

	for (const event of events) {
		const date = new Date(event.at);
		date.setHours(0, 0, 0, 0);
		const bucket = byDate.get(date.toISOString().slice(0, 10));
		if (!bucket) continue;
		if (event.kind === 'complete') bucket.completed += 1;
		if (event.kind === 'timer-start') bucket.timerStarts += 1;
		if (event.kind === 'reset') bucket.resets += 1;
		if (event.kind === 'route-select') bucket.routeSelections += 1;
	}

	return buckets;
}
