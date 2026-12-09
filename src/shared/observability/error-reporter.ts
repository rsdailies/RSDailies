export type SafeErrorPayload = {
	name: string;
	message: string;
	stack?: string;
	source: string;
	route?: string;
	timestamp: string;
};

type ErrorReporterConfig = { endpoint?: string; maxReportsPerMinute?: number };

let reportCount = 0;
let reportWindowStartedAt = 0;

function redact(value: string, maxLength: number) {
	return value
		.replace(/https?:\/\/[^\s)]+/gi, '[url]')
		.replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi, '[email]')
		.replace(/\b[0-9a-f]{8}-[0-9a-f-]{27,}\b/gi, '[id]')
		.slice(0, maxLength);
}

function errorParts(error: unknown) {
	if (error instanceof Error) return { name: error.name, message: error.message, stack: error.stack };
	if (typeof error === 'string') return { name: 'Error', message: error };
	return { name: 'Error', message: 'Unknown client error' };
}

export function buildSafeErrorPayload(error: unknown, source = 'client', route = ''): SafeErrorPayload {
	const parts = errorParts(error);
	const payload: SafeErrorPayload = {
		name: redact(parts.name || 'Error', 80),
		message: redact(parts.message || 'Unknown client error', 500),
		source: redact(source, 80),
		timestamp: new Date().toISOString(),
	};
	if (parts.stack) payload.stack = redact(parts.stack, 2_000);
	if (route) payload.route = redact(route.split(/[?#]/)[0], 200);
	return payload;
}

function canReport(maxReportsPerMinute: number) {
	const now = Date.now();
	if (now - reportWindowStartedAt >= 60_000) {
		reportWindowStartedAt = now;
		reportCount = 0;
	}
	if (reportCount >= maxReportsPerMinute) return false;
	reportCount += 1;
	return true;
}

export async function reportClientError(error: unknown, config: ErrorReporterConfig = {}, source = 'client') {
	if (typeof window === 'undefined' || !config.endpoint) return false;
	const maxReportsPerMinute = Math.max(1, Math.min(20, config.maxReportsPerMinute || 5));
	if (!canReport(maxReportsPerMinute)) return false;

	let endpoint: URL;
	try {
		endpoint = new URL(config.endpoint, window.location.origin);
		if (!['http:', 'https:'].includes(endpoint.protocol)) return false;
	} catch {
		return false;
	}

	const payload = buildSafeErrorPayload(error, source, window.location.pathname);
	try {
		await fetch(endpoint, {
			method: 'POST',
			keepalive: true,
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(payload),
		});
		return true;
	} catch {
		return false;
	}
}

export function installGlobalErrorReporter(config: ErrorReporterConfig = {}) {
	if (typeof window === 'undefined' || !config.endpoint) return () => {};
	const onError = (event: ErrorEvent) => {
		void reportClientError(event.error || event.message, config, 'window-error');
	};
	const onRejection = (event: PromiseRejectionEvent) => {
		void reportClientError(event.reason, config, 'unhandled-rejection');
	};
	window.addEventListener('error', onError);
	window.addEventListener('unhandledrejection', onRejection);
	return () => {
		window.removeEventListener('error', onError);
		window.removeEventListener('unhandledrejection', onRejection);
	};
}
