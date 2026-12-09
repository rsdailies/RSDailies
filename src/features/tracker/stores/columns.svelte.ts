import { StorageKeyBuilder } from '@shared/storage/keys-builder';
import { load, save } from '@shared/storage/storage-service';
import {
	type TableColumnPreset,
	normalizeTableColumnWidth,
	normalizeTablePresetName,
	orderTableColumns,
} from '@shared/ui/table-columns';

type VisibilityMap = Record<string, boolean>;
type SectionVisibilityMap = Record<string, VisibilityMap>;
type SectionOrderMap = Record<string, string[]>;
type WidthMap = Record<string, number>;
type SectionWidthMap = Record<string, WidthMap>;
type SectionPresetMap = Record<string, TableColumnPreset[]>;

function objectValue(value: unknown): VisibilityMap {
	if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
	return Object.entries(value).reduce<VisibilityMap>((result, [key, visible]) => {
		if (typeof visible === 'boolean') result[key] = visible;
		return result;
	}, {});
}

function arrayValue(value: unknown): string[] {
	if (!Array.isArray(value)) return [];
	return Array.from(
		new Set(value.filter((entry): entry is string => typeof entry === 'string' && entry.trim().length > 0)),
	);
}

function widthValue(value: unknown): WidthMap {
	if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
	return Object.entries(value).reduce<WidthMap>((result, [key, width]) => {
		if (typeof width === 'number' && Number.isFinite(width)) result[key] = width;
		return result;
	}, {});
}

function presetValue(value: unknown): TableColumnPreset[] {
	if (!Array.isArray(value)) return [];
	return value.flatMap((entry) => {
		if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return [];
		const candidate = entry as Partial<TableColumnPreset>;
		const name = normalizeTablePresetName(candidate.name);
		if (!name) return [];
		return [
			{
				name,
				order: arrayValue(candidate.order),
				visibility: objectValue(candidate.visibility),
				widths: widthValue(candidate.widths),
			},
		];
	});
}

export class ColumnVisibilityStore {
	private state = $state<SectionVisibilityMap>({});
	private orderState = $state<SectionOrderMap>({});
	private widthState = $state<SectionWidthMap>({});
	private presetState = $state<SectionPresetMap>({});

	get map() {
		return this.state;
	}

	load(sectionKey: string) {
		if (typeof window === 'undefined') return;
		this.state[sectionKey] = objectValue(load(StorageKeyBuilder.columnVisibility(sectionKey), {}));
		this.orderState[sectionKey] = arrayValue(load(StorageKeyBuilder.columnOrder(sectionKey), []));
		this.widthState[sectionKey] = widthValue(load(StorageKeyBuilder.columnWidths(sectionKey), {}));
		this.presetState[sectionKey] = presetValue(load(StorageKeyBuilder.columnPresets(sectionKey), []));
		this.state = { ...this.state };
		this.orderState = { ...this.orderState };
		this.widthState = { ...this.widthState };
		this.presetState = { ...this.presetState };
	}

	getOrderedColumns(sectionKey: string, availableColumns: string[]) {
		return orderTableColumns(this.orderState[sectionKey], availableColumns);
	}

	getVisibleColumns(sectionKey: string, availableColumns: string[]) {
		const visibility = this.state[sectionKey] || {};
		const ordered = this.getOrderedColumns(sectionKey, availableColumns);
		const visible = ordered.filter((column) => visibility[column] !== false);
		return visible.length > 0 ? visible : ordered.slice(0, 1);
	}

	getColumnWidth(sectionKey: string, column: string) {
		return this.widthState[sectionKey]?.[column] || normalizeTableColumnWidth(undefined, column);
	}

	getColumnStyle(sectionKey: string, column: string) {
		const width = this.widthState[sectionKey]?.[column];
		return width ? `width: ${normalizeTableColumnWidth(width, column)}px;` : '';
	}

	isVisible(sectionKey: string, column: string, availableColumns: string[]) {
		return this.getVisibleColumns(sectionKey, availableColumns).includes(column);
	}

	toggle(sectionKey: string, column: string, availableColumns: string[]) {
		if (!availableColumns.includes(column)) return;
		const current = this.getVisibleColumns(sectionKey, availableColumns);
		if (current.includes(column) && current.length === 1) return;

		const next = { ...(this.state[sectionKey] || {}) };
		next[column] = !current.includes(column);
		this.state[sectionKey] = next;
		this.state = { ...this.state };
		save(StorageKeyBuilder.columnVisibility(sectionKey), next);
	}

	move(sectionKey: string, column: string, direction: -1 | 1, availableColumns: string[]) {
		const ordered = this.getOrderedColumns(sectionKey, availableColumns);
		const index = ordered.indexOf(column);
		const nextIndex = index + direction;
		if (index < 0 || nextIndex < 0 || nextIndex >= ordered.length) return;
		[ordered[index], ordered[nextIndex]] = [ordered[nextIndex], ordered[index]];
		this.orderState[sectionKey] = ordered;
		this.orderState = { ...this.orderState };
		save(StorageKeyBuilder.columnOrder(sectionKey), ordered);
	}

	moveTo(sectionKey: string, column: string, targetColumn: string, availableColumns: string[]) {
		const ordered = this.getOrderedColumns(sectionKey, availableColumns);
		const fromIndex = ordered.indexOf(column);
		const targetIndex = ordered.indexOf(targetColumn);
		if (fromIndex < 0 || targetIndex < 0 || fromIndex === targetIndex) return;
		ordered.splice(fromIndex, 1);
		ordered.splice(targetIndex, 0, column);
		this.orderState[sectionKey] = ordered;
		this.orderState = { ...this.orderState };
		save(StorageKeyBuilder.columnOrder(sectionKey), ordered);
	}

	setWidth(sectionKey: string, column: string, width: number) {
		const next = {
			...(this.widthState[sectionKey] || {}),
			[column]: normalizeTableColumnWidth(width, column),
		};
		this.widthState[sectionKey] = next;
		this.widthState = { ...this.widthState };
		save(StorageKeyBuilder.columnWidths(sectionKey), next);
	}

	getPresets(sectionKey: string) {
		return this.presetState[sectionKey] || [];
	}

	savePreset(sectionKey: string, name: string, availableColumns: string[]) {
		const normalizedName = normalizeTablePresetName(name);
		if (!normalizedName) return false;
		const preset: TableColumnPreset = {
			name: normalizedName,
			order: this.getOrderedColumns(sectionKey, availableColumns),
			visibility: Object.fromEntries(
				availableColumns.map((column) => [
					column,
					this.getVisibleColumns(sectionKey, availableColumns).includes(column),
				]),
			),
			widths: { ...(this.widthState[sectionKey] || {}) },
		};
		const current = this.getPresets(sectionKey).filter((entry) => entry.name !== normalizedName);
		this.presetState[sectionKey] = [preset, ...current].slice(0, 8);
		this.presetState = { ...this.presetState };
		save(StorageKeyBuilder.columnPresets(sectionKey), this.presetState[sectionKey]);
		return true;
	}

	applyPreset(sectionKey: string, name: string, availableColumns: string[]) {
		const preset = this.getPresets(sectionKey).find((entry) => entry.name === name);
		if (!preset) return false;
		const nextOrder = orderTableColumns(preset.order, availableColumns);
		const nextVisibility = Object.fromEntries(
			availableColumns.map((column) => [column, preset.visibility[column] !== false]),
		);
		const nextWidths = widthValue(preset.widths);
		this.orderState = { ...this.orderState, [sectionKey]: nextOrder };
		this.state = { ...this.state, [sectionKey]: nextVisibility };
		this.widthState = { ...this.widthState, [sectionKey]: nextWidths };
		save(StorageKeyBuilder.columnOrder(sectionKey), nextOrder);
		save(StorageKeyBuilder.columnVisibility(sectionKey), nextVisibility);
		save(StorageKeyBuilder.columnWidths(sectionKey), nextWidths);
		return true;
	}

	deletePreset(sectionKey: string, name: string) {
		const next = this.getPresets(sectionKey).filter((entry) => entry.name !== name);
		this.presetState[sectionKey] = next;
		this.presetState = { ...this.presetState };
		save(StorageKeyBuilder.columnPresets(sectionKey), next);
	}

	reset(sectionKey: string) {
		delete this.state[sectionKey];
		delete this.orderState[sectionKey];
		delete this.widthState[sectionKey];
		this.state = { ...this.state };
		this.orderState = { ...this.orderState };
		this.widthState = { ...this.widthState };
		save(StorageKeyBuilder.columnVisibility(sectionKey), {});
		save(StorageKeyBuilder.columnOrder(sectionKey), []);
		save(StorageKeyBuilder.columnWidths(sectionKey), {});
	}
}
