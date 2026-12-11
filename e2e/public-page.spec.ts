import { expect, test } from '@playwright/test';
import type { TreeAnalytics } from '../src/lib/types';
import { API_URL, newPhoneUser, seedTree, SITE_URL, visitorUa } from './helpers';

/** The public pages (server/). Runs on desktop and on a phone viewport. */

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
    await expect(page.getByRole('link', { name: 'Made with Linkpost' })).toBeVisible();
  });

  test('a page with no links says so', async ({ page }) => {
    const user = await newPhoneUser();
    const { tree } = await seedTree(user, { title: 'Empty' });
    await page.goto(`${SITE_URL}/${tree.name}`);
    await expect(page.getByText('No links yet.')).toBeVisible();
  });

  test('long unbroken words wrap instead of widening the page on a small phone', async ({ page }) => {
    const user = await newPhoneUser();
    const { tree } = await seedTree(user, { title: 'Supercalifragilisticexpialidocious_and_more', links: ['First'] });
    await user.call('PATCH', `/trees/${tree.id}`, {
      bio: 'Find me at https://averyveryveryverylongunbrokenurl.example.com/path/to/something',
    });
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(`${SITE_URL}/${tree.name}`);
    await expect(page.getByText(/averyvery/)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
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

    // A new session in the same browser (same IP and user agent): the API's own de-duplication.
    const again = await browser.newContext({ userAgent: await page.evaluate(() => navigator.userAgent) });
    const againPage = await again.newPage();
    const sent = againPage.waitForResponse((r) => r.url().endsWith('/view') && r.request().method() === 'POST');
    await againPage.goto(`${SITE_URL}/${tree.name}`);
    expect((await sent).status()).toBe(202);
    expect((await readCounts(user, tree.id)).views).toBe(1);
    await again.close();

    // Another visitor is counted.
    const other = await browser.newContext({ userAgent: visitorUa('other-visitor') });
    await (await other.newPage()).goto(`${SITE_URL}/${tree.name}`);
    await expect.poll(async () => (await readCounts(user, tree.id)).views).toBe(2);
    await other.close();
  });

  test('the page sends its referrer, which shows in the analytics', async ({ page }) => {
    const user = await newPhoneUser();
    const { tree } = await seedTree(user, { links: ['A'] });
    const sent = page.waitForRequest((r) => r.url().endsWith('/view') && r.method() === 'POST');
    await page.goto(`${SITE_URL}/${tree.name}`, { referer: 'https://www.youtube.com/watch?v=1' });
    // Browsers may trim a cross-site referrer to its origin; the API keeps only the host anyway.
    expect((await sent).postData()).toMatch(/^referrer=https%3A%2F%2Fwww\.youtube\.com%2F/);
    const referrers = async () =>
      (await user.call<TreeAnalytics>('GET', `/trees/${tree.id}/analytics?days=1`)).breakdowns?.referrers;
    await expect.poll(referrers).toEqual([{ key: 'youtube.com', count: 1 }]);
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
      await expect(page.getByRole('link', { name: 'Create your Linkpost' })).toHaveAttribute('href', '/login');
    });
  }

  test('a deleted tree disappears', async ({ page }) => {
    const user = await newPhoneUser();
    const { tree } = await seedTree(user);
    await user.call('DELETE', `/trees/${tree.id}`);
    const res = await page.goto(`${SITE_URL}/${tree.name}`);
    expect(res?.status()).toBe(404);
  });

  test('the landing page sells "free" and is ready for search and AI', async ({ page }) => {
    await page.goto(SITE_URL);
    await expect(page).toHaveTitle(/Linkpost: Free link tree and link in bio page/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('One free page for all your links');
    await expect(page.getByText('100% free · No credit card')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Create your free page' }).first()).toHaveAttribute(
      'href',
      '/login',
    );
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', SITE_URL);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /completely free/);
    const image = await page.locator('meta[property="og:image"]').getAttribute('content');
    expect((await page.request.get(image!)).headers()['content-type']).toBe('image/png');

    // FAQ is readable and matches the structured data.
    await page.getByText('Is Linkpost really free?').click();
    await expect(page.getByText('There is no paid plan and no credit card.')).toBeVisible();
    const data = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
    const types = data['@graph'].map((n: { '@type': string }) => n['@type']);
    expect(types).toEqual(['WebSite', 'WebApplication', 'FAQPage']);
    expect(data['@graph'][1]).toMatchObject({ isAccessibleForFree: true, offers: { price: '0' } });
    expect(data['@graph'][2].mainEntity.length).toBeGreaterThan(3);
  });

  test('robots.txt, sitemap.xml and llms.txt', async ({ request }) => {
    const robots = await (await request.get(`${SITE_URL}/robots.txt`)).text();
    expect(robots).toContain('Allow: /');
    expect(robots).toContain(`Sitemap: ${SITE_URL}/sitemap.xml`);

    const sitemap = await request.get(`${SITE_URL}/sitemap.xml`);
    expect(sitemap.headers()['content-type']).toContain('xml');
    expect(await sitemap.text()).toContain(`<loc>${SITE_URL}</loc>`);

    const llms = await request.get(`${SITE_URL}/llms.txt`);
    expect(llms.headers()['content-type']).toContain('text/plain');
    const text = await llms.text();
    expect(text).toMatch(/^# Linkpost/);
    expect(text).toContain('free to use');
    expect(text).toContain('### Is Linkpost really free?');
  });

  test('a public page has a canonical URL and profile structured data', async ({ page }) => {
    const { tree } = await themedTree();
    await page.goto(`${SITE_URL}/${tree.name.toUpperCase()}`);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${SITE_URL}/${tree.name}`);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'index, follow');
    const data = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
    expect(data).toMatchObject({
      '@type': 'ProfilePage',
      url: `${SITE_URL}/${tree.name}`,
      mainEntity: {
        '@type': 'Person',
        name: 'Ada Lovelace',
        sameAs: ['https://github.com/ada', 'https://ada.example.org'],
      },
    });
    await page.getByRole('link', { name: 'Made with Linkpost' }).click();
    await expect(page).toHaveURL(`${SITE_URL}/`);
  });
});
