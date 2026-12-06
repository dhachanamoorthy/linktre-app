import { expect, test } from '@playwright/test';
import { linkRowTitles, loginWithPhone, uniqueName } from './helpers';

/** Phone-sized smoke test of the dashboard (runs in the "mobile" project only). */
test('the main flow works on a phone screen', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile project only');
  await loginWithPhone(page);

  await page.getByRole('button', { name: 'Create a page' }).click();
  const dialog = page.getByRole('dialog', { name: 'New page' });
  await dialog.getByLabel('Page name').fill(uniqueName('phone'));
  await expect(dialog.getByText('Available')).toBeVisible();
  await dialog.getByRole('button', { name: 'Create' }).click();
  await expect(page).toHaveURL(/\/trees\/\w+$/);

  await page.getByRole('button', { name: 'Add link' }).click();
  await page.getByLabel('Title').fill('Portfolio');
  await page.getByLabel('URL').fill('portfolio.example.com');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect.poll(() => linkRowTitles(page)).toEqual(['Portfolio']);

  // Nothing overflows sideways.
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.getByRole('tab', { name: 'Appearance' }).click();
  await page.getByRole('button', { name: 'Forest' }).click();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('All changes saved')).toBeVisible();

  await page.getByRole('button', { name: 'Share' }).click();
  await expect(page.getByRole('dialog').locator('canvas')).toBeVisible();
});
