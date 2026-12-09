import { STORAGE_EVENT_NAME } from '../../shared/storage/namespace.ts';
import type { Settings } from './settings-defaults.ts';
import { getSettings, saveSettings } from './settings-service.ts';

class SettingsStore {
	private state = $state<Settings>(getSettings());

	constructor() {
		if (typeof window !== 'undefined') {
			window.addEventListener(STORAGE_EVENT_NAME, this.handleStorageEvent);
			window.addEventListener('storage', this.handleStorageEvent);
		}
	}

	private handleStorageEvent = () => {
		this.reload();
		if (typeof document !== 'undefined') document.documentElement.dataset.density = this.state.densityMode;
	};

	get value() {
		return this.state;
	}

	reload() {
		this.state = getSettings();
		return this.state;
	}

	save(nextSettings: Partial<Settings>) {
		this.state = saveSettings({ ...this.state, ...nextSettings });
		return this.state;
	}
}

export const settingsStore = new SettingsStore();
