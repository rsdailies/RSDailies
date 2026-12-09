import { expect, test } from '@playwright/test';

test('core tracker components keep visual snapshots', async ({ page }) => {
	await page.goto('/rs3/tasks');
	await expect(page.locator('#dashboard-root')).toHaveAttribute('data-hydration-status', 'ready');

	if (process.platform !== 'win32') {
		const geometry = await page.evaluate(() => {
			const navigation = document.querySelector('#main-nav')?.getBoundingClientRect();
			const table = document.querySelector('#rs3daily-table')?.getBoundingClientRect();
			return {
				navigationWidth: navigation?.width || 0,
				tableWidth: table?.width || 0,
				viewportWidth: document.documentElement.clientWidth,
			};
		});
		expect(geometry.navigationWidth).toBeGreaterThan(0);
		expect(geometry.tableWidth).toBeGreaterThan(0);
		expect(geometry.tableWidth).toBeLessThanOrEqual(geometry.viewportWidth);
		return;
	}

	await expect(page.locator('#main-nav')).toHaveScreenshot('rs3-main-navigation.png', {
		animations: 'disabled',
	});
	await expect(page.locator('#rs3daily-table')).toHaveScreenshot('rs3-daily-table.png', {
		animations: 'disabled',
		mask: [page.locator('.countdown'), page.locator('.activity_duration_note')],
	});
});
