export type CsvCell = string | number | boolean | null | undefined;
export type CsvRow = readonly CsvCell[];

function escapeCell(value: CsvCell) {
	const text = value === null || value === undefined ? '' : String(value);
	return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function serializeCsv(rows: readonly CsvRow[]) {
	return rows.map((row) => row.map(escapeCell).join(',')).join('\r\n');
}

export function downloadCsv(filename: string, rows: readonly CsvRow[]) {
	if (typeof window === 'undefined' || typeof document === 'undefined') return false;
	const safeFilename = filename.replace(/[^a-z0-9._-]+/gi, '-');
	const blob = new Blob([`\uFEFF${serializeCsv(rows)}`], { type: 'text/csv;charset=utf-8' });
	const url = URL.createObjectURL(blob);
	const anchor = document.createElement('a');
	anchor.href = url;
	anchor.download = safeFilename || 'dailyscape-export.csv';
	anchor.click();
	window.setTimeout(() => URL.revokeObjectURL(url), 0);
	return true;
}
