import { StorageKeyBuilder } from '../../shared/storage/keys-builder.ts';
import { type LoadFn, type SaveFn, reader, writer } from './reset-internals.ts';

export type ResetHistoryEntry = {
	at: number;
	timezone: 'UTC' | 'local';
	frequencies: string[];
};

const MAX_HISTORY_ENTRIES = 20;

export function recordResetHistory(entry: ResetHistoryEntry, { load, save }: { load?: LoadFn; save?: SaveFn }) {
	const read = reader(load);
	const write = writer(save);
	const current = read<ResetHistoryEntry[]>(StorageKeyBuilder.resetHistory(), []);
	const history = Array.isArray(current) ? current : [];
	write(StorageKeyBuilder.resetHistory(), [entry, ...history].slice(0, MAX_HISTORY_ENTRIES));
}

export function getResetHistory({ load }: { load?: LoadFn } = {}) {
	const history = reader(load)(StorageKeyBuilder.resetHistory(), []);
	return Array.isArray(history) ? history.slice(0, MAX_HISTORY_ENTRIES) : [];
}
