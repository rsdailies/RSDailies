import type { TaskDetailLine, TaskGroup, TrackerSection, TrackerTask } from '@entities/task/types';
import { getSettings } from '../../settings/settings-service.ts';
import { getTimerPlotTaskId } from '../../timers/services/timer-ids.ts';
import { getTimerMinutes } from '../../timers/services/timer-math.ts';

function formatMinutes(minutes: number) {
	if (!Number.isFinite(minutes) || minutes <= 0) return '';
	if (minutes < 60) return `${minutes} min`;
	const hours = Math.floor(minutes / 60);
	const rest = minutes % 60;
	return rest ? `${hours}h ${rest}m` : `${hours}h`;
}

function buildTimerDetailLines(task: TrackerTask): TaskDetailLine[] {
	const minutes = getTimerMinutes(task, getSettings()) || 0;
	const detailLines: TaskDetailLine[] = [];

	if (minutes > 0) {
		detailLines.push({
			kind: 'duration',
			text: `Growth: ${formatMinutes(minutes)}`,
		});
	}

	return detailLines;
}

function mapTimerGroupTasks(section: TrackerSection) {
	return (section.groups || []).map((group) => ({
		id: `timer-group-${group.id}`,
		name: group.label || group.name || group.id,
		tasks: (group.plots || []).map(
			(plot) =>
				({
					id: getTimerPlotTaskId(plot.id),
					name: plot.name,
					wiki: plot.wiki,
					note: plot.locationNote || plot.note || '',
					detailLines: [
						...buildTimerDetailLines({
							...plot,
							note: plot.locationNote || plot.note || '',
						}),
						...(group.note ? [{ kind: 'note', text: group.note } satisfies TaskDetailLine] : []),
					],
					cooldownMinutes: getTimerMinutes(plot, getSettings()),
					timerId: plot.id,
					cycleMinutes: plot.cycleMinutes,
					stages: plot.stages,
					useHerbSetting: plot.useHerbSetting,
					timerCategory: plot.timerCategory,
					timerKind: plot.timerKind,
				}) satisfies TrackerTask,
		),
	})) satisfies TaskGroup[];
}

type SectionGroupOptions = {
	splitDailyTables?: boolean;
	splitWeeklyTables?: boolean;
};

export function buildSectionTaskGroups(
	section: TrackerSection,
	tasks: TrackerTask[] = [],
	options: SectionGroupOptions = {},
) {
	if (section.renderVariant === 'timer-groups') {
		return mapTimerGroupTasks(section);
	}

	if (section.renderVariant === 'grouped-sections' || section.id === 'gathering') {
		const dailies = tasks.filter((task) => task.reset === 'daily');
		const weeklies = tasks.filter((task) => task.reset === 'weekly');
		const splitDaily = options.splitDailyTables !== false;
		const splitWeekly = options.splitWeeklyTables !== false;
		const groups = [];
		const unsplitTasks: TrackerTask[] = [];

		if (dailies.length > 0) {
			if (splitDaily) groups.push({ id: `${section.id}-daily`, name: 'Daily', tasks: dailies });
			else unsplitTasks.push(...dailies);
		}
		if (weeklies.length > 0) {
			if (splitWeekly) groups.push({ id: `${section.id}-weekly`, name: 'Weekly', tasks: weeklies });
			else unsplitTasks.push(...weeklies);
		}
		if (unsplitTasks.length > 0) groups.unshift({ id: `${section.id}-combined`, name: '', tasks: unsplitTasks });

		return groups;
	}

	return [{ id: 'default', name: '', tasks }];
}
