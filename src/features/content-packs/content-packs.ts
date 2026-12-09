import type { TrackerTask } from '../../entities/task/types.ts';
import { StorageKeyBuilder } from '../../shared/storage/keys-builder.ts';
import { load, save } from '../../shared/storage/storage-service.ts';

export type CommunityPackSection = {
	id: string;
	label: string;
	resetFrequency: string;
	items: TrackerTask[];
};

export type CommunityPack = {
	schemaVersion: 1;
	id: string;
	name: string;
	version: string;
	game: 'rs3' | 'osrs';
	author: string;
	sourceUrl: string;
	license: string;
	provenance: string;
	sections: CommunityPackSection[];
	enabled: boolean;
	installedAt: string;
};

type ValidationResult = { valid: true; pack: CommunityPack } | { valid: false; message: string };

function isRecord(value: unknown): value is Record<string, unknown> {
	return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function stringValue(value: unknown, field: string, maxLength = 240) {
	if (typeof value !== 'string' || value.trim().length === 0 || value.trim().length > maxLength) {
		throw new Error(`${field} must be a non-empty string under ${maxLength} characters.`);
	}
	return value.trim();
}

function httpUrl(value: unknown, field: string) {
	const candidate = stringValue(value, field, 1_000);
	try {
		const parsed = new URL(candidate);
		if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error();
		return parsed.toString();
	} catch {
		throw new Error(`${field} must be an http(s) URL.`);
	}
}

function sanitizeTask(value: unknown, packId: string, seenIds: Set<string>): TrackerTask {
	if (!isRecord(value)) throw new Error('Every community task must be an object.');
	const rawId = stringValue(value.id, 'Task id', 120).toLowerCase();
	const taskId = `${packId}::${rawId}`;
	if (!/^[a-z0-9][a-z0-9:_-]{0,119}$/.test(rawId)) throw new Error(`Invalid task id: ${rawId}`);
	if (seenIds.has(taskId)) throw new Error(`Duplicate task id: ${rawId}`);
	seenIds.add(taskId);

	const task: TrackerTask = {
		id: taskId,
		name: stringValue(value.name, 'Task name'),
	};

	if (value.note !== undefined) task.note = stringValue(value.note, 'Task note', 1_000);
	if (value.wiki !== undefined) task.wiki = httpUrl(value.wiki, 'Task wiki');
	if (value.reset !== undefined) task.reset = stringValue(value.reset, 'Task reset', 40).toLowerCase();
	if (value.activityType !== undefined)
		task.activityType = stringValue(value.activityType, 'Task activityType', 40) as TrackerTask['activityType'];
	if (value.activityTier !== undefined)
		task.activityTier = stringValue(value.activityTier, 'Task activityTier', 40) as TrackerTask['activityTier'];
	if (Array.isArray(value.requirements)) {
		task.requirements = value.requirements
			.filter(isRecord)
			.slice(0, 20)
			.map((requirement) => ({
				kind: stringValue(requirement.kind, 'Requirement kind', 40) as NonNullable<
					TrackerTask['requirements']
				>[number]['kind'],
				label: stringValue(requirement.label, 'Requirement label', 200),
				note: requirement.note === undefined ? undefined : stringValue(requirement.note, 'Requirement note', 500),
			}));
	}

	return task;
}

export function validateCommunityPack(input: unknown): ValidationResult {
	try {
		if (!isRecord(input)) throw new Error('Community pack must be a JSON object.');
		if (input.schemaVersion !== 1) throw new Error('Unsupported community pack schema version.');
		const id = stringValue(input.id, 'Pack id', 48).toLowerCase();
		if (!/^[a-z0-9][a-z0-9-]{2,47}$/.test(id))
			throw new Error('Pack id must contain only lowercase letters, numbers, and hyphens.');
		const game = input.game === 'osrs' || input.game === 'rs3' ? input.game : null;
		if (!game) throw new Error('Pack game must be rs3 or osrs.');
		if (!Array.isArray(input.sections) || input.sections.length === 0 || input.sections.length > 20) {
			throw new Error('Pack must contain between 1 and 20 sections.');
		}

		const seenSectionIds = new Set<string>();
		const seenTaskIds = new Set<string>();
		const sections = input.sections.map((value) => {
			if (!isRecord(value)) throw new Error('Every community section must be an object.');
			const sectionId = stringValue(value.id, 'Section id', 80).toLowerCase();
			if (!/^[a-z0-9][a-z0-9-]{0,79}$/.test(sectionId) || seenSectionIds.has(sectionId))
				throw new Error(`Invalid or duplicate section id: ${sectionId}`);
			seenSectionIds.add(sectionId);
			if (!Array.isArray(value.items) || value.items.length > 200)
				throw new Error(`Section ${sectionId} has too many or no valid items.`);
			return {
				id: sectionId,
				label: stringValue(value.label, 'Section label'),
				resetFrequency: stringValue(value.resetFrequency || 'daily', 'Section resetFrequency', 40).toLowerCase(),
				items: value.items.map((task) => sanitizeTask(task, id, seenTaskIds)),
			};
		});

		return {
			valid: true,
			pack: {
				schemaVersion: 1,
				id,
				name: stringValue(input.name, 'Pack name'),
				version: stringValue(input.version, 'Pack version', 40),
				game,
				author: stringValue(input.author, 'Pack author'),
				sourceUrl: httpUrl(input.sourceUrl, 'Pack sourceUrl'),
				license: stringValue(input.license, 'Pack license', 120),
				provenance: stringValue(input.provenance, 'Pack provenance', 1_000),
				sections,
				enabled: true,
				installedAt: new Date().toISOString(),
			},
		};
	} catch (error) {
		return { valid: false, message: error instanceof Error ? error.message : 'Community pack validation failed.' };
	}
}

export function getCommunityPacks() {
	const packs = load<CommunityPack[]>(StorageKeyBuilder.contentPacks(), []);
	return Array.isArray(packs) ? packs : [];
}

export function installCommunityPack(input: unknown): ValidationResult {
	const result = validateCommunityPack(input);
	if (!result.valid) return result;
	const packs = getCommunityPacks().filter((pack) => pack.id !== result.pack.id);
	const next = [...packs, result.pack];
	save(StorageKeyBuilder.contentPacks(), next);
	return { valid: true, pack: result.pack };
}

export function setCommunityPackEnabled(packId: string, enabled: boolean) {
	const next = getCommunityPacks().map((pack) => (pack.id === packId ? { ...pack, enabled } : pack));
	save(StorageKeyBuilder.contentPacks(), next);
}

export function removeCommunityPack(packId: string) {
	save(
		StorageKeyBuilder.contentPacks(),
		getCommunityPacks().filter((pack) => pack.id !== packId),
	);
}

export function getCommunitySectionKey(packId: string, sectionId: string) {
	return `community:${packId}:${sectionId}`;
}
