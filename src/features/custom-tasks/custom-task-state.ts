import { StorageKeyBuilder } from '../../shared/storage/keys-builder.ts';
import * as StorageService from '../../shared/storage/storage-service.ts';

export interface CustomTask {
	id: string;
	name: string;
	note?: string;
	wiki?: string;
	reset: 'daily' | 'weekly' | 'monthly' | 'timer';
	game: 'rs3' | 'osrs';
	alertDaysBeforeReset?: number;
	cooldownMinutes?: number;
}

export const CUSTOM_TASKS_CHANGED_EVENT = 'dailyscape:custom-tasks-changed';
function uuid() {
	return typeof crypto !== 'undefined' && 'randomUUID' in crypto
		? crypto.randomUUID()
		: `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
function sanitizeTask(task: Partial<CustomTask>): CustomTask | null {
	const name = String(task.name || '').trim();
	if (!name) return null;
	return {
		id: String(task.id || `custom-${uuid()}`),
		name,
		note: String(task.note || '').trim(),
		wiki: String(task.wiki || '').trim(),
		reset: task.reset === 'weekly' || task.reset === 'monthly' || task.reset === 'timer' ? task.reset : 'daily',
		game: task.game === 'osrs' ? 'osrs' : 'rs3',
		alertDaysBeforeReset: Number.isFinite(task.alertDaysBeforeReset)
			? Math.max(0, Number(task.alertDaysBeforeReset))
			: 0,
		...(Number.isFinite(task.cooldownMinutes) && Number(task.cooldownMinutes) > 0
			? { cooldownMinutes: Number(task.cooldownMinutes) }
			: {}),
	};
}
export function getCustomTasks(game: string | null = null) {
	const tasks = StorageService.load<CustomTask[]>(StorageKeyBuilder.customTasks(), []);
	const list = Array.isArray(tasks) ? tasks.filter(Boolean) : [];
	return game ? list.filter((task) => task.game === game) : list;
}
export function saveCustomTasks(tasks: CustomTask[]) {
	StorageService.save(StorageKeyBuilder.customTasks(), tasks);
	if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(CUSTOM_TASKS_CHANGED_EVENT));
	return tasks;
}
export function upsertCustomTask(task: Partial<CustomTask>) {
	const nextTask = sanitizeTask(task);
	if (!nextTask) return getCustomTasks();
	const tasks = getCustomTasks();
	const index = tasks.findIndex((entry) => entry.id === nextTask.id);
	if (index >= 0) tasks[index] = nextTask;
	else tasks.push(nextTask);
	return saveCustomTasks(tasks);
}
export function removeCustomTask(taskId: string) {
	return saveCustomTasks(getCustomTasks().filter((task) => task.id !== taskId));
}
