import type {
	ContentSectionDto,
	ContentTaskDto,
	ContentTimerDto,
	ContentTimerGroupDto,
	ContentTimerPlotDto,
} from './content-dto.ts';
import type { TimerDefinition, TimerGroup, TimerPlot, TrackerSection, TrackerTask } from './types.ts';

function toTaskViewModel(task: ContentTaskDto): TrackerTask {
	return {
		...task,
		children: task.children?.map(toTaskViewModel),
		childRows: task.childRows?.map(toTaskViewModel),
	};
}

function toTimerPlotViewModel(plot: ContentTimerPlotDto): TimerPlot {
	return { ...plot };
}

function toTimerViewModel(timer: ContentTimerDto): TimerDefinition {
	return {
		...timer,
		plots: timer.plots?.map(toTimerPlotViewModel),
	};
}

function toTimerGroupViewModel(group: ContentTimerGroupDto): TimerGroup {
	return {
		...group,
		plots: group.plots?.map(toTimerPlotViewModel),
		timers: group.timers?.map(toTimerViewModel),
	};
}

/** Converts content DTOs into the stable tracker view model consumed by Svelte. */
export function toTrackerSectionViewModel(dto: ContentSectionDto): TrackerSection {
	const items = (dto.items || []).map(toTaskViewModel);
	const { groups: contentGroups, ...base } = {
		...dto,
		displayOrder: dto.displayOrder ?? 100,
		resetFrequency: dto.resetFrequency || 'daily',
		renderVariant: dto.renderVariant || 'standard',
		items,
	};

	if (base.renderVariant === 'timer-groups') {
		return {
			...base,
			renderVariant: 'timer-groups',
			groups: (contentGroups || []).map(toTimerGroupViewModel),
		};
	}

	if (base.renderVariant === 'grouped-sections') {
		return { ...base, renderVariant: 'grouped-sections' };
	}

	return {
		...base,
		renderVariant: base.renderVariant === 'parent-children' ? 'parent-children' : 'standard',
	};
}
