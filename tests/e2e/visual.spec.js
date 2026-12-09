import { expect, test } from '@playwright/test';

test('core tracker components keep visual snapshots', async ({ page }) => {
	await page.goto('/rs3/tasks');
	await expect(page.locator('#dashboard-root')).toHaveAttribute('data-hydration-status', 'ready');

	await expect(page.locator('#main-nav')).toHaveScreenshot('rs3-main-navigation.png', {
		animations: 'disabled',
	});
	await expect(page.locator('#rs3daily-table')).toHaveScreenshot('rs3-daily-table.png', {
		animations: 'disabled',
		mask: [page.locator('.countdown'), page.locator('.activity_duration_note')],
	});
});
