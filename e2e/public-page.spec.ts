import { expect, test } from '@playwright/test';
import { API_URL, newPhoneUser, seedTree, SITE_URL } from './helpers';

/** The public site (linktre-client). Runs on desktop and on a phone viewport. */

async function themedTree() {
  const user = await newPhoneUser();
  const seeded = await seedTree(user, { title: 'Ada Lovelace', links: ['First', 'Hidden', 'Second'] });
  const { tree, links } = seeded;
  await user.call('PATCH', `/trees/${tree.id}`, {
    bio: 'Mathematician.\nFirst programmer.',
    socials: { github: 'https://github.com/ada', website: 'https://ada.example.org' },
    theme: { preset: 'midnight', buttonStyle: 'pill', fontFamily: 'serif', accent: '#ff0000', background: null },
  });
  await user.call('PATCH', `/trees/${tree.id}/links/${links[1].id}`, { enabled: false });
  return { user, ...seeded };
}

const readCounts = async (user: Awaited<ReturnType<typeof newPhoneUser>>, treeId: string) =>
  user.call<{ views: number; clicks: number }>('GET', `/trees/${treeId}`);

test.describe('public page', () => {
  test('shows the profile, socials and only enabled links, in order, with the theme', async ({ page }) => {
    const { tree, links } = await themedTree();
    const res = await page.goto(`${SITE_URL}/${tree.name}`);
    expect(res?.status()).toBe(200);

    await expect(page).toHaveTitle(/Ada Lovelace/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ada Lovelace');
    await expect(page.getByText('First programmer.')).toBeVisible();

    const socials = page.getByRole('navigation', { name: 'Social profiles' });
    await expect(socials.getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', 'https://github.com/ada');
    await expect(socials.getByRole('link')).toHaveCount(2);

    const buttons = page.getByRole('listitem').getByRole('link');
    await expect(buttons).toHaveText(['First', 'Second']);
    await expect(buttons.first()).toHaveAttribute('href', `${API_URL}/r/${tree.id}/${links[0].id}`);
    await expect(page.getByText('Hidden')).toHaveCount(0);

    const main = page.locator('main');
    expect(await main.evaluate((el) => getComputedStyle(el).backgroundImage)).toContain('radial-gradient');
    expect(await buttons.first().evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(255, 0, 0)');
    expect(await buttons.first().evaluate((el) => getComputedStyle(el).borderRadius)).toBe('9999px');
    expect(await main.evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(/serif/i);

    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', 'Ada Lovelace');
    await expect(page.locator('meta[property="og:description"]')).toHaveAttribute('content', /Mathematician/);
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary');
    await expect(page.getByRole('link', { name: 'Made with LinkTre' })).toBeVisible();
  });

  test('a page with no links says so', async ({ page }) => {
    const user = await newPhoneUser();
    const { tree } = await seedTree(user, { title: 'Empty' });
    await page.goto(`${SITE_URL}/${tree.name}`);
    await expect(page.getByText('No links yet.')).toBeVisible();
  });

  test('clicking a link goes through the counter to the destination', async ({ page }) => {
    const { user, tree } = await themedTree();
    // Playwright cannot intercept the target of a server redirect, so check the 302 here
    // and stand in for the destination.
    let location: string | undefined;
    await page.route(`${API_URL}/r/**`, async (route) => {
      const res = await route.fetch({ maxRedirects: 0 });
      expect(res.status()).toBe(302);
      location = res.headers()['location'];
      await route.fulfill({ contentType: 'text/html', body: '<h1>Destination</h1>' });
    });
    await page.goto(`${SITE_URL}/${tree.name}`);
    await page.getByRole('link', { name: 'Second' }).click();
    await expect(page.getByRole('heading', { name: 'Destination' })).toBeVisible();
    expect(location).toBe('https://second.example.com');
    await expect.poll(async () => (await readCounts(user, tree.id)).clicks).toBe(1);
  });

  test('a view is counted once per browser session', async ({ page, browser }) => {
    const user = await newPhoneUser();
    const { tree } = await seedTree(user, { links: ['A'] });

    await page.goto(`${SITE_URL}/${tree.name}`);
    await expect.poll(async () => (await readCounts(user, tree.id)).views).toBe(1);
    await page.reload();
    await page.goto(`${SITE_URL}/${tree.name.toUpperCase()}`);
    await page.waitForTimeout(1000);
    expect((await readCounts(user, tree.id)).views).toBe(1);

    const other = await browser.newContext();
    await (await other.newPage()).goto(`${SITE_URL}/${tree.name}`);
    await expect.poll(async () => (await readCounts(user, tree.id)).views).toBe(2);
    await other.close();
  });

  test('upper-case names work', async ({ page }) => {
    const user = await newPhoneUser();
    const { tree } = await seedTree(user, { title: 'Casey' });
    const res = await page.goto(`${SITE_URL}/${tree.name.toUpperCase()}`);
    expect(res?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Casey');
  });

  // Names are fixed: test titles must be the same in every worker process.
  for (const name of ['no-such-tree-e2e', 'a', 'has.dot', "x' OR '1'='1"]) {
    test(`unknown or invalid name "${name}" is a 404`, async ({ page }) => {
      const res = await page.goto(`${SITE_URL}/${encodeURIComponent(name)}`);
      expect(res?.status()).toBe(404);
      await expect(page.getByRole('heading', { name: /doesn.t exist/ })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Create your LinkTre' })).toHaveAttribute('href', /localhost:5174/);
    });
  }

  test('a deleted tree disappears', async ({ page }) => {
    const user = await newPhoneUser();
    const { tree } = await seedTree(user);
    await user.call('DELETE', `/trees/${tree.id}`);
    const res = await page.goto(`${SITE_URL}/${tree.name}`);
    expect(res?.status()).toBe(404);
  });

  test('the landing page points at the dashboard', async ({ page }) => {
    await page.goto(SITE_URL);
    await expect(page.getByRole('link', { name: /get started|create/i }).first()).toHaveAttribute('href', /localhost:5174/);
  });
});
