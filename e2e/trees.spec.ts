import { expect, test } from '@playwright/test';
import { loginWithPhone, newPhoneUser, seedTree, SITE_URL, uniqueName } from './helpers';

test.describe('trees list', () => {
  test('a new user sees the empty state and creates a first tree', async ({ page }) => {
    await loginWithPhone(page);
    await expect(page.getByRole('heading', { name: 'Your pages' })).toBeVisible();
    await expect(page.getByText('No pages yet')).toBeVisible();

    await page.getByRole('button', { name: 'Create a page' }).click();
    const dialog = page.getByRole('dialog', { name: 'New page' });
    const name = uniqueName('first');
    await dialog.getByLabel('Page name').fill(name);
    await expect(dialog.getByText('Available')).toBeVisible();
    await dialog.getByLabel('Title (optional)').fill('My First Tree');
    await dialog.getByRole('button', { name: 'Create' }).click();

    await expect(page).toHaveURL(/\/trees\/\w+$/);
    await expect(page.getByRole('heading', { name: 'My First Tree' })).toBeVisible();

    await page.getByRole('link', { name: 'Back to pages' }).click();
    const card = page.getByTestId('tree-card').filter({ hasText: 'My First Tree' });
    await expect(card).toContainText(name);
    await expect(card.getByLabel('Links')).toBeVisible();
  });

  test('the name field explains every rule as you type', async ({ page }) => {
    const other = await newPhoneUser();
    const { tree: taken } = await seedTree(other);
    await loginWithPhone(page);

    await page.getByRole('button', { name: 'New page' }).click();
    const dialog = page.getByRole('dialog', { name: 'New page' });
    const field = dialog.getByLabel('Page name');
    const create = dialog.getByRole('button', { name: 'Create' });

    await field.fill('ab');
    await expect(dialog.getByText(/Use 3-30 characters/)).toBeVisible();
    await expect(create).toBeDisabled();

    await field.fill('bad.name');
    await expect(dialog.getByText(/Use 3-30 characters/)).toBeVisible();

    await field.fill('admin');
    await expect(dialog.getByText('This name is reserved')).toBeVisible();
    await expect(create).toBeDisabled();

    await field.fill(taken.name);
    await expect(dialog.getByText('This name is already taken')).toBeVisible();
    await expect(create).toBeDisabled();

    // Typed spaces become dashes and capitals are lowered.
    await field.fill('');
    await field.pressSequentially('My Cool Page');
    await expect(field).toHaveValue('my-cool-page');

    await field.fill(uniqueName('ok'));
    await expect(dialog.getByText('Available')).toBeVisible();
    await expect(create).toBeEnabled();

    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText('No pages yet')).toBeVisible();
  });

  test('cards show stats, newest first', async ({ page }) => {
    const user = await newPhoneUser();
    await seedTree(user, { title: 'Older', links: ['A', 'B'] });
    await seedTree(user, { title: 'Newer', links: ['A'] });
    await loginWithPhone(page, user.phone);

    const cards = page.getByTestId('tree-card');
    await expect(cards).toHaveCount(2);
    await expect(cards.nth(0)).toContainText('Newer');
    await expect(cards.nth(1)).toContainText('Older');
    await expect(cards.nth(1).getByLabel('Links')).toHaveText('2');
    await expect(cards.nth(1).getByLabel('Page views')).toHaveText('0');
    await expect(cards.nth(1).getByLabel('Link clicks')).toHaveText('0');
  });

  test('share dialog: link, copy, QR download, open', async ({ page }) => {
    const user = await newPhoneUser();
    const { tree } = await seedTree(user, { title: 'Sharable' });
    await loginWithPhone(page, user.phone);

    await page.getByTestId('tree-card').filter({ hasText: 'Sharable' }).getByRole('button', { name: 'Share' }).click();
    const dialog = page.getByRole('dialog', { name: 'Share Sharable' });
    const url = `${SITE_URL}/${tree.name}`;
    await expect(dialog.getByLabel('Your link')).toHaveValue(url);
    await expect(dialog.locator('canvas')).toBeVisible();

    await dialog.getByRole('button', { name: 'Copy link' }).click();
    await expect(page.getByText('Link copied')).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(url);

    const download = page.waitForEvent('download');
    await dialog.getByRole('button', { name: 'QR code' }).click();
    expect((await download).suggestedFilename()).toBe(`linkpost-${tree.name}-qr.png`);

    await expect(dialog.getByRole('link', { name: 'Open' })).toHaveAttribute('href', url);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('delete asks first; cancel keeps the tree', async ({ page }) => {
    const user = await newPhoneUser();
    await seedTree(user, { title: 'Keep me' });
    await seedTree(user, { title: 'Remove me', links: ['A'] });
    await loginWithPhone(page, user.phone);

    const target = page.getByTestId('tree-card').filter({ hasText: 'Remove me' });
    await target.getByRole('button', { name: 'Delete' }).click();
    const confirm = page.getByRole('dialog', { name: 'Delete "Remove me"?' });
    await expect(confirm).toContainText('1 links');
    await confirm.getByRole('button', { name: 'Cancel' }).click();
    await expect(target).toBeVisible();

    await target.getByRole('button', { name: 'Delete' }).click();
    await confirm.getByRole('button', { name: 'Delete' }).click();
    await expect(target).toBeHidden();
    await page.reload();
    await expect(page.getByTestId('tree-card')).toHaveCount(1);
    await expect(page.getByTestId('tree-card')).toContainText('Keep me');
  });

  test('the 11th tree is refused with a clear message', async ({ page }) => {
    const user = await newPhoneUser();
    for (let i = 0; i < 10; i++) await seedTree(user, { title: `T${i}` });
    await loginWithPhone(page, user.phone);
    await expect(page.getByTestId('tree-card')).toHaveCount(10);

    await page.getByRole('button', { name: 'New page' }).click();
    const dialog = page.getByRole('dialog', { name: 'New page' });
    await dialog.getByLabel('Page name').fill(uniqueName('eleven'));
    await expect(dialog.getByText('Available')).toBeVisible();
    await dialog.getByRole('button', { name: 'Create' }).click();
    await expect(dialog.getByRole('alert')).toContainText('You can have at most 10 pages');
  });

  test("another user's tree cannot be opened", async ({ page }) => {
    const other = await newPhoneUser();
    const { tree } = await seedTree(other, { title: 'Private' });
    await loginWithPhone(page);
    await page.goto(`/trees/${tree.id}`);
    await expect(page.getByRole('alert')).toContainText('You do not own this page');
    await expect(page.getByText('Private')).toBeHidden();
    await page.getByRole('link', { name: 'Back to pages' }).click();
    await expect(page).toHaveURL(/\/trees$/);
  });

  test('a missing tree shows an error', async ({ page }) => {
    await loginWithPhone(page);
    await page.goto('/trees/doesNotExist123');
    await expect(page.getByRole('alert')).toContainText('Page not found');
  });
});
