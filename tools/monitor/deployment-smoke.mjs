const baseUrl = String(process.env.DEPLOYMENT_URL || '')
	.trim()
	.replace(/\/$/, '');

if (!baseUrl) {
	console.log('Deployment smoke skipped: set DEPLOYMENT_URL to a resolvable deployed origin.');
	process.exit(0);
}

const routes = ['/rs3/tasks', '/rs3/gathering', '/rs3/timers', '/osrs/tasks', '/osrs/ironman', '/api/health'];
for (const route of routes) {
	const response = await fetch(`${baseUrl}${route}`, { redirect: 'follow' });
	if (!response.ok) throw new Error(`${route} returned HTTP ${response.status}`);
	if (route === '/api/health') {
		const payload = await response.json();
		if (payload?.status !== 'ok') throw new Error(`${route} did not return status=ok`);
		continue;
	}
	const html = await response.text();
	if (!html.includes('Dailyscape')) throw new Error(`${route} did not contain the Dailyscape document marker`);
}

console.log(`Deployment smoke passed for ${routes.length} routes at ${baseUrl}.`);
