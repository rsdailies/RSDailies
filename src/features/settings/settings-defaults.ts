import { APP_DEFAULT_WEBHOOK_MESSAGE } from '../../shared/app-meta.js';

export type DensityMode = 'compact' | 'comfortable';
export type ResetTimezone = 'UTC' | 'local';

export interface ProfilePreferences {
	splitDailyTables: boolean;
	splitWeeklyTables: boolean;
	showCompletedTasks: boolean;
	densityMode: DensityMode;
	resetTimezone: ResetTimezone;
	herbTicks: 3 | 4;
	growthOffsetMinutes: number;
	browserNotif: boolean;
	webhookUrl: string;
	webhookUserId: string;
	webhookMessageTemplate: string;
	overviewVisible: boolean;
}

export const settingsDefaults: ProfilePreferences = {
	splitDailyTables: true,
	splitWeeklyTables: true,
	showCompletedTasks: false,
	densityMode: 'compact' as DensityMode,
	resetTimezone: 'UTC' as ResetTimezone,
	herbTicks: 4 as 3 | 4,
	growthOffsetMinutes: 0,
	browserNotif: false,
	webhookUrl: '',
	webhookUserId: '',
	webhookMessageTemplate: APP_DEFAULT_WEBHOOK_MESSAGE,
	overviewVisible: true,
};

export type Settings = ProfilePreferences;

export default settingsDefaults;
