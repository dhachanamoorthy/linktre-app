import { expect, test } from '@playwright/test';
import {
  API_URL,
  keyboardMove,
  linkRow,
  linkRowTitles,
  loginWithPhone,
  newPhoneUser,
  previewLinkTitles,
  seedTree,
  SITE_URL,
} from './helpers';

/** A `datetime-local` value `hours` from now, in this machine's time zone (the browser's too). */
const localInput = (hours: number) => {
  const d = new Date(Date.now() + hours * 3_600_000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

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
    const saved = page.waitForResponse((r) => r.request().method() === 'PATCH' && r.url().includes('/links/'));
    await row.getByRole('button', { name: 'Save' }).click();
    await expect(row).toContainText('New title');
    await expect(row).toContainText('https://new.example.org/path');
    expect((await saved).ok()).toBe(true); // the row updates first: wait for the server before reloading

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
    const saved = page.waitForResponse((r) => r.request().method() === 'PATCH' && r.url().includes('/links/'));
    await toggle.click();
    await expect(toggle).not.toBeChecked();
    expect(await previewLinkTitles(page)).toEqual(['Shown']);
    expect((await saved).ok()).toBe(true);

    await page.reload();
    const after = linkRow(page, 'Hidden').getByRole('switch', { name: 'Visible on page' });
    await expect(after).not.toBeChecked();
    await after.click();
    await expect(page.getByLabel('Page preview').getByRole('link')).toHaveCount(2);
  });

  test('section headers, dividers and featured links: editor, preview and public page', async ({ page, request }) => {
    const user = await newPhoneUser();
    const { tree, links } = await seedTree(user, { links: ['Shop'] });
    await loginWithPhone(page, user.phone);
    await page.goto(`/trees/${tree.id}`);

    // A header needs only a title.
    await page.getByRole('button', { name: 'Add header' }).click();
    const form = page.locator('form').filter({ has: page.getByRole('button', { name: 'Add' }) });
    await expect(form.getByLabel('URL')).toHaveCount(0);
    await form.getByRole('button', { name: 'Add' }).click();
    await expect(form.getByLabel('Header text')).toHaveAttribute('aria-invalid', 'true');
    await form.getByLabel('Header text').fill('My picks');
    await form.getByRole('button', { name: 'Add' }).click();
    await expect(linkRow(page, 'My picks')).toContainText('Section header');

    // A divider is added straight away.
    await page.getByRole('button', { name: 'Add divider' }).click();
    await expect(page.getByTestId('link-row')).toHaveCount(3);
    // The tab counts plain links only, like the page's linkCount.
    await expect(page.getByRole('tab', { name: 'Links (1)' })).toBeVisible();
    const divider = page.getByTestId('link-row').nth(2);
    await expect(divider).toContainText('Divider');
    await expect(divider.getByRole('button', { name: 'Edit link' })).toHaveCount(0);
    await expect(divider.getByRole('button', { name: 'Featured' })).toHaveCount(0);

    // Edit the header's title: no URL field. (By position: in edit mode the title is inside an input.)
    const header = page.getByTestId('link-row').nth(1);
    await expect(header).toContainText('My picks');
    await expect(header.getByRole('button', { name: 'Featured' })).toHaveCount(0);
    await header.getByRole('button', { name: 'Edit link' }).click();
    await expect(header.getByLabel('URL')).toHaveCount(0);
    await header.getByLabel('Header text').fill('Favourites');
    await header.getByRole('button', { name: 'Save' }).click();
    await expect(linkRow(page, 'Favourites')).toBeVisible();

    // Feature the link.
    const star = linkRow(page, 'Shop').getByRole('button', { name: 'Featured' });
    await expect(star).toHaveAttribute('aria-pressed', 'false');
    const featured = page.waitForResponse(
      (r) => r.request().method() === 'PATCH' && Boolean(r.request().postData()?.includes('"featured"')),
    );
    await star.click();
    await expect(star).toHaveAttribute('aria-pressed', 'true');
    expect((await featured).ok()).toBe(true);
    const preview = page.getByLabel('Page preview');
    await expect(preview.getByText('Favourites', { exact: true })).toBeVisible();
    await expect(preview.locator('hr')).toHaveCount(1);
    await expect(preview.getByRole('link', { name: 'Shop' })).toHaveClass(/lp-featured/);

    // Saved: the order is link, header, divider; reload keeps it.
    await page.reload();
    await expect(linkRow(page, 'Shop').getByRole('button', { name: 'Featured' })).toHaveAttribute('aria-pressed', 'true');
    const all = await user.call<{ id: string; type: string; featured: boolean }[]>('GET', `/trees/${tree.id}/links`);
    expect(all.map((l) => [l.type, l.featured])).toEqual([
      ['link', true],
      ['header', false],
      ['divider', false],
    ]);

    // Public page: the header is a heading, the divider a rule, only the link is clickable.
    await page.goto(`${SITE_URL}/${tree.name}`);
    await expect(page.getByRole('heading', { level: 2, name: 'Favourites' })).toBeVisible();
    await expect(page.locator('.lp-divider hr')).toHaveCount(1);
    const buttons = page.getByRole('listitem').getByRole('link');
    await expect(buttons).toHaveText(['Shop']);
    await expect(buttons.first()).toHaveClass(/lp-featured/);
    expect(await buttons.first().evaluate((el) => getComputedStyle(el).outlineStyle)).toBe('solid');
    const headerRedirect = await request.get(`${API_URL}/r/${tree.id}/${all[1].id}`, { maxRedirects: 0 });
    expect(headerRedirect.status()).toBe(404);
    const linkRedirect = await request.get(`${API_URL}/r/${tree.id}/${links[0].id}`, { maxRedirects: 0 });
    expect(linkRedirect.status()).toBe(302);

    // Unfeature and delete the divider from the editor.
    await page.goto(`/trees/${tree.id}`);
    await linkRow(page, 'Shop').getByRole('button', { name: 'Featured' }).click();
    await expect(linkRow(page, 'Shop').getByRole('button', { name: 'Featured' })).toHaveAttribute('aria-pressed', 'false');
    await page.getByTestId('link-row').nth(2).getByRole('button', { name: 'Delete link' }).click();
    await page.getByRole('dialog', { name: 'Delete this divider?' }).getByRole('button', { name: 'Delete' }).click();
    await expect(page.getByTestId('link-row')).toHaveCount(2);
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
    // The list and the tab count update before the server answers: reloading earlier would cancel the delete.
    const deleted = page.waitForResponse((r) => r.request().method() === 'DELETE' && r.url().includes('/links/'));
    await page.getByRole('dialog', { name: 'Delete "Go"?' }).getByRole('button', { name: 'Delete' }).click();
    await expect(go).toBeHidden();
    await expect(page.getByRole('tab', { name: 'Links (1)' })).toBeVisible();
    expect((await deleted).ok()).toBe(true);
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
    const saved = page.waitForResponse((r) => r.url().endsWith('/links/order') && r.request().method() === 'PUT');
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(from.x + from.width / 2, from.y + 20, { steps: 5 });
    await page.mouse.move(from.x + from.width / 2, to.y + to.height - 5, { steps: 15 });
    await page.mouse.up();

    await expect.poll(() => linkRowTitles(page)).toEqual(['B', 'C', 'A']);
    expect((await saved).ok()).toBe(true);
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

  test('schedule a link: status chip, preview and public page follow the window', async ({ page }) => {
    const user = await newPhoneUser();
    const { tree } = await seedTree(user, { links: ['Always', 'Launch'] });
    await loginWithPhone(page, user.phone);
    await page.goto(`/trees/${tree.id}`);
    const publicTitles = async () => {
      const visitor = await page.context().newPage();
      await visitor.goto(`${SITE_URL}/${tree.name}`);
      const titles = await visitor.getByRole('listitem').getByRole('link').allInnerTexts();
      await visitor.close();
      return titles;
    };

    const row = linkRow(page, 'Launch');
    const dialog = page.getByRole('dialog');
    const tomorrow = localInput(24);
    await row.getByRole('button', { name: 'Schedule' }).click();
    await expect(dialog.getByRole('button', { name: 'Clear schedule' })).toBeDisabled();

    // The end must be after the start.
    await dialog.getByLabel('Show from').fill(tomorrow);
    await dialog.getByLabel('Show until').fill(localInput(2));
    await expect(dialog.getByText('Must be after the start')).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Save' })).toBeDisabled();

    // Starts tomorrow: scheduled, hidden from visitors, still listed in the editor.
    await dialog.getByLabel('Show until').fill('');
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();
    await expect(row.getByText('Scheduled', { exact: true })).toBeVisible();
    expect(await previewLinkTitles(page)).toEqual(['Always']);
    await expect.poll(publicTitles).toEqual(['Always']);

    // Saved in UTC and shown back in local time.
    await page.reload();
    await expect(row.getByText('Scheduled', { exact: true })).toBeVisible();
    await row.getByRole('button', { name: 'Schedule' }).click();
    await expect(dialog.getByLabel('Show from')).toHaveValue(tomorrow);

    // In the window with an end: "Live until …", visible again.
    await dialog.getByLabel('Show from').fill(localInput(-1));
    await dialog.getByLabel('Show until').fill(localInput(3));
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(row.getByText(/^Live until /)).toBeVisible();
    await expect.poll(() => previewLinkTitles(page)).toEqual(['Always', 'Launch']);
    await expect.poll(publicTitles).toEqual(['Always', 'Launch']);

    // Ended: expired, hidden, but kept in the editor.
    await row.getByRole('button', { name: 'Schedule' }).click();
    await dialog.getByLabel('Show from').fill(localInput(-3));
    await dialog.getByLabel('Show until').fill(localInput(-1));
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(row.getByText('Expired', { exact: true })).toBeVisible();
    await expect.poll(() => previewLinkTitles(page)).toEqual(['Always']);
    await expect.poll(publicTitles).toEqual(['Always']);
    await expect(page.getByTestId('link-row')).toHaveCount(2);

    // Clearing the schedule makes it an ordinary link again.
    await row.getByRole('button', { name: 'Schedule' }).click();
    await dialog.getByRole('button', { name: 'Clear schedule' }).click();
    await expect(row.getByText(/Scheduled|Expired|Live until/)).toHaveCount(0);
    await expect.poll(publicTitles).toEqual(['Always', 'Launch']);
  });
});
