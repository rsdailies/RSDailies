import { readable } from 'svelte/store';
import { type ClockDiagnostics, createClockDiagnostics } from './clock-diagnostics';

const diagnostics = createClockDiagnostics();

export const clockDiagnosticsStore = readable<ClockDiagnostics>(diagnostics.getLast(), (set) => {
	const interval = setInterval(() => set(diagnostics.observe()), 1000);
	return () => clearInterval(interval);
});
