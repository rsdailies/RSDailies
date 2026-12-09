import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const canonicalRoutes = ['/rs3/tasks', '/rs3/gathering', '/rs3/timers', '/osrs/tasks', '/osrs/ironman'];

test('canonical routes have no critical axe violations', async ({ page }) => {
	for (const route of canonicalRoutes) {
		await page.goto(route);
		const accessibilityScanResults = await new AxeBuilder({ page }).analyze();
		const criticalViolations = accessibilityScanResults.violations.filter(
			(violation) => violation.impact === 'critical',
		);
		expect(criticalViolations, `Critical accessibility violations found on ${route}`).toEqual([]);
		await expect(page.locator('h1')).toHaveCount(1);
	}
});

test('import export dialog is labeled and has no critical axe violations', async ({ page }) => {
	await page.goto('/rs3/tasks');
	await page.getByRole('button', { name: /Import \/ Export/i }).click();
	await expect(page.locator('#token-modal [role="dialog"]')).toHaveAttribute('aria-labelledby', 'token-modal-title');

	const accessibilityScanResults = await new AxeBuilder({ page }).include('#token-modal').analyze();
	const criticalViolations = accessibilityScanResults.violations.filter((violation) => violation.impact === 'critical');
	expect(criticalViolations).toEqual([]);
});

async function expectNoCriticalViolations(page, scope, label) {
	const results = await new AxeBuilder({ page }).include(scope).analyze();
	const criticalViolations = results.violations.filter((violation) => violation.impact === 'critical');
	expect(criticalViolations, `Critical accessibility violations found in ${label}`).toEqual([]);
}

test('open shared drawers, menus, and modals have no critical axe violations', async ({ page }) => {
	for (const route of ['/rs3/tasks', '/osrs/tasks']) {
		await page.goto(route);
		await expect(page.locator('#dashboard-root')).toHaveAttribute('data-hydration-status', 'ready');

		await page.locator('.ds-insights-drawer > summary').click();
		await expectNoCriticalViolations(page, '.ds-insights-drawer', `${route} dashboard drawer`);

		await page.getByRole('button', { name: 'Customize dashboard widgets' }).click();
		await expectNoCriticalViolations(page, '.dashboard-layout-menu', `${route} dashboard widget dialog`);
		await page.keyboard.press('Escape');

		await page.locator('.ds-insights-drawer > summary').click();
		const extensions = page.locator('.ds-extensions-drawer');
		await page.locator('.ds-extensions-drawer > summary').click();
		await expectNoCriticalViolations(page, '.ds-extensions-drawer', `${route} extensions drawer`);

		await extensions.getByRole('button', { name: 'Add task' }).click();
		await expectNoCriticalViolations(page, '[role="dialog"]', `${route} custom task dialog`);
		await page.getByRole('dialog', { name: 'Add custom task' }).getByRole('button', { name: 'Cancel' }).click();
		await page.locator('.ds-extensions-drawer > summary').click();

		await page.getByRole('button', { name: 'More Resources' }).click();
		await expectNoCriticalViolations(page, '#resources-control', `${route} resource menu`);
		await page.keyboard.press('Escape');

		await page.getByRole('button', { name: /Profiles/i }).click();
		await expectNoCriticalViolations(page, '#profile-control', `${route} profile dialog`);
		await page.keyboard.press('Escape');

		await page.getByRole('button', { name: 'Settings' }).click();
		await expectNoCriticalViolations(page, '#settings-control', `${route} settings dialog`);
		await page.keyboard.press('Escape');
	}

	await page.goto('/rs3/tasks');
	await expect(page.locator('#dashboard-root')).toHaveAttribute('data-hydration-status', 'ready');
	const columnMenuTrigger = page.locator('.column-visibility-menu-shell button').first();
	await columnMenuTrigger.click();
	await expectNoCriticalViolations(page, '.column-visibility-menu', 'column visibility menu');
	await page.keyboard.press('Escape');

	const resetMenuTrigger = page.locator('.section-panel-reset-button').first();
	await resetMenuTrigger.click();
	await expectNoCriticalViolations(page, '.tracker-header-menu', 'section reset menu');
});
