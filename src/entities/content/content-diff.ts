import type { TrackerSection, TrackerTask } from '../task/types.ts';

export type ContentManifestEntry = {
	id: string;
	game: 'rs3' | 'osrs';
	label: string;
	contentVersion: number;
	verifiedAt: string;
	activityCount: number;
	activityFingerprint: string;
	sourceUrls: string[];
};

export type ContentDiffStatus = 'unchanged' | 'changed' | 'added' | 'removed';

export type ContentDiffEntry = {
	id: string;
	game: 'rs3' | 'osrs';
	label: string;
	status: ContentDiffStatus;
	current?: ContentManifestEntry;
	previous?: ContentManifestEntry;
};

function stableSerialize(value: unknown): string {
	if (Array.isArray(value)) return `[${value.map(stableSerialize).join(',')}]`;
	if (value && typeof value === 'object') {
		return `{${Object.entries(value as Record<string, unknown>)
			.filter(([, entry]) => entry !== undefined)
			.sort(([left], [right]) => left.localeCompare(right))
			.map(([key, entry]) => `${JSON.stringify(key)}:${stableSerialize(entry)}`)
			.join(',')}}`;
	}
	return JSON.stringify(value);
}

function fingerprint(value: unknown) {
	let hash = 2_166_136_261;
	for (const character of stableSerialize(value)) {
		hash ^= character.charCodeAt(0);
		hash = Math.imul(hash, 16_777_619);
	}
	return (hash >>> 0).toString(16).padStart(8, '0');
}

function flattenTask(task: TrackerTask): TrackerTask[] {
	return [task, ...(task.children || []).flatMap(flattenTask), ...(task.childRows || []).flatMap(flattenTask)];
}

function getActivities(section: TrackerSection) {
	const activities = (section.items || []).flatMap(flattenTask).map((task) => ({
		id: task.id,
		name: task.name,
		wiki: task.wiki,
		note: task.note,
		reset: task.reset,
		requirements: task.requirements,
		activityType: task.activityType,
		activityTier: task.activityTier,
		accountState: task.accountState,
	}));

	for (const group of section.groups || []) {
		for (const plot of group.plots || []) {
			activities.push({
				id: `timer:${plot.id}`,
				name: plot.name,
				wiki: plot.wiki,
				note: plot.note || plot.locationNote,
				reset: section.resetFrequency,
				requirements: undefined,
				activityType: 'route' as const,
				activityTier: undefined,
				accountState: undefined,
			});
		}
	}

	return activities.sort((left, right) => left.id.localeCompare(right.id));
}

export function createContentManifest(sections: TrackerSection[]): ContentManifestEntry[] {
	return sections
		.map((section) => {
			const activities = getActivities(section);
			return {
				id: section.id,
				game: section.game,
				label: section.label,
				contentVersion: section.contentVersion || 1,
				verifiedAt: section.verifiedAt || '',
				activityCount: activities.length,
				activityFingerprint: fingerprint(activities),
				sourceUrls: [...(section.sourceUrls || [])].sort(),
			};
		})
		.sort((left, right) => left.id.localeCompare(right.id));
}

export function diffContentManifest(
	current: ContentManifestEntry[],
	previous: ContentManifestEntry[],
): ContentDiffEntry[] {
	const currentById = new Map(current.map((entry) => [entry.id, entry]));
	const previousById = new Map(previous.map((entry) => [entry.id, entry]));
	const ids = new Set([...currentById.keys(), ...previousById.keys()]);

	return Array.from(ids)
		.sort()
		.map((id) => {
			const currentEntry = currentById.get(id);
			const previousEntry = previousById.get(id);
			if (!currentEntry) {
				return {
					id,
					game: previousEntry?.game || 'rs3',
					label: previousEntry?.label || id,
					status: 'removed' as const,
					previous: previousEntry,
				};
			}
			if (!previousEntry) {
				return {
					id,
					game: currentEntry.game,
					label: currentEntry.label,
					status: 'added' as const,
					current: currentEntry,
				};
			}

			const changed =
				currentEntry.contentVersion !== previousEntry.contentVersion ||
				currentEntry.verifiedAt !== previousEntry.verifiedAt ||
				currentEntry.activityCount !== previousEntry.activityCount ||
				currentEntry.activityFingerprint !== previousEntry.activityFingerprint ||
				stableSerialize(currentEntry.sourceUrls) !== stableSerialize(previousEntry.sourceUrls);

			return {
				id,
				game: currentEntry.game,
				label: currentEntry.label,
				status: changed ? ('changed' as const) : ('unchanged' as const),
				current: currentEntry,
				previous: previousEntry,
			};
		})
		.filter((entry) => entry.status !== 'unchanged');
}
