import { expect, test } from '@playwright/test';

const trackerRoutes = ['/rs3/tasks', '/rs3/gathering', '/rs3/timers', '/osrs/tasks', '/osrs/ironman'];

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

async function capture(page, surface) {
	const controls = await page.evaluate(visibleInteractiveSummary);
	const unnamed = controls.filter((control) => !control.name);
	const untargetedLinks = controls.filter((control) => control.tag === 'a' && !control.href);
	expect(unnamed, `${surface} has unnamed controls`).toEqual([]);
	expect(untargetedLinks, `${surface} has untargeted links`).toEqual([]);
	return {
		surface,
		count: controls.length,
		controls: controls.map(({ tag, name }) => `${tag}: ${name}`),
	};
}

async function openDetails(page, selector) {
	const details = page.locator(selector);
	if (!(await details.count())) return false;
	if (!(await details.evaluate((element) => element.open))) await details.locator('> summary').click();
	return true;
}

async function closeSurface(page) {
	await page.keyboard.press('Escape');
}

test('control inventory covers every canonical route and shared interactive surface', async ({ page }) => {
	const report = [];

	await page.goto('/');
	await expect(page.locator('#game-selection-title')).toBeVisible();
	report.push(await capture(page, 'landing route'));

	for (const route of trackerRoutes) {
		await page.goto(route);
		await expect(page.locator('#dashboard-root')).toHaveAttribute('data-hydration-status', 'ready');
		report.push(await capture(page, `${route} · route baseline`));

		for (const [selector, label] of [
			['.ds-insights-drawer', 'dashboard insights'],
			['.ds-extensions-drawer', 'community extensions'],
			['.ds-command-guide', 'novice command guide'],
		]) {
			if (await openDetails(page, selector)) report.push(await capture(page, `${route} · ${label}`));
		}

		const navSurfaces = [
			['More Resources', 'shared resource menu'],
			[/Profiles/i, 'profile surface'],
			['Settings', 'settings surface'],
			['Import / Export', 'import/export surface'],
		];
		for (const [name, label] of navSurfaces) {
			const trigger = page.getByRole('button', { name });
			if (!(await trigger.count())) continue;
			await trigger.click();
			report.push(await capture(page, `${route} · ${label}`));
			await closeSurface(page);
		}

		const widgetTrigger = page.getByRole('button', { name: 'Customize dashboard widgets' });
		if (await widgetTrigger.count()) {
			await widgetTrigger.click();
			report.push(await capture(page, `${route} · dashboard widget controls`));
			await closeSurface(page);
		}

		const columnTrigger = page.getByRole('button', { name: 'Choose visible columns' }).first();
		if (await columnTrigger.count()) {
			await columnTrigger.click();
			report.push(await capture(page, `${route} · column visibility controls`));
			await closeSurface(page);
		}

		const customTaskTrigger = page.getByRole('button', { name: /Add task/i });
		if (await customTaskTrigger.count()) {
			await customTaskTrigger.click();
			report.push(await capture(page, `${route} · custom task editor`));
			await closeSurface(page);
		}

		const actionTrigger = page.getByRole('button', { name: 'Open task actions' }).first();
		if (await actionTrigger.count()) {
			await actionTrigger.click();
			report.push(await capture(page, `${route} · section task actions`));
			await closeSurface(page);
		}
	}

	const surfaceNames = new Set(report.map(({ surface }) => surface));
	expect(surfaceNames.has('landing route')).toBe(true);
	for (const route of trackerRoutes) expect(surfaceNames.has(`${route} · route baseline`)).toBe(true);
	for (const requiredSurface of [
		'profile surface',
		'settings surface',
		'import/export surface',
		'community extensions',
		'custom task editor',
	]) {
		expect([...surfaceNames].some((surface) => surface.endsWith(`· ${requiredSurface}`))).toBe(true);
	}

	console.log(`[control-inventory] ${JSON.stringify(report)}`);
});
