import { expect, test } from '@playwright/test';
import { API_URL, keyboardMove, linkRow, linkRowTitles, loginWithPhone, newPhoneUser, previewLinkTitles, seedTree } from './helpers';

test.describe('tree editor: links', () => {
  test('add a link: validation, https added, preview updates', async ({ page }) => {
    const user = await newPhoneUser();
    const { tree } = await seedTree(user, { title: 'Links test' });
    await loginWithPhone(page, user.phone);
    await page.goto(`/trees/${tree.id}`);

    await expect(page.getByText('No links yet. Add your first one above.')).toBeVisible();
    await expect(page.getByLabel('Page preview')).toContainText('Your links will appear here');

    await page.getByRole('button', { name: 'Add link' }).click();
    const form = page.locator('form').filter({ has: page.getByRole('button', { name: 'Add' }) });

    // Empty title and bad URL are both rejected client-side.
    await form.getByLabel('URL').fill('not a url');
    await form.getByRole('button', { name: 'Add' }).click();
    await expect(form.getByText('Enter a web address like example.com')).toBeVisible();
    await expect(form.getByLabel('Title')).toHaveAttribute('aria-invalid', 'true');

    await form.getByLabel('URL').fill('javascript:alert(1)');
    await form.getByLabel('Title').fill('Evil');
    await form.getByRole('button', { name: 'Add' }).click();
    await expect(form.getByText('Enter a web address like example.com')).toBeVisible();

    await form.getByLabel('URL').fill('github.com/someone');
    await form.getByRole('button', { name: 'Add' }).click();

    const row = linkRow(page, 'Evil');
    await expect(row).toContainText('https://github.com/someone');
    await expect(page.getByRole('tab', { name: 'Links (1)' })).toBeVisible();
    expect(await previewLinkTitles(page)).toEqual(['Evil']);
    await expect(page.getByLabel('Page preview').getByRole('link', { name: 'Evil' })).toHaveAttribute(
      'href',
      'https://github.com/someone',
    );

    // Persisted.
    await page.reload();
    await expect(page.getByTestId('link-row')).toHaveCount(1);
  });

  test('edit a link inline, or cancel the edit', async ({ page }) => {
    const user = await newPhoneUser();
    const { tree } = await seedTree(user, { links: ['Old title'] });
    await loginWithPhone(page, user.phone);
    await page.goto(`/trees/${tree.id}`);

    const row = page.getByTestId('link-row');
    await row.getByRole('button', { name: 'Edit link' }).click();
    await row.getByLabel('Title').fill('Discarded');
    await row.getByRole('button', { name: 'Cancel' }).click();
    await expect(row).toContainText('Old title');

    await row.getByRole('button', { name: 'Edit link' }).click();
    await row.getByLabel('Title').fill('New title');
    await row.getByLabel('URL').fill('new.example.org/path');
    await row.getByRole('button', { name: 'Save' }).click();
    await expect(row).toContainText('New title');
    await expect(row).toContainText('https://new.example.org/path');

    await page.reload();
    await expect(page.getByTestId('link-row')).toContainText('New title');
    expect(await previewLinkTitles(page)).toEqual(['New title']);
  });

  test('hide and show a link', async ({ page }) => {
    const user = await newPhoneUser();
    const { tree } = await seedTree(user, { links: ['Shown', 'Hidden'] });
    await loginWithPhone(page, user.phone);
    await page.goto(`/trees/${tree.id}`);

    const toggle = linkRow(page, 'Hidden').getByRole('switch', { name: 'Visible on page' });
    await expect(toggle).toBeChecked();
    await toggle.click();
    await expect(toggle).not.toBeChecked();
    expect(await previewLinkTitles(page)).toEqual(['Shown']);

    await page.reload();
    const after = linkRow(page, 'Hidden').getByRole('switch', { name: 'Visible on page' });
    await expect(after).not.toBeChecked();
    await after.click();
    await expect(page.getByLabel('Page preview').getByRole('link')).toHaveCount(2);
  });

  test('delete a link after confirming', async ({ page }) => {
    const user = await newPhoneUser();
    const { tree } = await seedTree(user, { links: ['Stay', 'Go'] });
    await loginWithPhone(page, user.phone);
    await page.goto(`/trees/${tree.id}`);

    const go = linkRow(page, 'Go');
    await go.getByRole('button', { name: 'Delete link' }).click();
    await page.getByRole('dialog', { name: 'Delete "Go"?' }).getByRole('button', { name: 'Cancel' }).click();
    await expect(go).toBeVisible();

    await go.getByRole('button', { name: 'Delete link' }).click();
    await page.getByRole('dialog', { name: 'Delete "Go"?' }).getByRole('button', { name: 'Delete' }).click();
    await expect(go).toBeHidden();
    await expect(page.getByRole('tab', { name: 'Links (1)' })).toBeVisible();
    await page.reload();
    await expect.poll(() => linkRowTitles(page)).toEqual(['Stay']);
  });

  test('reorder with the keyboard; order is saved', async ({ page }) => {
    const user = await newPhoneUser();
    const { tree } = await seedTree(user, { links: ['A', 'B', 'C'] });
    await loginWithPhone(page, user.phone);
    await page.goto(`/trees/${tree.id}`);
    await expect(page.getByTestId('link-row')).toHaveCount(3);

    const saved = page.waitForResponse((r) => r.url().endsWith('/links/order') && r.request().method() === 'PUT');
    await keyboardMove(page, 'C', -2);
    expect((await saved).ok()).toBe(true);

    await expect.poll(() => linkRowTitles(page)).toEqual(['C', 'A', 'B']);
    expect(await previewLinkTitles(page)).toEqual(['C', 'A', 'B']);
    await page.reload();
    await expect.poll(() => linkRowTitles(page)).toEqual(['C', 'A', 'B']);
  });

  test('reorder with the mouse', async ({ page }) => {
    const user = await newPhoneUser();
    const { tree } = await seedTree(user, { links: ['A', 'B', 'C'] });
    await loginWithPhone(page, user.phone);
    await page.goto(`/trees/${tree.id}`);

    const handle = page.getByRole('button', { name: 'Reorder A' });
    const target = linkRow(page, 'C');
    const from = (await handle.boundingBox())!;
    const to = (await target.boundingBox())!;
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(from.x + from.width / 2, from.y + 20, { steps: 5 });
    await page.mouse.move(from.x + from.width / 2, to.y + to.height - 5, { steps: 15 });
    await page.mouse.up();

    await expect.poll(() => linkRowTitles(page)).toEqual(['B', 'C', 'A']);
    await page.reload();
    await expect.poll(() => linkRowTitles(page)).toEqual(['B', 'C', 'A']);
  });

  test('a failed save rolls back and explains why', async ({ page }) => {
    const user = await newPhoneUser();
    const { tree } = await seedTree(user, { links: ['A', 'B'] });
    await loginWithPhone(page, user.phone);
    await page.goto(`/trees/${tree.id}`);

    await page.route(`${API_URL}/trees/${tree.id}/links/order`, (route) =>
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ status: 500, code: 'INTERNAL_ERROR', msg: 'Internal server error', data: null }),
      }),
    );
    await keyboardMove(page, 'B', -1);

    await expect(page.getByText('Internal server error')).toBeVisible();
    await expect.poll(() => linkRowTitles(page)).toEqual(['A', 'B']);

    // Same for a toggle that the server rejects.
    await page.route(`${API_URL}/trees/${tree.id}/links/*`, (route) =>
      route.request().method() === 'PATCH'
        ? route.fulfill({
            status: 403,
            contentType: 'application/json',
            body: JSON.stringify({ status: 403, code: 'TREE_FORBIDDEN', msg: 'You do not own this page', data: null }),
          })
        : route.fallback(),
    );
    const toggle = linkRow(page, 'A').getByRole('switch');
    await toggle.click();
    await expect(page.getByText('You do not own this page')).toBeVisible();
    await expect(toggle).toBeChecked();
  });

  test('the editor works from a direct link and remembers the tab in the URL', async ({ page }) => {
    const user = await newPhoneUser();
    const { tree } = await seedTree(user, { links: ['A'] });
    await loginWithPhone(page, user.phone);
    await page.goto(`/trees/${tree.id}?tab=analytics`);
    await expect(page.getByRole('tab', { name: 'Analytics' })).toHaveAttribute('aria-selected', 'true');
    await page.getByRole('tab', { name: 'Appearance' }).click();
    await expect(page).toHaveURL(/tab=appearance/);
    await page.getByRole('tab', { name: /Links/ }).click();
    await expect(page).not.toHaveURL(/tab=/);
  });
});
