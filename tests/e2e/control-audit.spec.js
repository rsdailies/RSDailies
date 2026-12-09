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

test('control audit: dashboard widget menu exposes reversible actions', async ({ page }) => {
	await page.goto('/osrs/tasks');
	await page.locator('.ds-insights-drawer > summary').click();

	const center = page.locator('.ds-command-center');
	await center.getByRole('button', { name: 'Customize dashboard widgets' }).click();
	const menu = page.getByRole('menu');
	await expect(menu).toBeVisible();
	await expect(menu.getByRole('checkbox', { name: 'Next best route' })).toBeVisible();
	await expect(menu.getByRole('checkbox', { name: 'Stage requirements' })).toBeVisible();
	await expect(menu.getByRole('button', { name: 'Reset dashboard layout' })).toBeVisible();

	await page.keyboard.press('Escape');
	await expect(menu).toBeHidden();
});

test('control audit: profile and settings controls expose novice-safe labels', async ({ page }) => {
	await page.goto('/rs3/tasks');

	await page.getByRole('button', { name: /Profiles/i }).click();
	await expect(page.getByLabel('New profile name')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Create profile' })).toBeVisible();
	await page.keyboard.press('Escape');

	await page.getByRole('button', { name: 'Settings' }).click();
	await expect(page.getByLabel('Split Dailies')).toBeVisible();
	await expect(page.getByLabel('Reset timezone')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Save' })).toBeVisible();
});
