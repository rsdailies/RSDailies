import { expect, test } from '@playwright/test';

async function expectFirstColumnLabelLeftAligned(page) {
	return page
		.locator('.activity_table tbody tr[data-task-id] td.activity_name')
		.first()
		.evaluate((cell) => {
			const label = cell.querySelector('a, .activity_name_text');
			if (!(label instanceof HTMLElement)) {
				throw new Error('Expected tracker row label.');
			}

			const cellRect = cell.getBoundingClientRect();
			const labelRect = label.getBoundingClientRect();
			const styles = getComputedStyle(label);

			return {
				offsetLeft: labelRect.left - cellRect.left,
				justifyContent: styles.justifyContent,
				display: styles.display,
				textAlign: styles.textAlign,
			};
		});
}

function taskRow(page, taskId) {
	return page.locator(`tr[data-task-id="${taskId}"]`);
}

async function hoverRow(page, taskId) {
	await taskRow(page, taskId).hover();
}

async function openProfileMenu(page) {
	const panel = page.locator('#profile-control');
	if ((await panel.count()) === 0) {
		await page.getByRole('button', { name: /Profiles/i }).click();
	}
	await expect(panel).toBeVisible();
}

async function openSettingsMenu(page) {
	await page.getByRole('button', { name: /Settings/i }).click();
	await expect(page.locator('#settings-control')).toBeVisible();
}

async function openInsights(page) {
	await expect(page.locator('#dashboard-root')).toHaveAttribute('data-hydration-status', 'ready');
	const drawer = page.locator('.ds-insights-drawer');
	if ((await drawer.getAttribute('open')) === null) await drawer.locator(':scope > summary').click();
	await expect(drawer).toHaveAttribute('open', '');
}

async function openExtensions(page) {
	const drawer = page.locator('.ds-extensions-drawer');
	if ((await drawer.getAttribute('open')) === null) await drawer.locator(':scope > summary').click();
	await expect(drawer).toHaveAttribute('open', '');
}

async function openImportExport(page) {
	await page.getByRole('button', { name: /Import \/ Export/i }).click();
	await expect(page.locator('#token-modal')).toBeVisible();
}

test('root renders game selection landing page and opens rs3 canonical tasks view', async ({ page }) => {
	await page.goto('/');
	await expect(page.locator('#game-selection-title')).toBeVisible();
	await page.getByRole('link', { name: 'Open RS3 Tracker' }).click();
	await expect(page).toHaveURL(/\/rs3\/tasks$/);
	await expect(page.locator('#dashboard-root')).toBeVisible();
	await expect(page.locator('#dashboard-root')).toHaveAttribute('data-hydration-status', 'ready');
	await expect(page.locator('#rs3daily-container')).toBeVisible();
	await expect(page.locator('#rs3weekly-container')).toBeVisible();
	await expect(page.locator('#rs3monthly-container')).toBeVisible();
	await expect(page.locator('#token-button')).toBeVisible();
});

test('unknown routes render recovery links', async ({ page }) => {
	const response = await page.goto('/route-that-does-not-exist');

	expect(response?.status()).toBe(404);
	await expect(page.getByRole('heading', { level: 1, name: 'Page Not Found' })).toBeVisible();
	await expect(page.getByRole('link', { name: 'Open RS3 Tracker' })).toHaveAttribute('href', '/rs3/tasks');
	await expect(page.getByRole('link', { name: 'Open OSRS Tracker' })).toHaveAttribute('href', '/osrs/tasks');
});

test('legacy tracker aliases redirect to canonical routes', async ({ request }) => {
	for (const [legacyRoute, canonicalRoute] of [
		['/rs3', '/rs3/tasks'],
		['/osrs', '/osrs/tasks'],
		['/rs3/dailies', '/rs3/tasks'],
		['/rs3/farming', '/rs3/timers'],
		['/osrs/dailies', '/osrs/tasks'],
	]) {
		const response = await request.get(legacyRoute, { maxRedirects: 0 });
		expect(response.status(), legacyRoute).toBe(308);
		expect(response.headers().location, legacyRoute).toBe(canonicalRoute);
	}
});

test('profile API health endpoint exposes a cache-free uptime contract', async ({ request }) => {
	const response = await request.get('/api/health');
	const payload = await response.json();

	expect(response.status()).toBe(200);
	expect(payload.status).toBe('ok');
	expect(payload.service).toBe('dailyscape-profile-api');
	expect(response.headers()['cache-control']).toBe('no-store');
});

test('rs3 canonical routes render tracker sections on direct load', async ({ page }) => {
	await page.goto('/rs3/gathering');
	await expect(page.locator('#dashboard-root')).toBeVisible();
	await expect(page.locator('#gathering-container')).toBeVisible();
	await expect(page.locator('#main-nav').getByRole('link', { name: 'Tasks' })).toBeVisible();
	await expect(page.locator('#main-nav').getByRole('link', { name: 'Gathering' })).toBeVisible();
	await expect(page.locator('#main-nav').getByRole('link', { name: 'Timers' })).toBeVisible();
	await expect(page.getByRole('heading', { level: 1, name: 'Gathering' })).toBeVisible();

	await page.goto('/rs3/timers');
	await expect(page.locator('#timers-container')).toBeVisible();
	await expect(page.getByText('Herbs')).toBeVisible();
	await expect(page.getByText('Falador').first()).toBeVisible();
	await expect(page.getByRole('heading', { level: 1, name: 'Timers' })).toBeVisible();
});

test('canonical routes expose title description and canonical metadata', async ({ page }) => {
	for (const route of ['/rs3/tasks', '/rs3/gathering', '/rs3/timers', '/osrs/tasks', '/osrs/ironman']) {
		await page.goto(route);
		await expect(page).toHaveTitle(/Dailyscape/);
		await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.+/);
		await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', new RegExp(`${route}/?$`));
	}
});

test('osrs canonical tasks route renders the current osrs task, weekly, and timer sections', async ({ page }) => {
	await page.goto('/osrs/tasks');
	await expect(page.locator('#dashboard-root')).toBeVisible();
	await expect(page.locator('#osrsdaily-container')).toBeVisible();
	await expect(page.locator('#osrsweekly-container')).toBeVisible();
	await expect(page.locator('#osrsmonthly-container')).toBeVisible();
	await expect(page.locator('#osrstimers-container')).toBeVisible();
	await expect(page.locator('#rs3daily-container')).toHaveCount(0);
	await expect(page.getByRole('heading', { level: 1, name: 'Daily Tasks' })).toBeVisible();
	await expect(page.getByText('OSRS activity coverage')).toBeVisible();
	await expect(page.getByText("Zaff's Battlestaves")).toBeVisible();
	await expect(page.getByText('Requires: Varrock Diary tier')).toBeVisible();
	await expect(page.getByText('Ortus Farm')).toBeVisible();
	await expect(page.locator('[data-task-id="timers::bird-house-1"]')).toContainText('Growth: 50 min');
	await expect(page.locator('[data-task-id="timers::seaweed-1"]')).toContainText('Growth: 40 min');
});

test('command center exposes a live route queue and generated loadout checklist', async ({ page }) => {
	await page.goto('/osrs/tasks');
	await openInsights(page);

	const center = page.locator('.ds-command-center');
	await expect(center).toBeVisible();
	await expect(center.getByRole('heading', { name: 'Next best run' })).toBeVisible();
	await expect(center.getByRole('heading', { name: 'Recommended route' })).toBeVisible();
	await expect(center.locator('.ds-route-item')).not.toHaveCount(0);
	await expect(center.locator('.ds-route-item').first()).toContainText('Why next:');
	await expect(
		center
			.locator('.ds-route-item')
			.first()
			.getByRole('button', { name: /Mark complete:/ }),
	).toHaveAttribute('aria-label', /: .+/);
	await expect(
		center
			.locator('.ds-route-item')
			.first()
			.getByRole('button', { name: /Pin to overview:/ }),
	).toHaveCount(1);
	await expect(center.getByText('Stage requirements')).toBeVisible();
	await expect(center.getByRole('heading', { name: 'Reset horizon' })).toHaveCount(0);
	await expect(center.getByRole('heading', { name: 'Run flow' })).toHaveCount(0);
	await center.getByText('How to use this page', { exact: true }).click();
	await expect(
		center.getByText('Use the checkbox at the far right to mark a task complete.', { exact: true }),
	).toBeVisible();
	await center.getByRole('button', { name: 'Customize dashboard widgets' }).click();
	const menu = page.getByRole('dialog', { name: 'Dashboard widgets' });
	await menu.getByRole('checkbox', { name: 'Reset horizon (advanced)' }).check();
	await menu.getByRole('checkbox', { name: 'Content integrity (advanced)' }).check();
	await menu.getByRole('checkbox', { name: 'Run flow (advanced)' }).check();
	await expect(center.getByRole('heading', { name: 'Reset horizon' })).toBeVisible();
	await expect(center.getByLabel('Reset horizon details').getByText('Rolling timers', { exact: true })).toBeVisible();
	await expect(center.getByRole('heading', { name: 'Run flow' })).toBeVisible();
	await expect(center.getByText('Content integrity: Verified')).toBeVisible();

	await center.getByRole('button', { name: 'Pin' }).first().click();
	await expect(center.getByRole('heading', { name: 'Pinned route' })).toBeVisible();
});

test('dashboard widgets can be hidden, persisted, and restored without changing tracker rows', async ({ page }) => {
	await page.goto('/rs3/tasks');
	await openInsights(page);

	const center = page.locator('.ds-command-center');
	const customize = center.getByRole('button', { name: 'Customize dashboard widgets' });
	await customize.click();

	const menu = page.getByRole('dialog', { name: 'Dashboard widgets' });
	await expect(menu).toBeVisible();
	await menu.getByRole('checkbox', { name: 'Stage requirements' }).uncheck();
	await expect(center.getByRole('heading', { name: 'Stage requirements' })).toHaveCount(0);
	await expect(page.locator('#rs3daily-table tr[data-task-id]')).not.toHaveCount(0);

	await page.reload();
	await expect(page.locator('.ds-command-center').getByRole('heading', { name: 'Stage requirements' })).toHaveCount(0);

	await openInsights(page);
	await page.locator('.ds-command-center').getByRole('button', { name: 'Customize dashboard widgets' }).click();
	await page
		.getByRole('dialog', { name: 'Dashboard widgets' })
		.getByRole('button', { name: 'Reset dashboard layout' })
		.click();
	await expect(page.locator('.ds-command-center').getByRole('heading', { name: 'Stage requirements' })).toBeVisible();
});

test('dashboard presets persist their arrangement and stay within mobile geometry', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/rs3/tasks');
	await openInsights(page);

	const center = page.locator('.ds-command-center');
	await center.getByRole('button', { name: 'Customize dashboard widgets' }).click();
	const menu = page.getByRole('dialog', { name: 'Dashboard widgets' });
	for (const preset of ['command', 'timer-loop', 'ironman', 'market', 'minimal']) {
		await menu.getByLabel('Workspace preset').selectOption(preset);
		const geometry = await page.evaluate(() => ({
			body: document.body.scrollWidth,
			html: document.documentElement.scrollWidth,
			viewport: window.innerWidth,
		}));
		expect(geometry.body, `${preset} body overflow`).toBeLessThanOrEqual(geometry.viewport);
		expect(geometry.html, `${preset} document overflow`).toBeLessThanOrEqual(geometry.viewport);
	}

	await menu.getByLabel('Workspace preset').selectOption('market');
	await page.reload();
	await openInsights(page);
	await expect(center.locator('.ds-command-grid > section').first()).toHaveAttribute(
		'aria-labelledby',
		'market-intelligence-heading',
	);

	await center.getByRole('button', { name: 'Customize dashboard widgets' }).click();
	await page
		.getByRole('dialog', { name: 'Dashboard widgets' })
		.getByRole('button', { name: 'Reset dashboard layout' })
		.click();
});

test('dashboard checklist actions persist and canonical pages have no mobile overflow or duplicate ids', async ({
	page,
}) => {
	await page.setViewportSize({ width: 640, height: 900 });
	for (const route of ['/rs3/tasks', '/rs3/gathering', '/rs3/timers', '/osrs/tasks', '/osrs/ironman']) {
		await page.goto(route);
		const geometry = await page.evaluate(() => {
			const ids = [...document.querySelectorAll('[id]')].map((node) => node.id).filter(Boolean);
			const duplicates = ids.filter((id, index) => ids.indexOf(id) !== index);
			const controls = [...document.querySelectorAll('button, a, input, select, textarea, [role="button"]')]
				.filter((node) => {
					const style = getComputedStyle(node);
					const rect = node.getBoundingClientRect();
					return style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0;
				})
				.map((node) => ({
					label: node.getAttribute('aria-label') || node.textContent?.trim().slice(0, 60),
					width: node.getBoundingClientRect().width,
					height: node.getBoundingClientRect().height,
				}));
			return {
				documentWidth: document.documentElement.scrollWidth,
				viewportWidth: document.documentElement.clientWidth,
				duplicates: [...new Set(duplicates)],
				zeroSizedControls: controls.filter((control) => control.width < 1 || control.height < 1),
				mobileNotes: (() => {
					const notes = document.querySelector('.ds-section .activity_table td.activity_notes .notes-container');
					if (!notes) return null;
					const style = getComputedStyle(notes);
					return { maxHeight: style.maxHeight, overflow: style.overflow, fontSize: Number.parseFloat(style.fontSize) };
				})(),
			};
		});
		expect(geometry.documentWidth, `${route} overflows horizontally`).toBeLessThanOrEqual(geometry.viewportWidth);
		expect(geometry.duplicates, `${route} has duplicate ids`).toEqual([]);
		expect(geometry.zeroSizedControls, `${route} has unusable controls`).toEqual([]);
		expect(geometry.mobileNotes, `${route} has no readable task notes`).toMatchObject({
			maxHeight: 'none',
			overflow: 'visible',
		});
		expect(geometry.mobileNotes.fontSize, `${route} task notes are too small`).toBeGreaterThanOrEqual(14);
	}

	await page.goto('/osrs/tasks');
	await openInsights(page);
	const sourceRow = taskRow(page, 'osrs-zaff-battlestaves');
	await sourceRow.hover();
	await sourceRow.getByRole('button', { name: /Pin to overview:/ }).click();
	await expect(page.locator('.ds-command-center').getByRole('heading', { name: 'Pinned route' })).toBeVisible();
	const checklist = page.locator('.ds-requirement-list input[type="checkbox"]').first();
	await checklist.check();
	await page.reload();
	await expect(page.locator('.ds-requirement-list input[type="checkbox"]').first()).toBeChecked();
});

test('community content packs require provenance and render only after opt-in install', async ({ page }) => {
	await page.goto('/osrs/tasks');
	await openExtensions(page);
	const packJson = JSON.stringify({
		schemaVersion: 1,
		id: 'smoke-pack',
		name: 'Smoke Pack',
		version: '1.0.0',
		game: 'osrs',
		author: 'Dailyscape test',
		sourceUrl: 'https://example.com/smoke-pack',
		license: 'CC BY-SA 4.0',
		provenance: 'Browser smoke fixture with explicit provenance.',
		sections: [
			{
				id: 'smoke',
				label: 'Smoke activities',
				resetFrequency: 'daily',
				items: [{ id: 'check', name: 'Smoke check' }],
			},
		],
	});

	await page.locator('#community-pack-json').fill(packJson);
	await page.getByRole('button', { name: 'Validate and install' }).click();
	await expect(page.getByText('Smoke Pack installed and enabled for OSRS.')).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Smoke Pack' })).toBeVisible();
	await expect(page.getByText('Smoke check')).toBeVisible();
	await page
		.locator('tr[data-task-id="smoke-pack::check"]')
		.getByRole('button', { name: /Mark task complete/i })
		.click();
	await expect(page.locator('tr[data-task-id="smoke-pack::check"]')).toHaveAttribute('data-completed', 'true');
	const communityState = await page.evaluate(() => ({
		community: JSON.parse(localStorage.getItem('rsdailies:default:completed:community:smoke-pack:smoke') || '{}'),
		builtIn: JSON.parse(localStorage.getItem('rsdailies:default:completed:osrsdaily') || '{}'),
	}));
	expect(communityState.community, JSON.stringify(communityState)).toEqual({ 'smoke-pack::check': true });
	expect(communityState.builtIn.check).toBeUndefined();

	await page.getByRole('button', { name: 'Remove' }).click();
	const removeDialog = page.getByRole('dialog', { name: 'Remove community pack' });
	await expect(removeDialog).toBeVisible();
	await expect(removeDialog).toContainText('Smoke Pack');
	await removeDialog.getByRole('button', { name: 'Cancel' }).click();
	await expect(page.getByRole('heading', { name: 'Smoke Pack' })).toBeVisible();

	await page.getByRole('button', { name: 'Remove' }).click();
	await page
		.getByRole('dialog', { name: 'Remove community pack' })
		.getByRole('button', { name: 'Remove pack' })
		.click();
	await expect(page.getByRole('heading', { name: 'Smoke Pack' })).toHaveCount(0);
});

test('osrs ironman route exposes optional route requirements', async ({ page }) => {
	await page.goto('/osrs/ironman');
	await expect(page.locator('#osrsironman-container')).toBeVisible();
	await expect(page.getByRole('heading', { level: 1, name: 'Ironman Routes' })).toBeVisible();
	await expect(page.locator('#osrsironman-container').getByText('Ironman Bird House Route')).toBeVisible();
	await expect(
		page.getByText('Requires: Bird houses, seeds, and Digsite pendant / Fossil Island access'),
	).toBeVisible();
	await expect(page.getByText('Growth: 50 min')).toBeVisible();
});

test('topbar and modal controls work without legacy framework hooks', async ({ page }) => {
	await page.goto('/rs3/tasks');

	await openProfileMenu(page);
	await page.keyboard.press('Escape');
	await expect(page.locator('#profile-control')).toHaveCount(0);
	await expect(page.locator('#profile-button')).toBeFocused();

	await openSettingsMenu(page);
	await page.locator('main').click();
	await expect(page.locator('#settings-control')).toHaveCount(0);

	await openImportExport(page);
	await page.keyboard.press('Escape');
	await expect(page.locator('#token-modal')).toHaveCount(0);
	await expect(page.locator('#token-button')).toBeFocused();
});

test('More Resources exposes game-specific links and closes accessibly', async ({ page }) => {
	await page.goto('/rs3/tasks');

	const resourcesButton = page.getByRole('button', { name: 'More Resources' });
	await expect(resourcesButton).toBeVisible();
	await resourcesButton.click();
	await expect(page.locator('#resources-control')).toBeVisible();
	await expect(page.locator('#resources-control a', { hasText: 'RuneScape Wiki' })).toHaveAttribute(
		'href',
		'https://runescape.wiki/',
	);

	await page.keyboard.press('Escape');
	await expect(page.locator('#resources-control')).toHaveCount(0);
	await expect(resourcesButton).toBeFocused();

	await page.goto('/osrs/tasks');
	await page.getByRole('button', { name: 'More Resources' }).click();
	await expect(page.locator('#resources-control a', { hasText: 'Old School RuneScape Wiki' })).toHaveAttribute(
		'href',
		'https://oldschool.runescape.wiki/',
	);
});

test('menus restore focus across navigation, tracker, and portal controls', async ({ page }) => {
	await page.goto('/rs3/tasks');

	const resources = page.getByRole('button', { name: 'More Resources' });
	await resources.click();
	await page.keyboard.press('Escape');
	await expect(resources).toBeFocused();

	const profile = page.getByRole('button', { name: /Profiles/i });
	await profile.click();
	await page.keyboard.press('Escape');
	await expect(profile).toBeFocused();
	await profile.click();
	await page.getByRole('button', { name: 'default', exact: true }).click();
	await expect(profile).toBeFocused();

	const settings = page.getByRole('button', { name: /Settings/i });
	await settings.click();
	await page.keyboard.press('Escape');
	await expect(settings).toBeFocused();

	const trackerMenu = page.locator('#rs3daily-table .section-panel-reset-button');
	await trackerMenu.click();
	await page.keyboard.press('Escape');
	await expect(trackerMenu).toBeFocused();

	const columnMenu = page.locator('#rs3daily-table .column-visibility-menu-shell button').first();
	await columnMenu.click();
	await page.keyboard.press('Escape');
	await expect(columnMenu).toBeFocused();

	await openInsights(page);
	const customize = page.locator('.ds-command-center').getByRole('button', { name: 'Customize dashboard widgets' });
	await customize.click();
	await page.keyboard.press('Escape');
	await expect(customize).toBeFocused();
});

test('mobile topbar toggle opens and closes tracker navigation', async ({ page }) => {
	await page.setViewportSize({ width: 640, height: 900 });
	await page.goto('/rs3/tasks');

	const toggle = page.getByRole('button', { name: 'Toggle navigation' });
	await toggle.click();
	await expect(page.locator('#main-nav-panel')).toHaveClass(/is-open/);
	await expect(toggle).toHaveAttribute('aria-expanded', 'true');

	await page.keyboard.press('Escape');
	await expect(toggle).toHaveAttribute('aria-expanded', 'false');
	await expect(toggle).toBeFocused();
});

test('mobile tracker tables use a compact column strategy', async ({ page }) => {
	await page.setViewportSize({ width: 640, height: 900 });
	await page.goto('/rs3/tasks');

	const statusWidth = await page
		.locator('#rs3daily-table col.activity_col_status')
		.evaluate((node) => getComputedStyle(node).width);
	const notesMaxHeight = await page
		.locator('#rs3daily-table .activity_notes .notes-container')
		.first()
		.evaluate((node) => getComputedStyle(node).maxHeight);

	// Table layout can introduce a fractional subpixel on Linux Chromium.
	expect(Number.parseFloat(statusWidth)).toBeLessThanOrEqual(49);
	expect(notesMaxHeight).toBe('none');
});

test('canonical routes produce mobile screenshot captures', async ({ page }, testInfo) => {
	await page.setViewportSize({ width: 640, height: 900 });
	for (const route of ['/rs3/tasks', '/rs3/gathering', '/rs3/timers', '/osrs/tasks', '/osrs/ironman']) {
		await page.goto(route);
		await expect(page.locator('h1')).toBeVisible();
		const screenshot = await page.screenshot({
			fullPage: true,
			path: testInfo.outputPath(`mobile-${route.replaceAll('/', '_').replace(/^_/, '')}.png`),
		});
		expect(screenshot.byteLength).toBeGreaterThan(1000);
	}
});

test('canonical routes stay within layout-shift and long-task budgets', async ({ page }) => {
	for (const route of ['/rs3/tasks', '/rs3/gathering', '/rs3/timers', '/osrs/tasks', '/osrs/ironman']) {
		await page.goto(route);
		await expect(page.locator('#dashboard-root')).toHaveAttribute('data-hydration-status', 'ready');
		const metrics = await page.evaluate(() => {
			const shifts = performance.getEntriesByType('layout-shift');
			const longTasks = performance.getEntriesByType('longtask');
			return {
				layoutShift: shifts
					.filter((entry) => !entry.hadRecentInput)
					.reduce((total, entry) => total + (entry.value || 0), 0),
				longTaskCount: longTasks.length,
				longTaskMaxMs: longTasks.reduce((max, entry) => Math.max(max, entry.duration), 0),
			};
		});
		expect(metrics.layoutShift, `${route} exceeded CLS budget`).toBeLessThan(0.35);
		expect(metrics.longTaskMaxMs, `${route} exceeded long-task budget`).toBeLessThan(1000);
		expect(metrics.longTaskCount, `${route} emitted too many long tasks`).toBeLessThan(20);
	}
});

test('tracker remains operable in forced-colors and large-text modes', async ({ page }) => {
	await page.emulateMedia({ forcedColors: 'active' });
	await page.goto('/rs3/tasks');
	await expect(page.getByRole('button', { name: 'More Resources' })).toBeVisible();
	await expect(page.locator('#rs3daily-table')).toBeVisible();
	await expect(page.evaluate(() => matchMedia('(forced-colors: active)').matches)).resolves.toBe(true);
	const forcedColorRow = taskRow(page, 'daily-challenge');
	await forcedColorRow.getByRole('button', { name: /Mark task complete/i }).click();
	await expect(forcedColorRow).toHaveAttribute('data-completed', 'true');

	await page.evaluate(() => {
		document.documentElement.style.fontSize = '200%';
	});
	await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
	await expect(page.getByRole('button', { name: /Settings/i })).toBeVisible();
});

test('density mode persists and changes tracker row spacing', async ({ page }) => {
	await page.goto('/rs3/tasks');

	const firstRow = page.locator('#rs3daily-table tbody tr').first();
	const compactHeight = await firstRow.evaluate((row) => row.getBoundingClientRect().height);

	await openSettingsMenu(page);
	await page.locator('#setting-density-mode').selectOption('comfortable');
	await page.locator('#save-settings-button').click();
	await expect(page.locator('html')).toHaveAttribute('data-density', 'comfortable');

	const comfortableHeight = await firstRow.evaluate((row) => row.getBoundingClientRect().height);
	expect(comfortableHeight).toBeGreaterThan(compactHeight);

	await page.reload();
	await expect(page.locator('html')).toHaveAttribute('data-density', 'comfortable');
});

test('reset timezone preference persists and previews all reset boundaries', async ({ page }) => {
	await page.goto('/rs3/tasks');
	await openSettingsMenu(page);
	await expect(page.locator('#setting-reset-timezone')).toHaveValue('UTC');
	await expect(page.locator('[aria-label="Upcoming reset boundaries"]')).toContainText('Daily:');
	await page.locator('#setting-reset-timezone').selectOption('local');
	await page.getByRole('button', { name: 'Save', exact: true }).click();
	await expect(page.getByText('Saved', { exact: true })).toBeVisible();
	await page.reload();
	await openSettingsMenu(page);
	await expect(page.locator('#setting-reset-timezone')).toHaveValue('local');
});

test('custom task editor creates a repeating timer row and supports deletion', async ({ page }) => {
	await page.goto('/osrs/tasks');
	await openExtensions(page);
	await page.getByRole('button', { name: 'Add task', exact: true }).click();
	await expect(page.getByRole('dialog', { name: 'Add custom task' })).toBeVisible();
	await page.locator('#custom-task-name').fill('OSRS Route Check');
	await page.locator('#custom-task-note').fill('Personal route reminder');
	await page.locator('#custom-task-reset').selectOption('timer');
	await page.locator('#custom-task-timer').fill('45');
	await page
		.getByRole('dialog', { name: 'Add custom task' })
		.getByRole('button', { name: 'Add task', exact: true })
		.click();

	const row = page.locator('tr[data-task-id^="custom-osrs-route-check-"]');
	await expect(row).toContainText('OSRS Route Check');
	await expect(row).toContainText('Repeating timer: 45m');
	await row.hover();
	await row.getByRole('button', { name: /Pin to overview/i }).click();
	await expect(page.locator('#overview-table tr[data-task-id^="custom-osrs-route-check-"]')).toContainText(
		'OSRS Route Check',
	);
	await row.getByRole('button', { name: /Start timer for OSRS Route Check/i }).click();
	await expect(row.getByRole('button', { name: 'Clear timer for OSRS Route Check' })).toBeVisible();
	await row.getByRole('button', { name: 'Delete custom task' }).click();
	await page.getByRole('dialog', { name: 'Delete custom task' }).getByRole('button', { name: 'Delete task' }).click();
	await expect(row).toHaveCount(0);
	await expect(page.locator('#overview-table tr[data-task-id^="custom-osrs-route-check-"]')).toHaveCount(0);
	const storedState = await page.evaluate(() => ({
		pins: JSON.parse(localStorage.getItem('rsdailies:default:overviewPins') || '{}'),
		timers: JSON.parse(localStorage.getItem('rsdailies:default:timers') || '{}'),
	}));
	expect(Object.keys(storedState.pins).some((key) => key.startsWith('custom::'))).toBe(false);
	expect(Object.keys(storedState.timers).some((key) => key.startsWith('custom-osrs-route-check-'))).toBe(false);
});

test('long custom names and notes do not cover row actions', async ({ page }) => {
	await page.setViewportSize({ width: 640, height: 900 });
	await page.goto('/osrs/tasks');
	await openExtensions(page);
	await page.getByRole('button', { name: 'Add task', exact: true }).click();
	const longName = `Long layout task ${'X'.repeat(90)}`;
	const longNote = `Long note ${'word '.repeat(90)}`;
	await page.locator('#custom-task-name').fill(longName);
	await page.locator('#custom-task-note').fill(longNote);
	await page
		.getByRole('dialog', { name: 'Add custom task' })
		.getByRole('button', { name: 'Add task', exact: true })
		.click();

	const row = page.locator('tr[data-task-id^="custom-long-layout-task-"]');
	await expect(row).toContainText(longName);
	const geometry = await row.evaluate((element) => {
		const nameCell = element.querySelector('td.activity_name')?.getBoundingClientRect();
		const notesCell = element.querySelector('td.activity_notes')?.getBoundingClientRect();
		const statusCell = element.querySelector('td.activity_status')?.getBoundingClientRect();
		const action = element.querySelector('td.activity_name .row-actions')?.getBoundingClientRect();
		if (!nameCell || !notesCell || !statusCell || !action) throw new Error('Expected complete row geometry.');
		return {
			documentWidth: document.documentElement.scrollWidth,
			viewportWidth: document.documentElement.clientWidth,
			nameActionRight: action.right,
			statusLeft: statusCell.left,
			notesHeight: notesCell.height,
		};
	});
	expect(geometry.documentWidth).toBeLessThanOrEqual(geometry.viewportWidth);
	expect(geometry.nameActionRight).toBeLessThanOrEqual(geometry.statusLeft);
	expect(geometry.notesHeight).toBeGreaterThan(0);

	await row.hover();
	await row.getByRole('button', { name: /Hide task/i }).click();
});

test('hidden custom tasks provide an explicit restore path', async ({ page }) => {
	await page.goto('/osrs/tasks');
	await openExtensions(page);
	await page.getByRole('button', { name: 'Add task', exact: true }).click();
	await page.locator('#custom-task-name').fill('Hidden OSRS Reminder');
	await page
		.getByRole('dialog', { name: 'Add custom task' })
		.getByRole('button', { name: 'Add task', exact: true })
		.click();

	const row = page.locator('tr[data-task-id^="custom-hidden-osrs-reminder-"]');
	await expect(row.locator('a')).toHaveCount(0);
	await row.hover();
	await row.getByRole('button', { name: /Hide task/i }).click();
	await expect(row).toHaveCount(0);
	const hidden = page.locator('.custom-tasks-hidden');
	await expect(hidden).toContainText('Hidden OSRS Reminder');
	await hidden.getByRole('button', { name: 'Restore' }).click();
	await expect(row).toBeVisible();
	await row.hover();
	await row.getByRole('button', { name: /Hide task/i }).click();
	await page.locator('.custom-tasks-hidden').getByRole('button', { name: 'Delete' }).click();
	await page.getByRole('dialog', { name: 'Delete custom task' }).getByRole('button', { name: 'Delete task' }).click();
	await expect(page.locator('.custom-tasks-hidden')).toHaveCount(0);
	const hiddenState = await page.evaluate(() =>
		JSON.parse(localStorage.getItem('rsdailies:default:hiddenRows:custom') || '{}'),
	);
	expect(Object.keys(hiddenState)).toHaveLength(0);
});

test('completed-task and overview settings control rendered visibility', async ({ page }) => {
	await page.goto('/rs3/tasks');

	const row = taskRow(page, 'daily-challenge');
	await row.getByRole('button', { name: /Mark task complete/i }).click();
	await expect(row).toHaveCSS('display', 'none');

	await openSettingsMenu(page);
	await page.locator('#show-completed').check();
	await page.locator('#show-overview').uncheck();
	await page.locator('#save-settings-button').click();
	await expect(row).toHaveCSS('display', 'table-row');
	await expect(page.locator('#overview-root')).toHaveCount(0);
});

test('completion changes are announced to assistive technology', async ({ page }) => {
	await page.goto('/rs3/tasks');
	await taskRow(page, 'daily-challenge')
		.getByRole('button', { name: /Mark task complete/i })
		.click();
	await expect(page.locator('[aria-live="polite"]')).toHaveText('Daily Challenge marked complete.');
});

test('completion state survives route navigation and reload', async ({ page }) => {
	await page.goto('/rs3/tasks');
	const row = taskRow(page, 'daily-challenge');
	await row.getByRole('button', { name: /Mark task complete/i }).click();
	await expect(row).toHaveAttribute('data-completed', 'true');

	await page.getByRole('link', { name: 'Gathering', exact: true }).click();
	await page.getByRole('link', { name: 'Tasks', exact: true }).click();
	await expect(taskRow(page, 'daily-challenge')).toHaveAttribute('data-completed', 'true');

	await page.reload();
	await expect(taskRow(page, 'daily-challenge')).toHaveAttribute('data-completed', 'true');
});

test('reset all completed tasks requires explicit confirmation', async ({ page }) => {
	await page.goto('/rs3/tasks');
	const row = taskRow(page, 'daily-challenge');
	await row.getByRole('button', { name: /Mark task complete/i }).click();

	const menu = page.locator('#rs3daily-table .section-panel-reset-button');
	await menu.click();
	const panel = page.locator('.tracker-header-menu').last();
	await expect(panel).toBeVisible();
	await panel.getByRole('button', { name: 'Clear all completed' }).click();
	await expect(page.getByText('Clear all completed tasks?', { exact: true })).toBeVisible();
	await expect(row).toHaveCSS('display', 'none');
	await panel.getByRole('button', { name: 'Cancel' }).click();
	await expect(row).toHaveCSS('display', 'none');

	await menu.click();
	const reopenedPanel = page.locator('.tracker-header-menu').last();
	await reopenedPanel.getByRole('button', { name: 'Clear all completed' }).click();
	await reopenedPanel.getByRole('button', { name: 'Confirm reset' }).click();
	await expect(row).toHaveCount(1);
});

test('gathering split settings control daily and weekly subgroup headers', async ({ page }) => {
	await page.goto('/rs3/gathering');

	await expect(page.locator('#gathering-table').getByText('Daily', { exact: true })).toBeVisible();
	await expect(page.locator('#gathering-table').getByText('Weekly', { exact: true })).toBeVisible();

	await openSettingsMenu(page);
	await page.locator('#split-dailies').uncheck();
	await page.locator('#split-weeklies').uncheck();
	await page.locator('#save-settings-button').click();

	await expect(page.locator('#gathering-table').getByText('Daily', { exact: true })).toHaveCount(0);
	await expect(page.locator('#gathering-table').getByText('Weekly', { exact: true })).toHaveCount(0);
	await expect(page.locator('#gathering-table tr[data-task-id]').first()).toBeVisible();
});

test('speedy growth persists beyond a reload', async ({ page }) => {
	await page.goto('/rs3/timers');

	await openSettingsMenu(page);
	await page.locator('#speedy-growth').check();
	await page.locator('#save-settings-button').click();
	await page.reload();

	await openSettingsMenu(page);
	await expect(page.locator('#speedy-growth')).toBeChecked();
});

test('farming timers can pause and resume without clearing progress', async ({ page }) => {
	await page.goto('/rs3/timers');
	const row = taskRow(page, 'timers::herb-falador');
	await row.getByRole('button', { name: 'Start timer' }).click();
	const pause = row.getByRole('button', { name: /Pause timer:/ });
	await expect(pause).toHaveAccessibleName(/Pause timer: .*Falador/);
	await pause.click();
	const resume = row.getByRole('button', { name: /Resume timer:/ });
	await expect(resume).toHaveAccessibleName(/Resume timer: .*Falador/);
	await expect(row.locator('.ds-timer-display')).toContainText('Paused:');
	await resume.click();
	await expect(row.getByRole('button', { name: /Pause timer:/ })).toBeVisible();
	await row.getByRole('button', { name: /Clear timer for/ }).click();
	await expect(row.getByRole('button', { name: 'Start timer' })).toBeVisible();
});

test('ready timers announce before automatic cleanup restores the start action', async ({ page }) => {
	await page.goto('/osrs/tasks');
	await openExtensions(page);
	await page.getByRole('button', { name: 'Add task', exact: true }).click();
	await page.locator('#custom-task-name').fill('Ready OSRS Timer');
	await page.locator('#custom-task-reset').selectOption('timer');
	await page.locator('#custom-task-timer').fill('1');
	await page
		.getByRole('dialog', { name: 'Add custom task' })
		.getByRole('button', { name: 'Add task', exact: true })
		.click();

	const row = page.locator('tr[data-task-id^="custom-ready-osrs-timer-"]');
	await row.hover();
	await row.getByRole('button', { name: /Start timer for Ready OSRS Timer/i }).click();
	const taskId = await row.getAttribute('data-task-id');
	await page.evaluate((id) => {
		const key = 'rsdailies:default:timers';
		const timers = JSON.parse(localStorage.getItem(key) || '{}');
		if (id && timers[id]) timers[id].readyAt = Date.now() - 1;
		localStorage.setItem(key, JSON.stringify(timers));
	}, taskId);
	await page.reload();

	await expect(page.locator('.visually-hidden[aria-live="polite"]')).toHaveText('Ready OSRS Timer ready.');
	await openExtensions(page);
	await expect(row.getByRole('button', { name: /Start timer for Ready OSRS Timer/i })).toBeVisible();
});

test('every visible explicit timer row exposes the full timer action lifecycle', async ({ page }) => {
	for (const route of ['/rs3/gathering', '/rs3/timers', '/osrs/tasks', '/osrs/ironman']) {
		await page.goto(route);
		await expect(page.locator('#dashboard-root')).toHaveAttribute('data-hydration-status', 'ready');
		const starts = page.locator('button[aria-label^="Start timer for"]');
		const count = await starts.count();
		expect(count, `${route} has no explicit timer start controls`).toBeGreaterThan(0);

		for (let index = 0; index < count; index += 1) {
			const start = page.locator('button[aria-label^="Start timer for"]').first();
			const taskId = await start.locator('xpath=ancestor::tr').getAttribute('data-task-id');
			expect(taskId, `${route} timer row is missing a stable task id`).toBeTruthy();
			const row = page.locator(`tr[data-task-id="${taskId}"]`);
			await start.click();
			await expect(row.getByRole('button', { name: /Pause timer:/ })).toBeVisible();
			await expect(row.getByRole('button', { name: /Clear timer for/ })).toBeVisible();

			await row.getByRole('button', { name: /Pause timer:/ }).click();
			await expect(row.getByRole('button', { name: /Resume timer:/ })).toBeVisible();
			await row.getByRole('button', { name: /Resume timer:/ }).click();
			await expect(row.getByRole('button', { name: /Pause timer:/ })).toBeVisible();
			await row.getByRole('button', { name: /Clear timer for/ }).click();
			await expect(row.getByRole('button', { name: /Start timer for/ })).toBeVisible();
		}
	}
});

test('active timer state survives navigation and reload', async ({ page }) => {
	await page.goto('/rs3/timers');
	await expect(page.locator('#dashboard-root')).toHaveAttribute('data-hydration-status', 'ready');
	const row = taskRow(page, 'timers::herb-falador');
	await row.getByRole('button', { name: 'Start timer' }).click();
	await expect(row.getByRole('button', { name: /Pause timer:/ })).toBeVisible();

	await page.getByRole('link', { name: 'Tasks', exact: true }).click();
	await expect(page).toHaveURL(/\/rs3\/tasks$/);
	await page.getByRole('link', { name: 'Timers', exact: true }).click();
	await expect(page).toHaveURL(/\/rs3\/timers$/);
	const restoredRow = taskRow(page, 'timers::herb-falador');
	await expect(restoredRow.getByRole('button', { name: /Pause timer:/ })).toBeVisible();

	await page.reload();
	await expect(page.locator('#dashboard-root')).toHaveAttribute('data-hydration-status', 'ready');
	const reloadedTimerRow = taskRow(page, 'timers::herb-falador');
	await expect(reloadedTimerRow.getByRole('button', { name: /Pause timer:/ })).toBeVisible();
	await page.locator('.column-visibility-menu-shell').first().getByRole('button').click();
	await page
		.locator('.column-visibility-menu')
		.getByRole('button', { name: /Move Status left/ })
		.click();
	await expect(reloadedTimerRow.getByRole('button', { name: /Pause timer:/ })).toBeVisible();
	await taskRow(page, 'timers::herb-falador')
		.getByRole('button', { name: /Clear timer for/ })
		.click();
});

test('timer state remains isolated between profiles', async ({ page }) => {
	await page.goto('/rs3/timers');
	const timerRow = taskRow(page, 'timers::herb-falador');
	await timerRow.getByRole('button', { name: 'Start timer' }).click();
	await expect(timerRow.getByRole('button', { name: /Pause timer:/ })).toBeVisible();

	await openProfileMenu(page);
	await page.locator('#profile-form input').fill('timer-profile');
	await page.locator('#profile-form').getByRole('button').click();
	await expect(page.locator('#profile-name')).toHaveText('timer-profile');
	await expect(taskRow(page, 'timers::herb-falador').getByRole('button', { name: 'Start timer' })).toBeVisible();

	await openProfileMenu(page);
	await page.getByRole('button', { name: 'default', exact: true }).click();
	const defaultTimerRow = taskRow(page, 'timers::herb-falador');
	await expect(defaultTimerRow.getByRole('button', { name: /Pause timer:/ })).toBeVisible();
	await defaultTimerRow.getByRole('button', { name: /Clear timer for/ }).click();

	await openProfileMenu(page);
	await page.getByRole('button', { name: 'timer-profile', exact: true }).click();
	const isolatedTimerRow = taskRow(page, 'timers::herb-falador');
	await expect(isolatedTimerRow.getByRole('button', { name: 'Start timer' })).toBeVisible();
	await isolatedTimerRow.getByRole('button', { name: 'Start timer' }).click();
	await expect(isolatedTimerRow.getByRole('button', { name: /Pause timer:/ })).toBeVisible();

	await openProfileMenu(page);
	await page.getByRole('button', { name: 'default', exact: true }).click();
	await expect(taskRow(page, 'timers::herb-falador').getByRole('button', { name: 'Start timer' })).toBeVisible();

	await openProfileMenu(page);
	await page.getByRole('button', { name: 'timer-profile', exact: true }).click();
	await expect(taskRow(page, 'timers::herb-falador').getByRole('button', { name: /Pause timer:/ })).toBeVisible();
	await taskRow(page, 'timers::herb-falador')
		.getByRole('button', { name: /Clear timer for/ })
		.click();

	await openProfileMenu(page);
	await page
		.locator('.profile-row', { hasText: 'timer-profile' })
		.getByRole('button', { name: 'Delete timer-profile profile' })
		.click();
	await page.getByRole('dialog', { name: 'Delete profile' }).getByRole('button', { name: 'Delete profile' }).click();
});

test('bulk completion reset does not clear an active timer', async ({ page }) => {
	await page.goto('/rs3/timers');
	const row = taskRow(page, 'timers::herb-falador');
	await row.getByRole('button', { name: 'Start timer' }).click();
	await expect(row.getByRole('button', { name: /Pause timer:/ })).toBeVisible();
	await row.getByRole('button', { name: /Mark task complete:/ }).click();
	await expect(row.getByRole('button', { name: /Pause timer:/ })).toBeVisible();

	await page.locator('#timers-table .section-panel-reset-button').click();
	const panel = page.locator('.tracker-header-menu').last();
	await panel.getByRole('button', { name: 'Clear all completed' }).click();
	await panel.getByRole('button', { name: 'Confirm reset' }).click();
	await expect(row.getByRole('button', { name: /Pause timer:/ })).toBeVisible();
	await row.getByRole('button', { name: /Clear timer for/ }).click();
});

test('task descriptions are informational and do not toggle completion', async ({ page }) => {
	await page.goto('/rs3/tasks');
	const row = taskRow(page, 'daily-challenge');
	await expect(row).toHaveAttribute('data-completed', 'false');
	await row.locator('td.activity_notes').click();
	await expect(row).toHaveAttribute('data-completed', 'false');
});

test('wiki navigation is informational and does not toggle completion', async ({ page }) => {
	await page.goto('/rs3/tasks');
	const row = taskRow(page, 'daily-challenge');
	const wikiLink = row.getByRole('link', { name: 'Daily Challenge' });
	await expect(row).toHaveAttribute('data-completed', 'false');
	const popupPromise = page.waitForEvent('popup');
	await wikiLink.click();
	const popup = await popupPromise;
	await popup.close();
	await expect(row).toHaveAttribute('data-completed', 'false');
});

test('penguin notes and warnings are informational; the status control owns completion', async ({ page }) => {
	await page.goto('/rs3/tasks');
	const row = page.locator('tr.penguin-row').first();
	await expect(row).toBeVisible();
	await expect(row.locator('td.activity_notes')).not.toHaveAttribute('role', 'button');
	await expect(row.locator('td.activity_warning')).not.toHaveAttribute('role', 'button');
	await expect(row.getByRole('button', { name: /Mark task complete|Mark task incomplete/ })).toBeVisible();
});

test('tracker pages share the same header and row action framework', async ({ page }) => {
	for (const route of ['/rs3/tasks', '/rs3/gathering', '/rs3/timers', '/osrs/tasks', '/osrs/ironman']) {
		await page.goto(route);
		await expect(page.locator('.section-panel-header').first()).toBeVisible();
		await expect(page.locator('.section-panel-reset-button').first()).toBeVisible();
		await expect(page.locator('.section-panel-toggle-button').first()).toBeVisible();
		await expect(page.locator('.activity_table .row-actions').first()).toBeVisible();
	}
});

test('column visibility keeps table structure aligned and persists per profile', async ({ page }) => {
	await page.goto('/rs3/tasks');

	const dailyTable = page.locator('#rs3daily-table');
	await expect(dailyTable.locator('col')).toHaveCount(3);

	await page.locator('.column-visibility-menu-shell').first().getByRole('button').click();
	const detailsToggle = page.locator('.column-visibility-menu').getByRole('button', { name: 'Details', exact: true });
	await expect(detailsToggle).toHaveAttribute('aria-pressed', 'true');
	await detailsToggle.click();

	await expect(dailyTable.locator('col')).toHaveCount(2);
	await expect(dailyTable.locator('tbody tr[data-task-id]').first().locator('td')).toHaveCount(2);

	await page.reload();
	await expect(page.locator('#rs3daily-table col')).toHaveCount(2);
	await expect(page.locator('#rs3daily-table tbody tr[data-task-id]').first().locator('td')).toHaveCount(2);
});

test('column visibility never emits an invalid zero-span notes cell', async ({ page }) => {
	await page.goto('/rs3/tasks');
	const dailyTable = page.locator('#rs3daily-table');
	const menu = page.locator('.column-visibility-menu').first();
	await page.locator('.column-visibility-menu-shell').first().getByRole('button').click();
	await menu.getByRole('button', { name: 'Activity', exact: true }).click();

	const firstRow = dailyTable.locator('tbody tr[data-task-id]').first();
	await expect(dailyTable.locator('col')).toHaveCount(2);
	await expect(firstRow.locator('td.activity_notes')).toHaveAttribute('colspan', '1');
});

test('column layout presets restore a saved table arrangement', async ({ page }) => {
	await page.goto('/rs3/tasks');
	const dailyTable = page.locator('#rs3daily-table');
	const menu = page.locator('.column-visibility-menu').first();

	await page.locator('.column-visibility-menu-shell').first().getByRole('button').click();
	await menu.getByRole('button', { name: 'Reset columns', exact: true }).click();
	await expect(dailyTable.locator('col')).toHaveCount(3);
	await menu.locator('#column-preset-rs3daily').fill('Focus layout');
	await menu.getByRole('button', { name: 'Save', exact: true }).click();

	const detailsToggle = menu.getByRole('button', { name: 'Details', exact: true });
	await detailsToggle.click();
	await expect(dailyTable.locator('col')).toHaveCount(2);

	await menu.getByRole('button', { name: 'Apply', exact: true }).click();
	await expect(menu.getByRole('button', { name: 'Details', exact: true })).toHaveAttribute('aria-pressed', 'true');
	await expect(dailyTable.locator('col')).toHaveCount(3);
});

test('column order and widths persist without changing completion state', async ({ page }) => {
	await page.goto('/rs3/tasks');
	await openSettingsMenu(page);
	await page.locator('#show-completed').check();
	await page.locator('#save-settings-button').click();
	const row = taskRow(page, 'daily-challenge');
	await row.getByRole('button', { name: /Mark task complete/i }).click();
	await expect(row).toHaveAttribute('data-completed', 'true');

	const table = page.locator('#rs3daily-table');
	const shell = page.locator('#rs3daily-table .column-visibility-menu-shell').first();
	await shell.getByRole('button').click();
	const menu = page.locator('.column-visibility-menu');
	const detailsDropTarget = menu.getByRole('listitem', { name: 'Details column' });
	await detailsDropTarget.dispatchEvent('dragover');
	await expect(detailsDropTarget).toHaveClass(/is-drag-target/);
	await detailsDropTarget.dispatchEvent('dragleave');
	await menu.getByRole('button', { name: 'Move Details left' }).press('Enter');
	await expect(table.locator('col').nth(0)).toHaveClass(/activity_col_notes/);
	await menu.getByRole('slider', { name: 'Details width' }).fill('640');
	await page.reload();
	await expect(taskRow(page, 'daily-challenge')).toHaveAttribute('data-completed', 'true');
	await expect(table.locator('col').nth(0)).toHaveClass(/activity_col_notes/);
	await shell.getByRole('button').click();
	await expect(page.locator('.column-visibility-menu').getByRole('slider', { name: 'Details width' })).toHaveValue(
		'640',
	);

	await menu.getByRole('button', { name: 'Reset columns', exact: true }).click();
	await expect(table.locator('col').nth(0)).toHaveClass(/activity_col_name/);
	await expect(row).toHaveAttribute('data-completed', 'true');

	await page.reload();
	await expect(taskRow(page, 'daily-challenge')).toHaveAttribute('data-completed', 'true');
	await shell.getByRole('button').click();
	await expect(page.locator('.column-visibility-menu').getByRole('slider', { name: 'Details width' })).toHaveValue(
		'180',
	);
});

test('canonical tracker pages keep first-column labels left aligned', async ({ page }) => {
	for (const route of ['/rs3/tasks', '/rs3/gathering', '/rs3/timers', '/osrs/tasks', '/osrs/ironman']) {
		await page.goto(route);
		const metrics = await expectFirstColumnLabelLeftAligned(page);
		expect(metrics.display).toBe('flex');
		expect(metrics.justifyContent).toBe('flex-start');
		expect(metrics.textAlign).toBe('start');
		expect(metrics.offsetLeft).toBeLessThan(40);
	}
});

test('overview reset menu renders above lower sections without clipping', async ({ page }) => {
	await page.goto('/rs3/tasks');

	const trigger = page.locator('#overview-table .section-panel-reset-button');
	await trigger.click();

	const menu = page.getByRole('dialog', { name: 'Task actions' });
	await expect(menu).toBeVisible();

	const menuBox = await menu.boundingBox();
	const overviewBox = await page.locator('#overview-table').boundingBox();

	expect(menuBox).not.toBeNull();
	expect(overviewBox).not.toBeNull();

	expect(menuBox.x).toBeGreaterThanOrEqual(0);
	expect(menuBox.y).toBeGreaterThanOrEqual(0);
	expect(menuBox.x + menuBox.width).toBeLessThanOrEqual(page.viewportSize().width);
	expect(menuBox.y + menuBox.height).toBeGreaterThan(overviewBox.y + overviewBox.height);
});

test('profile lifecycle isolates tracker state across profiles', async ({ page }) => {
	await page.goto('/rs3/tasks');

	await openProfileMenu(page);
	await page.locator('#profile-form input').fill('alt-profile');
	await page.locator('#profile-form').getByRole('button').click();
	await expect(page.locator('#profile-name')).toHaveText('alt-profile');

	await page
		.locator('#rs3daily-table')
		.locator('tr[data-task-id="daily-challenge"]')
		.getByRole('button', { name: /Mark task complete/i })
		.click();
	await expect(taskRow(page, 'daily-challenge')).toHaveAttribute('data-completed', 'true');

	await openProfileMenu(page);
	await page.getByRole('button', { name: 'default', exact: true }).click();
	await expect(page.locator('#profile-name')).toHaveText('default');
	await expect(taskRow(page, 'daily-challenge')).toHaveAttribute('data-completed', 'false');

	await openProfileMenu(page);
	await page.getByRole('button', { name: 'alt-profile', exact: true }).click();
	await expect(page.locator('#profile-name')).toHaveText('alt-profile');
	await expect(taskRow(page, 'daily-challenge')).toHaveAttribute('data-completed', 'true');

	await openProfileMenu(page);
	await page
		.locator('.profile-row', { hasText: 'alt-profile' })
		.getByRole('button', { name: 'Delete alt-profile profile' })
		.click();
	await page.getByRole('dialog', { name: 'Delete profile' }).getByRole('button', { name: 'Delete profile' }).click();
	await expect(page.locator('#profile-name')).toHaveText('default');
	await expect(page.getByRole('button', { name: 'alt-profile', exact: true })).toHaveCount(0);
});

test('profile switches reload hidden rows, pins, columns, and settings together', async ({ page }) => {
	await page.goto('/rs3/tasks');
	await openProfileMenu(page);
	await page.locator('#profile-form input').fill('view-profile');
	await page.locator('#profile-form').getByRole('button').click();

	await openSettingsMenu(page);
	await page.locator('#setting-density-mode').selectOption('comfortable');
	await page.locator('#save-settings-button').click();
	await expect(page.locator('html')).toHaveAttribute('data-density', 'comfortable');
	await page.getByRole('button', { name: /Settings/i }).click();

	await hoverRow(page, 'daily-challenge');
	await taskRow(page, 'daily-challenge')
		.getByRole('button', { name: /Pin to overview/i })
		.click();
	await hoverRow(page, 'jack-of-trades');
	await taskRow(page, 'jack-of-trades')
		.getByRole('button', { name: /Hide task/i })
		.click();
	await page.locator('#rs3daily-table .column-visibility-menu-shell').first().getByRole('button').click();
	await page.locator('.column-visibility-menu').getByRole('button', { name: 'Details', exact: true }).click();
	await expect(page.locator('#rs3daily-table col')).toHaveCount(2);

	await openProfileMenu(page);
	await page.getByRole('button', { name: 'default', exact: true }).click();
	await expect(page.locator('html')).toHaveAttribute('data-density', 'compact');
	await expect(page.locator('#overview-table tr[data-task-id="daily-challenge"]')).toHaveCount(0);
	await expect(taskRow(page, 'jack-of-trades')).toHaveCount(1);
	await expect(page.locator('#rs3daily-table col')).toHaveCount(3);

	await openProfileMenu(page);
	await page.getByRole('button', { name: 'view-profile', exact: true }).click();
	await expect(page.locator('html')).toHaveAttribute('data-density', 'comfortable');
	await expect(page.locator('#overview-table tr[data-task-id="daily-challenge"]')).toBeVisible();
	await expect(taskRow(page, 'jack-of-trades')).toHaveCount(0);
	await expect(page.locator('#rs3daily-table col')).toHaveCount(2);

	await openProfileMenu(page);
	await page
		.locator('.profile-row', { hasText: 'view-profile' })
		.getByRole('button', { name: 'Delete view-profile profile' })
		.click();
	await page.getByRole('dialog', { name: 'Delete profile' }).getByRole('button', { name: 'Delete profile' }).click();
});

test('import export round trip restores profile state', async ({ page }) => {
	await page.goto('/rs3/tasks');

	await hoverRow(page, 'daily-challenge');
	await taskRow(page, 'daily-challenge')
		.getByRole('button', { name: /Pin to overview/i })
		.click();
	await page
		.locator('#rs3daily-table')
		.locator('tr[data-task-id="daily-challenge"]')
		.getByRole('button', { name: /Mark task complete/i })
		.click();

	await openImportExport(page);
	await page.getByRole('button', { name: 'Generate Export' }).click();
	const token = await page.locator('#export-token').inputValue();
	expect(token.length).toBeGreaterThan(10);
	await page.locator('#token-modal .ds-modal-footer').getByRole('button', { name: 'Close' }).click();

	await openProfileMenu(page);
	await page.locator('#profile-form input').fill('transfer-profile');
	await page.locator('#profile-form').getByRole('button').click();
	await expect(page.locator('#profile-name')).toHaveText('transfer-profile');
	await expect(taskRow(page, 'daily-challenge')).toHaveAttribute('data-completed', 'false');

	await openImportExport(page);
	await page.locator('#import-token').fill(token);
	await expect(page.getByText('Preview:')).toBeVisible();
	await page.getByRole('button', { name: 'Confirm Import' }).click();

	await expect(page.locator('#profile-name')).toHaveText('default');
	await expect(page.locator('#rs3daily-table tr[data-task-id="daily-challenge"]')).toHaveAttribute(
		'data-completed',
		'true',
	);
	await expect(page.locator('#overview-table tr[data-task-id="daily-challenge"]')).toBeVisible();
});

test('pinned and hidden row state survives a reload', async ({ page }) => {
	await page.goto('/rs3/tasks');

	await hoverRow(page, 'daily-challenge');
	await taskRow(page, 'daily-challenge')
		.getByRole('button', { name: /Pin to overview/i })
		.click();
	await expect(page.locator('[aria-live="polite"]')).toHaveText('Daily Challenge pinned to Overview.');
	await hoverRow(page, 'jack-of-trades');
	await taskRow(page, 'jack-of-trades')
		.getByRole('button', { name: /Hide task/i })
		.click();
	await expect(page.locator('[aria-live="polite"]')).toHaveText('Jack of Trades hidden. Use Undo to restore it.');

	await expect(page.locator('#overview-table tr[data-task-id="daily-challenge"]')).toBeVisible();
	await expect(taskRow(page, 'jack-of-trades')).toHaveCount(0);

	await page.reload();

	await expect(page.locator('#overview-table tr[data-task-id="daily-challenge"]')).toBeVisible();
	await expect(taskRow(page, 'jack-of-trades')).toHaveCount(0);
});

test('hiding a row offers an undo action', async ({ page }) => {
	await page.goto('/rs3/tasks');
	await hoverRow(page, 'jack-of-trades');
	await taskRow(page, 'jack-of-trades')
		.getByRole('button', { name: /Hide task/i })
		.click();

	await expect(page.getByRole('status').filter({ hasText: 'Task hidden' })).toBeVisible();
	await expect(page.getByRole('row', { name: /Dailies .*1 hidden/ })).toBeVisible();
	await page.getByRole('status').getByRole('button', { name: 'Undo' }).click();
	await expect(taskRow(page, 'jack-of-trades')).toHaveCount(1);
});

test('hiding a completed row preserves its completion state', async ({ page }) => {
	await page.goto('/rs3/tasks');
	await openSettingsMenu(page);
	await page.locator('#show-completed').check();
	await page.locator('#save-settings-button').click();

	const row = taskRow(page, 'daily-challenge');
	await row.getByRole('button', { name: /Mark task complete/i }).click();
	await row.hover();
	await row.getByRole('button', { name: /Hide task/i }).click();
	await expect(row).toHaveCount(0);

	const completionState = await page.evaluate(() =>
		JSON.parse(localStorage.getItem('rsdailies:default:completed:rs3daily') || '{}'),
	);
	expect(completionState['daily-challenge']).toBe(true);
});

test('section restore-all restores every hidden row in that section', async ({ page }) => {
	await page.goto('/rs3/tasks');
	for (const taskId of ['daily-challenge', 'jack-of-trades']) {
		await hoverRow(page, taskId);
		await taskRow(page, taskId)
			.getByRole('button', { name: /Hide task/i })
			.click();
	}

	await page.locator('#rs3daily-table .section-panel-reset-button').click();
	const panel = page.locator('.tracker-header-menu').last();
	await panel.getByRole('button', { name: 'Restore all hidden' }).click();
	await expect(taskRow(page, 'daily-challenge')).toHaveCount(1);
	await expect(taskRow(page, 'jack-of-trades')).toHaveCount(1);
});

test('hide undo expires and leaves the row hidden', async ({ page }) => {
	await page.goto('/rs3/tasks');
	await hoverRow(page, 'jack-of-trades');
	await taskRow(page, 'jack-of-trades')
		.getByRole('button', { name: /Hide task/i })
		.click();
	await expect(page.getByRole('status').getByRole('button', { name: 'Undo' })).toBeVisible();
	await page.waitForTimeout(6500);
	await expect(page.getByRole('status').getByRole('button', { name: 'Undo' })).toHaveCount(0);
	await expect(taskRow(page, 'jack-of-trades')).toHaveCount(0);
});

test('pin toggling is idempotent and hide undo restores the prior pin state', async ({ page }) => {
	await page.goto('/rs3/tasks');
	await hoverRow(page, 'daily-challenge');
	const row = page.locator('#rs3daily-table tr[data-task-id="daily-challenge"]');
	const wikiLink = row.getByRole('link', { name: 'Daily Challenge' });
	await expect(wikiLink).toHaveAttribute('href', 'https://runescape.wiki/w/Challenge_System');
	await expect(wikiLink).toHaveAttribute('target', '_blank');
	await expect(wikiLink).toHaveAttribute('rel', /noopener/);

	await row.getByRole('button', { name: /Pin to overview/i }).click();
	await expect(page.locator('#overview-table tr[data-task-id="daily-challenge"]')).toHaveCount(1);
	await row.getByRole('button', { name: /Unpin from overview/i }).click();
	await expect(page.locator('#overview-table tr[data-task-id="daily-challenge"]')).toHaveCount(0);

	await row.getByRole('button', { name: /Pin to overview/i }).click();
	await row.getByRole('button', { name: /Hide task/i }).click();
	await expect(row).toHaveCount(0);
	await page.getByRole('status').getByRole('button', { name: 'Undo' }).click();
	await expect(row).toBeVisible();
	await row.hover();
	await expect(row.getByRole('button', { name: /Unpin from overview/i })).toBeVisible();
	await expect(page.locator('#overview-table tr[data-task-id="daily-challenge"]')).toHaveCount(1);
});

test('disabled server sync is surfaced in the UI and API', async ({ page, request }) => {
	await page.goto('/rs3/tasks');

	await openImportExport(page);
	await expect(
		page.getByText('Server backup is disabled for this build. Use Import / Export to move or back up data.'),
	).toBeVisible();

	const profileResponse = await request.get('/api/profile?profileName=preview-smoke');
	expect(profileResponse.status()).toBe(503);
	const profilePayload = await profileResponse.json();
	expect(profilePayload.success).toBeFalsy();
	expect(profilePayload.message).toContain('disabled');

	const penguinResponse = await request.get('/api/penguins');
	expect(penguinResponse.status()).not.toBe(404);
	const penguinPayload = await penguinResponse.json();
	expect(
		Boolean(penguinPayload?.Activepenguin?.length) || Array.isArray(penguinPayload?.failures) || penguinPayload?.error,
	).toBeTruthy();
});

test('canonical routes stay free of console errors', async ({ page }) => {
	const errors = [];
	page.on('console', (message) => {
		if (message.type() === 'error') errors.push(message.text());
	});

	for (const route of ['/rs3/tasks', '/rs3/gathering', '/rs3/timers', '/osrs/tasks', '/osrs/ironman']) {
		await page.goto(route);
	}

	expect(errors).toEqual([]);
});
