import osrsDailySection from '../../content/games/osrs/sections/daily.json' with { type: 'json' };
import osrsIronmanSection from '../../content/games/osrs/sections/ironman.json' with { type: 'json' };
import osrsMonthlySection from '../../content/games/osrs/sections/monthly.json' with { type: 'json' };
import osrsTimersSection from '../../content/games/osrs/sections/timers.json' with { type: 'json' };
import osrsWeeklySection from '../../content/games/osrs/sections/weekly.json' with { type: 'json' };
import rs3ActivityMetadata from '../../content/games/rs3/activity-metadata.json' with { type: 'json' };
import rs3DailySection from '../../content/games/rs3/sections/daily.json' with { type: 'json' };
import gatheringSection from '../../content/games/rs3/sections/gathering.json' with { type: 'json' };
import rs3MonthlySection from '../../content/games/rs3/sections/monthly.json' with { type: 'json' };
import timersSection from '../../content/games/rs3/sections/timers.json' with { type: 'json' };
import rs3WeeklySection from '../../content/games/rs3/sections/weekly.json' with { type: 'json' };

import type { ContentSectionDto } from './content-dto.ts';
import type { TrackerSection, TrackerTask } from './types.ts';
import { toTrackerSectionViewModel } from './view-models.ts';

export function applyRs3ActivityMetadata(section: TrackerSection): TrackerSection {
	if (section.game !== 'rs3') return section;
	return {
		...section,
		items: (section.items || []).map((task) => {
			const metadata = (rs3ActivityMetadata as Record<string, Partial<TrackerTask>>)[task.id];
			if (!metadata) return task;
			return {
				...task,
				...metadata,
				requirements: metadata.requirements ?? task.requirements ?? [],
			};
		}),
	};
}

export const TRACKER_SECTIONS: TrackerSection[] = [
	toTrackerSectionViewModel(rs3DailySection as ContentSectionDto),
	toTrackerSectionViewModel(rs3WeeklySection as ContentSectionDto),
	toTrackerSectionViewModel(rs3MonthlySection as ContentSectionDto),
	toTrackerSectionViewModel(gatheringSection as ContentSectionDto),
	toTrackerSectionViewModel(timersSection as ContentSectionDto),
	toTrackerSectionViewModel(osrsDailySection as ContentSectionDto),
	toTrackerSectionViewModel(osrsWeeklySection as ContentSectionDto),
	toTrackerSectionViewModel(osrsMonthlySection as ContentSectionDto),
	toTrackerSectionViewModel(osrsTimersSection as ContentSectionDto),
	toTrackerSectionViewModel(osrsIronmanSection as ContentSectionDto),
].map(applyRs3ActivityMetadata);
