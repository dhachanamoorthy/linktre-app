import { expect, test } from '@playwright/test';
import { linkRow, linkRowTitles, loginWithPhone, newPhoneUser, seedTree, uniqueName } from './helpers';

/** Smallest common phone width (iPhone SE 1st gen, small Androids). */
test('link rows stay readable at 320px wide', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile project only');
  const user = await newPhoneUser();
  const { tree } = await seedTree(user, { links: ['Portfolio'] });
  await page.setViewportSize({ width: 320, height: 700 });
  await loginWithPhone(page, user.phone);
  await page.goto(`/trees/${tree.id}`);

  const title = linkRow(page, 'Portfolio').getByText('Portfolio', { exact: true });
  await expect(title).toBeVisible();
  // Not cut down to "P…": the controls sit on their own line on phones.
  expect(await title.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  // Touch targets are at least 44px.
  const del = (await linkRow(page, 'Portfolio').getByRole('button', { name: 'Delete link' }).boundingBox())!;
  expect(Math.min(del.width, del.height)).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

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
