export type TableColumnId =
	| 'activity_col_name'
	| 'activity_col_notes'
	| 'activity_col_status'
	| 'penguin_col_name'
	| 'penguin_col_points'
	| 'penguin_col_notes'
	| 'penguin_col_warning'
	| 'penguin_col_status'
	| (string & {});

export type TableColumnDefinition = {
	id: TableColumnId;
	label: string;
};

export type TableColumnPreset = {
	name: string;
	order: string[];
	visibility: Record<string, boolean>;
	widths: Record<string, number>;
};

export const TABLE_COLUMN_WIDTHS: Record<string, number> = {
	activity_col_name: 280,
	activity_col_notes: 0,
	activity_col_status: 52,
	penguin_col_name: 280,
	penguin_col_points: 90,
	penguin_col_notes: 220,
	penguin_col_warning: 220,
	penguin_col_status: 52,
};

export const TABLE_COLUMNS: TableColumnDefinition[] = [
	{ id: 'activity_col_name', label: 'Activity' },
	{ id: 'activity_col_notes', label: 'Details' },
	{ id: 'activity_col_status', label: 'Status' },
	{ id: 'penguin_col_name', label: 'Penguin' },
	{ id: 'penguin_col_points', label: 'Points' },
	{ id: 'penguin_col_notes', label: 'Location' },
	{ id: 'penguin_col_warning', label: 'Requirements' },
	{ id: 'penguin_col_status', label: 'Status' },
];

const labels = new Map(TABLE_COLUMNS.map((column) => [column.id, column.label]));

export function getTableColumnLabel(columnId: string) {
	return labels.get(columnId) || columnId.replace(/^\w+_col_/, '').replaceAll('_', ' ');
}

export function normalizeTableColumns(columns: unknown, fallback: string[]) {
	const values = Array.isArray(columns)
		? columns.filter((value): value is string => typeof value === 'string' && value.trim().length > 0)
		: [];
	return values.length > 0 ? Array.from(new Set(values)) : [...fallback];
}

export function orderTableColumns(savedOrder: unknown, availableColumns: string[]) {
	const available = Array.from(new Set(availableColumns));
	const saved = normalizeTableColumns(savedOrder, []).filter((column) => available.includes(column));
	return [...saved, ...available.filter((column) => !saved.includes(column))];
}

export function normalizeTableColumnWidth(value: unknown, columnId: string) {
	const fallback = TABLE_COLUMN_WIDTHS[columnId] || 180;
	const width = Number(value);
	if (!Number.isFinite(width) || width <= 0) return fallback;
	return Math.min(640, Math.max(64, Math.round(width)));
}

export function normalizeTablePresetName(value: unknown) {
	return String(value || '')
		.trim()
		.replace(/\s+/g, ' ')
		.slice(0, 40);
}
