import type { AccountState, TaskDetailLine, TaskRequirement, TrackerTask } from './types.ts';

/** Shape owned by JSON/content collections before UI defaults and view-model mapping. */
export interface ContentTaskDto extends Omit<TrackerTask, 'children' | 'childRows'> {
	children?: ContentTaskDto[];
	childRows?: ContentTaskDto[];
}

export interface ContentTimerPlotDto {
	id: string;
	name: string;
	wiki?: string;
	note?: string;
	locationNote?: string;
	cycleMinutes?: number;
	stages?: number;
	useHerbSetting?: boolean;
	timerCategory?: string;
	timerKind?: string;
}

export interface ContentTimerDto {
	id: string;
	name: string;
	wiki?: string;
	note?: string;
	durationNote?: string;
	cycleMinutes?: number;
	stages?: number;
	timerMinutes?: number;
	growthMinutes?: number;
	useHerbSetting?: boolean;
	alertOnReady?: boolean;
	autoClearOnReady?: boolean;
	vanishOnStart?: boolean;
	timerKind?: string;
	timerCategory?: string;
	plots?: ContentTimerPlotDto[];
}

export interface ContentTimerGroupDto {
	id: string;
	label?: string;
	name?: string;
	note?: string;
	timers?: ContentTimerDto[];
	plots?: ContentTimerPlotDto[];
}

export interface ContentSectionDto {
	id: string;
	label: string;
	game: 'rs3' | 'osrs';
	contentVersion?: number;
	verifiedAt?: string;
	sourceUrls?: string[];
	displayOrder?: number;
	resetFrequency?: string;
	renderVariant?: 'standard' | 'grouped-sections' | 'parent-children' | 'timer-groups';
	containerId?: string;
	tableId?: string;
	includedInAllMode?: boolean;
	supportsTaskNotifications?: boolean;
	shell?: {
		columns?: string[];
		countdownId?: string;
		extraTableClasses?: string[];
		showAddButton?: boolean;
		showResetButton?: boolean;
		showCountdown?: boolean;
	};
	items?: ContentTaskDto[];
	groups?: ContentTimerGroupDto[];
}

export type ContentMetadata = {
	activityType?: TrackerTask['activityType'];
	activityTier?: TrackerTask['activityTier'];
	accountState?: AccountState;
	requirements?: TaskRequirement[];
	detailLines?: TaskDetailLine[];
};
