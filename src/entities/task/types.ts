export type GameId = 'rs3' | 'osrs';

export interface TaskDetailLine {
	text: string;
	kind: 'location' | 'duration' | 'note' | 'profit';
}

export interface TaskRequirement {
	kind: 'quest' | 'diary' | 'skill' | 'item' | 'account' | 'points';
	label: string;
	note?: string;
}

export type AccountState =
	| 'available'
	| 'members'
	| 'unlock-required'
	| 'aura-required'
	| 'item-required'
	| 'clan-required'
	| 'quest-required';

export interface TrackerTask {
	id: string;
	name: string;
	wiki?: string;
	note?: string;
	reset?: string;
	group?: string;
	game?: GameId;
	sectionKey?: string;
	detailLines?: TaskDetailLine[];
	requirements?: TaskRequirement[];
	activityType?: 'reward' | 'maintenance' | 'route' | 'review';
	activityTier?: 'recommended' | 'optional' | 'situational';
	accountState?: AccountState;
	children?: TrackerTask[];
	childRows?: TrackerTask[];
	cooldownMinutes?: number;
	timerId?: string;
	cycleMinutes?: number;
	stages?: number;
	useHerbSetting?: boolean;
	timerCategory?: string;
	timerKind?: string;
}

export interface TrackerView {
	id: string;
	label: string;
}

interface TrackerSectionBase {
	id: string;
	label: string;
	game: GameId;
	contentVersion?: number;
	verifiedAt?: string;
	sourceUrls?: string[];
	displayOrder: number;
	resetFrequency: string;
	renderVariant?: string;
	shell?: {
		columns?: string[];
		showCountdown?: boolean;
		showResetButton?: boolean;
	};
	containerId?: string;
	tableId?: string;
	includedInAllMode?: boolean;
	supportsTaskNotifications?: boolean;
}

export type StandardTrackerSection = TrackerSectionBase & {
	renderVariant: 'standard' | 'parent-children';
	items: TrackerTask[];
	groups?: never;
};

export type GroupedTrackerSection = TrackerSectionBase & {
	renderVariant: 'grouped-sections';
	items: TrackerTask[];
	groups?: never;
};

export type TimerTrackerSection = TrackerSectionBase & {
	renderVariant: 'timer-groups';
	items: TrackerTask[];
	groups: TimerGroup[];
};

export type TrackerSection = StandardTrackerSection | GroupedTrackerSection | TimerTrackerSection;

export interface TrackerPage {
	id: string;
	title?: string;
	navLabel?: string;
	game: GameId;
	contentVersion?: number;
	verifiedAt?: string;
	sourceUrls?: string[];
	route: string;
	layout?: 'tracker' | 'overview';
	displayOrder: number;
	availableViews: TrackerView[];
	sections: string[];
}

export interface PinnedTask extends TrackerTask {
	sectionKey: string;
}

export interface TimerPlot {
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

export interface TimerDefinition {
	id: string;
	name: string;
	wiki?: string;
	note?: string;
	durationNote?: string;
	plots?: TimerPlot[];
	baseMinutes?: number;
	ticks?: number;
	cycleMinutes?: number;
	stages?: number;
	timerMinutes?: number;
	growthMinutes?: number;
	useHerbSetting?: boolean;
	timerCategory?: string;
	timerKind?: string;
	alertOnReady?: boolean;
	autoClearOnReady?: boolean;
	vanishOnStart?: boolean;
}

export interface TimerGroup {
	id: string;
	label?: string;
	name?: string;
	note?: string;
	plots?: TimerPlot[];
	timers?: TimerDefinition[];
}

export interface TaskGroup {
	id: string;
	name: string;
	tasks: TrackerTask[];
}
