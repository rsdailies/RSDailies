import { expect, test } from '@playwright/test';

const routes = ['/rs3/tasks', '/rs3/gathering', '/rs3/timers', '/osrs/tasks', '/osrs/ironman'];

function visibleInteractiveSummary() {
	return [...document.querySelectorAll('button, a, input, textarea, select, summary')]
		.filter((element) => {
			const rect = element.getBoundingClientRect();
			const styles = getComputedStyle(element);
			return rect.width > 0 && rect.height > 0 && styles.display !== 'none' && styles.visibility !== 'hidden';
		})
		.map((element) => {
			const id = element.id;
			const labelledBy = element.getAttribute('aria-labelledby');
			const labelledText = labelledBy
				? labelledBy
						.split(/\s+/)
						.map((labelId) => document.getElementById(labelId)?.textContent || '')
						.join(' ')
				: '';
			const label = id ? document.querySelector(`label[for="${CSS.escape(id)}"]`)?.textContent || '' : '';
			const name =
				element.getAttribute('aria-label') ||
				labelledText ||
				label ||
				element.getAttribute('title') ||
				element.textContent ||
				'';
			return {
				tag: element.tagName.toLowerCase(),
				name: name.replace(/\s+/g, ' ').trim(),
				href: element instanceof HTMLAnchorElement ? element.getAttribute('href') || '' : '',
				id,
			};
		});
}

for (const route of routes) {
	test(`control audit: ${route} has named, targetable interactive surfaces`, async ({ page }) => {
		await page.goto(route);
		await expect(page.locator('#dashboard-root')).toHaveAttribute('data-hydration-status', 'ready');

		await page.locator('.ds-insights-drawer > summary').click();
		await page.locator('.ds-extensions-drawer > summary').click();
		await page.locator('.ds-command-guide').locator('summary').click();

		const summary = await page.evaluate(visibleInteractiveSummary);
		const unnamed = summary.filter((entry) => !entry.name);
		const untargetedLinks = summary.filter((entry) => entry.tag === 'a' && (!entry.href || entry.href === '#'));

		expect(unnamed, `unnamed interactive elements on ${route}`).toEqual([]);
		expect(untargetedLinks, `untargeted links on ${route}`).toEqual([]);
		await expect(page.getByText('How to use this page')).toBeVisible();
		await expect(page.locator('.community-packs-panel')).toBeVisible();
		await expect(page.locator('.custom-tasks-panel')).toBeVisible();
	});
}

test('control audit: pointer controls meet the 24px minimum target size', async ({ page }) => {
	for (const route of routes) {
		await page.goto(route);
		await expect(page.locator('#dashboard-root')).toHaveAttribute('data-hydration-status', 'ready');
		const undersized = await page.evaluate(() =>
			[...document.querySelectorAll('button, summary, select, input[type="checkbox"], input[type="radio"]')]
				.filter((element) => {
					const rect = element.getBoundingClientRect();
					const styles = getComputedStyle(element);
					return rect.width > 0 && rect.height > 0 && styles.display !== 'none' && styles.visibility !== 'hidden';
				})
				.map((element) => {
					const rect = element.getBoundingClientRect();
					return {
						name: element.getAttribute('aria-label') || element.textContent?.trim().replace(/\s+/g, ' ') || element.id,
						width: Math.round(rect.width * 100) / 100,
						height: Math.round(rect.height * 100) / 100,
					};
				})
				.filter(({ width, height }) => width < 24 || height < 24),
		);
		expect(undersized, `${route} has pointer controls below 24px`).toEqual([]);
	}
});

test('control audit: visible icon-only buttons expose a tooltip', async ({ page }) => {
	for (const route of routes) {
		await page.goto(route);
		await expect(page.locator('#dashboard-root')).toHaveAttribute('data-hydration-status', 'ready');
		const missingTooltips = await page.evaluate(() =>
			[...document.querySelectorAll('button')]
				.filter((element) => {
					const rect = element.getBoundingClientRect();
					const styles = getComputedStyle(element);
					if (rect.width <= 0 || rect.height <= 0 || styles.display === 'none' || styles.visibility === 'hidden')
						return false;
					const text = (element.textContent || '').replace(/\s+/g, '').trim();
					return !/[A-Za-z0-9]/.test(text);
				})
				.filter((element) => !(element.getAttribute('title') || '').trim())
				.map((element) => element.getAttribute('aria-label') || element.textContent?.trim() || element.outerHTML),
		);
		expect(missingTooltips, `${route} has visible icon-only buttons without tooltips`).toEqual([]);
	}
});

test('control audit: every semantic toggle exposes its current state', async ({ page }) => {
	for (const route of routes) {
		await page.goto(route);
		await expect(page.locator('#dashboard-root')).toHaveAttribute('data-hydration-status', 'ready');
		const issues = await page.evaluate(() => {
			const problems = [];
			for (const element of document.querySelectorAll('button[aria-expanded], button[aria-pressed]')) {
				for (const attribute of ['aria-expanded', 'aria-pressed']) {
					if (element.hasAttribute(attribute) && !['true', 'false'].includes(element.getAttribute(attribute) || '')) {
						problems.push(`${element.tagName.toLowerCase()} has invalid ${attribute}`);
					}
				}
			}
			for (const element of document.querySelectorAll('input[type="checkbox"], input[type="radio"]')) {
				if (typeof element.checked !== 'boolean')
					problems.push(`${element.id || element.outerHTML} has no checked state`);
			}
			for (const element of document.querySelectorAll('details')) {
				if (!element.querySelector(':scope > summary')) problems.push('details has no summary toggle');
				if (typeof element.open !== 'boolean') problems.push('details has no open state');
			}
			return problems;
		});
		expect(issues, `${route} has toggles without a current state`).toEqual([]);
	}
});

test('control audit: disabled preset save explains how to enable it', async ({ page }) => {
	await page.goto('/rs3/tasks');
	await page.getByRole('button', { name: 'Choose visible columns' }).first().click();
	const presetName = page.getByLabel('Save layout preset');
	const save = page.getByRole('button', { name: 'Save', exact: true });
	await expect(save).toBeDisabled();
	await expect(save).toHaveAttribute('title', 'Enter a preset name before saving');
	await presetName.fill('Novice layout');
	await expect(save).toBeEnabled();
});

test('control audit: modal focus remains inside the owning dialog', async ({ page }) => {
	await page.goto('/rs3/tasks');
	const trigger = page.getByRole('button', { name: 'Import / Export' });
	await trigger.click();
	const dialog = page.getByRole('dialog', { name: 'Import / Export' });
	await expect(dialog).toBeVisible();
	await expect(page.locator('#token-modal .ds-modal-close')).toBeFocused();

	await page.keyboard.press('Shift+Tab');
	await expect(dialog).toContainText('Transfer your tracker state between devices.');
	await expect(dialog.evaluate((element) => element.contains(document.activeElement))).resolves.toBe(true);

	for (let index = 0; index < 8; index += 1) await page.keyboard.press('Tab');
	const focusInsideDialog = await dialog.evaluate((element) => element.contains(document.activeElement));
	expect(focusInsideDialog).toBe(true);

	await page.keyboard.press('Escape');
	await expect(dialog).toBeHidden();
	await expect(trigger).toBeFocused();
});

test('control audit: dashboard widget menu exposes reversible actions', async ({ page }) => {
	await page.goto('/osrs/tasks');
	await expect(page.locator('#dashboard-root')).toHaveAttribute('data-hydration-status', 'ready');
	await page.locator('.ds-insights-drawer > summary').click();

	const center = page.locator('.ds-command-center');
	await center.getByRole('button', { name: 'Customize dashboard widgets' }).click();
	const menu = page.getByRole('dialog', { name: 'Dashboard widgets' });
	await expect(menu).toBeVisible();
	await expect(menu.getByRole('checkbox', { name: 'Next best route' })).toBeVisible();
	await expect(menu.getByRole('checkbox', { name: 'Stage requirements' })).toBeVisible();
	await expect(menu.getByRole('button', { name: 'Reset dashboard layout' })).toBeVisible();
	await expect(menu.getByLabel('Workspace preset')).toHaveValue('command');
	await menu.getByLabel('Workspace preset').selectOption('market');
	await expect(menu.getByRole('checkbox', { name: 'Market intelligence (advanced)' })).toBeChecked();
	await menu.getByLabel('Workspace preset').selectOption('minimal');
	await expect(menu.getByRole('checkbox', { name: 'Stage requirements' })).not.toBeChecked();
	await menu.getByRole('button', { name: 'Reset dashboard layout' }).click();

	await page.keyboard.press('Escape');
	await expect(menu).toBeHidden();
});

test('control audit: dashboard route data stays scoped to the current page', async ({ page }) => {
	await page.goto('/rs3/gathering');
	await expect(page.locator('#dashboard-root')).toHaveAttribute('data-hydration-status', 'ready');
	await page.locator('.ds-insights-drawer > summary').click();

	const routeItems = page.locator('.ds-route-card .ds-route-item');
	await expect(routeItems).toHaveCount(6);
	const sectionIds = await routeItems.evaluateAll((items) => items.map((item) => item.getAttribute('data-section-id')));
	expect(sectionIds).toEqual(Array(6).fill('gathering'));
	await expect(routeItems.first()).toHaveAttribute('data-task-state', 'Open');
	await expect(routeItems.filter({ hasText: 'min loop' }).first()).toBeVisible();
});

test('control audit: More Resources is game-specific, safe, and closes cleanly', async ({ page }) => {
	for (const [route, expectedLabel, expectedWiki] of [
		['/rs3/tasks', 'RS3 resources', 'RuneScape Wiki'],
		['/osrs/tasks', 'OSRS resources', 'Old School RuneScape Wiki'],
	]) {
		await page.goto(route);
		await expect(page.locator('#dashboard-root')).toHaveAttribute('data-hydration-status', 'ready');
		const trigger = page.getByRole('button', { name: 'More Resources' });
		for (const navigationTrigger of [
			page.getByRole('button', { name: 'More Resources' }),
			page.getByRole('button', { name: /Profiles/i }),
			page.getByRole('button', { name: 'Settings' }),
			page.locator('#main-nav-toggle'),
		]) {
			await expect(navigationTrigger).toHaveAttribute('aria-expanded', 'false');
			await expect(navigationTrigger).toHaveAttribute('aria-controls', /.+/);
		}
		await trigger.click();

		const menu = page.locator('#resources-control');
		await expect(menu).toHaveRole('menu');
		await expect(menu).toHaveAttribute('aria-labelledby', 'resources-button');
		await expect(menu.getByText(expectedLabel, { exact: true })).toBeVisible();
		await expect(menu.getByRole('menuitem').first()).toBeFocused();
		await page.keyboard.press('ArrowDown');
		await expect(menu.getByRole('menuitem').nth(1)).toBeFocused();
		const wiki = menu.locator('a', { hasText: expectedWiki });
		await expect(wiki).toHaveAttribute('target', '_blank');
		await expect(wiki).toHaveAttribute('rel', /noopener/);

		await page.keyboard.press('Escape');
		await expect(menu).toBeHidden();
		await expect(trigger).toBeFocused();
		await expect(trigger).toHaveAttribute('aria-expanded', 'false');

		await trigger.click();
		await menu.locator('a', { hasText: expectedWiki }).click({ noWaitAfter: true });
		await expect(menu).toBeHidden();
	}
});

test('control audit: dashboard visuals expose honest source and freshness labels', async ({ page }) => {
	const now = Date.now();
	await page.route('**/api/market/osrs/*', async (route) => {
		const itemId = new URL(route.request().url()).pathname.split('/').at(-1) || '4151';
		const itemName = itemId === '11832' ? 'Rune platebody' : 'Abyssal whip';
		await route.fulfill({
			status: 200,
			contentType: 'application/json',
			body: JSON.stringify({
				game: 'osrs',
				adapterId: 'osrs-ge',
				status: 'available',
				sourceLabel: 'GrandExchange.com',
				reason: 'Timestamped market quote loaded.',
				asOf: now,
				sourceUrl: 'https://grandexchange.com/developers',
				quote: {
					itemId,
					itemName,
					game: 'osrs',
					price: 100,
					priceBasis: 'high-low-midpoint',
					highPrice: 110,
					lowPrice: 90,
					currency: 'gp',
					quotedAt: now,
					updatedAt: now,
				},
				history: [
					{ at: now - 3_600_000, price: 95, highPrice: 100, lowPrice: 90, volume: 10 },
					{ at: now, price: 100, highPrice: 110, lowPrice: 90, volume: 12 },
				],
			}),
		});
	});
	await page.goto('/osrs/tasks');
	await expect(page.locator('#dashboard-root')).toHaveAttribute('data-hydration-status', 'ready');
	await page.locator('.ds-insights-drawer > summary').click();

	const center = page.locator('.ds-command-center');
	const sparklineSource = center.locator('.ds-sparkline-group .ds-source-badge');
	await expect(sparklineSource).toHaveAttribute('aria-label', /^Live snapshot, as of /);
	await expect(center.locator('.ds-sparkline svg')).toHaveAttribute('aria-label', /Current activity snapshot/);

	await center.getByRole('button', { name: 'Customize dashboard widgets' }).click();
	const menu = page.getByRole('dialog', { name: 'Dashboard widgets' });
	await menu.getByRole('checkbox', { name: 'Reset horizon (advanced)' }).check();
	await menu.getByRole('checkbox', { name: 'Run flow (advanced)' }).check();
	await menu.getByRole('checkbox', { name: 'Activity analytics (advanced)' }).check();
	await menu.getByRole('checkbox', { name: 'Market intelligence (advanced)' }).check();

	await expect(center.getByRole('heading', { name: 'Reset horizon' })).toBeVisible();
	await expect(center.getByRole('heading', { name: 'Run flow' })).toBeVisible();
	await expect(center.getByRole('heading', { name: 'Activity analytics' })).toBeVisible();
	await expect(center.getByRole('heading', { name: 'Market intelligence' })).toBeVisible();
	const horizon = center.locator('.ds-horizon-widget');
	await horizon.getByText('View clock data table', { exact: true }).click();
	await expect(horizon.locator('#reset-horizon-data-table')).toBeVisible();
	await expect(horizon.locator('#reset-horizon-data-table')).toContainText('Reset horizon data');
	const [horizonDownload] = await Promise.all([
		page.waitForEvent('download'),
		horizon.getByRole('button', { name: 'Export reset horizon data as CSV' }).click(),
	]);
	expect(horizonDownload.suggestedFilename()).toBe('dailyscape-reset-horizon.csv');
	const routeGraph = center.locator('.ds-route-graph-widget');
	await routeGraph.getByText('View route data table', { exact: true }).click();
	await expect(routeGraph.locator('#route-graph-data-table')).toBeVisible();
	await expect(routeGraph.locator('#route-graph-data-table')).toContainText('Requirements');
	const [routeDownload] = await Promise.all([
		page.waitForEvent('download'),
		routeGraph.getByRole('button', { name: 'Export run flow data as CSV' }).click(),
	]);
	expect(routeDownload.suggestedFilename()).toBe('dailyscape-run-flow.csv');
	await expect(center.locator('.ds-horizon-widget .ds-horizon-meta .ds-source-badge')).toHaveAttribute(
		'aria-label',
		/^Live snapshot, as of /,
	);
	await expect(center.locator('.ds-route-graph-widget .ds-route-graph-header .ds-source-badge')).toHaveAttribute(
		'aria-label',
		/^Live snapshot, as of /,
	);
	const analytics = center.locator('.ds-analytics-widget');
	await expect(analytics.getByText('No local activity history in this window.')).toBeVisible();
	await expect(analytics.getByRole('heading', { name: 'Signal review' })).toBeVisible();
	await expect(analytics.getByText('No active anomaly signals')).toBeVisible();
	await expect(analytics.getByRole('button', { name: 'Show the last 7 days' })).toBeVisible();
	await analytics.getByRole('button', { name: 'Show the last 7 days' }).click();
	await expect(analytics.getByText('7-day window', { exact: true })).toBeVisible();
	await center
		.getByRole('button', { name: /Mark complete:/ })
		.first()
		.click();
	await expect(analytics.getByRole('heading', { name: 'Completed activity by day' })).toBeVisible();
	await expect(analytics.locator('.ds-source-badge').first()).toHaveAttribute('aria-label', /^Local history, as of /);
	await analytics.getByText('View daily data table', { exact: true }).click();
	await expect(analytics.getByRole('table', { name: /local activity history/ })).toBeVisible();
	const market = center.locator('.ds-market-widget');
	await expect(market.getByText('OSRS · Abyssal whip', { exact: true })).toBeVisible();
	await expect(market.getByRole('heading', { name: '7-day price movement' })).toBeVisible();
	await expect(market.getByText(/Units: GP per item/)).toBeVisible();
	await expect(market.locator('.ds-source-badge')).toHaveAttribute('aria-label', /^External feed, as of /);
	await expect(market.getByText(/Prices are in GP/)).toBeVisible();
	const [marketDownload] = await Promise.all([
		page.waitForEvent('download'),
		market.getByRole('button', { name: 'Export market price data as CSV' }).click(),
	]);
	expect(marketDownload.suggestedFilename()).toBe('dailyscape-osrs-market-4151.csv');
	await expect(market.getByText(/default Abyssal whip view is not saved yet/)).toBeVisible();
	await market.getByLabel('Add by GE item ID').fill('11832');
	await market.getByRole('button', { name: 'Add item' }).click();
	await expect(market.getByText(/Added item 11832 to this profile's watchlist/)).toBeVisible();
	await expect(market.getByText('GE ID 11832')).toBeVisible();
	await market.getByText(/Set a price threshold for Rune platebody/).click();
	await market.getByRole('spinbutton', { name: 'GP' }).fill('750000');
	await market.getByRole('button', { name: 'Save threshold' }).click();
	await expect(market.getByText('Threshold saved locally. Delivery is not enabled.')).toBeVisible();
});

test('control audit: profile and settings controls expose novice-safe labels', async ({ page }) => {
	await page.goto('/rs3/tasks');
	await expect(page.locator('#dashboard-root')).toHaveAttribute('data-hydration-status', 'ready');

	await page.getByRole('button', { name: /Profiles/i }).click();
	await expect(page.getByLabel('New profile name')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Create profile' })).toBeVisible();
	await page.keyboard.press('Escape');

	await page.getByRole('button', { name: 'Settings' }).click();
	await expect(page.getByLabel('Split Dailies')).toBeVisible();
	await expect(page.getByLabel('Reset timezone')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Save' })).toBeVisible();
});

test('control audit: settings save prevents duplicate submission while permission is pending', async ({ page }) => {
	await page.goto('/rs3/tasks');
	await page.getByRole('button', { name: 'Settings' }).click();
	await page.evaluate(() => {
		Object.defineProperty(window, 'Notification', {
			configurable: true,
			value: {
				permission: 'default',
				requestPermission: () => new Promise(() => {}),
			},
		});
	});
	await page.getByLabel('Enable browser notifications').check();
	const save = page.locator('#save-settings-button');
	await save.click();
	await expect(save).toBeDisabled();
	await expect(save).toHaveText('Saving…');
	await expect(page.getByRole('status')).toHaveText('Saving…');
});

test('control audit: profile deletion is reversible until explicitly confirmed', async ({ page }) => {
	await page.goto('/rs3/tasks');
	await expect(page.locator('#dashboard-root')).toHaveAttribute('data-hydration-status', 'ready');

	const profileName = 'audit-profile';
	const profileTrigger = page.getByRole('button', { name: /Profiles/i });
	await profileTrigger.click();
	await expect(profileTrigger).toHaveAttribute('aria-haspopup', 'dialog');
	await page.getByLabel('New profile name').fill('unsafe:name');
	await page.getByRole('button', { name: 'Create profile' }).click();
	await expect(page.getByRole('alert')).toContainText('without a colon');
	await page.getByLabel('New profile name').fill(profileName);
	await page.getByRole('button', { name: 'Create profile' }).click();
	await profileTrigger.click();

	const profileButton = page.getByRole('button', { name: profileName, exact: true });
	await expect(profileButton).toHaveAttribute('aria-pressed', 'true');
	const deleteButton = page.getByRole('button', { name: `Delete ${profileName} profile` });
	await deleteButton.click();

	const dialog = page.getByRole('dialog', { name: 'Delete profile' });
	await expect(dialog).toBeVisible();
	await expect(dialog).toContainText(`Delete “${profileName}”?`);
	await dialog.getByRole('button', { name: 'Cancel' }).click();
	await expect(dialog).toBeHidden();
	await expect(page.getByRole('button', { name: profileName, exact: true })).toBeVisible();

	await page.getByRole('button', { name: `Delete ${profileName} profile` }).click();
	await page.getByRole('dialog', { name: 'Delete profile' }).getByRole('button', { name: 'Delete profile' }).click();
	await expect(page.getByRole('button', { name: profileName, exact: true })).toHaveCount(0);
	await expect(profileTrigger).toContainText('default');
});
