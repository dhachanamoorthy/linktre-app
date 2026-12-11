import { expect, test, type Page } from '@playwright/test';
import {
  API_URL,
  STORAGE_HOST,
  loginWithPhone,
  newPhoneUser,
  PNG_1PX,
  seedTree,
  SITE_URL,
  uniqueName,
  visitorUa,
} from './helpers';

/** The scrolling inner box of the phone preview, which carries the theme styles. */
const previewScreen = (page: Page) => page.getByLabel('Page preview').locator('> div').first();
const css = (page: Page, prop: string) =>
  previewScreen(page).evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop);

async function openAppearance(page: Page, opts: Parameters<typeof seedTree>[1] = {}) {
  const user = await newPhoneUser();
  const seeded = await seedTree(user, { title: 'Before', ...opts });
  await loginWithPhone(page, user.phone);
  await page.goto(`/trees/${seeded.tree.id}?tab=appearance`);
  await expect(page.getByText('All changes saved')).toBeVisible();
  return { user, ...seeded };
}

test.describe('tree editor: appearance', () => {
  test('profile fields update the preview live, save and persist', async ({ page }) => {
    const { user, tree } = await openAppearance(page, { links: ['A'] });
    const preview = page.getByLabel('Page preview');

    await page.getByLabel('Title').fill('After');
    await page.getByLabel('Bio').fill('Line one\nLine two');
    await expect(page.getByText('17/300')).toBeVisible();
    await expect(preview).toContainText('After');
    await expect(preview).toContainText('Line one');
    await expect(page.getByText('Unsaved changes')).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Appearance •' })).toBeVisible();

    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByText('Saved', { exact: true })).toBeVisible();
    await expect(page.getByText('All changes saved')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'After' })).toBeVisible();

    const saved = await user.call<{ title: string; bio: string }>('GET', `/trees/${tree.id}`);
    expect(saved).toMatchObject({ title: 'After', bio: 'Line one\nLine two' });
    await page.reload();
    await expect(page.getByLabel('Title')).toHaveValue('After');
  });

  test('an empty title cannot be saved; discard restores everything', async ({ page }) => {
    await openAppearance(page);
    const save = page.getByRole('button', { name: 'Save', exact: true });
    await expect(save).toBeDisabled();

    await page.getByLabel('Title').fill('   ');
    await expect(save).toBeDisabled();
    await page.getByLabel('Title').fill('Changed');
    await expect(save).toBeEnabled();

    await page.getByRole('button', { name: 'Discard' }).click();
    await expect(page.getByLabel('Title')).toHaveValue('Before');
    await expect(page.getByText('All changes saved')).toBeVisible();
  });

  test('theme preset, buttons, font and colours', async ({ page }) => {
    const { user, tree } = await openAppearance(page, { links: ['A'] });
    const previewButton = page.getByLabel('Page preview').getByRole('link', { name: 'A' });

    const sunset = page.getByRole('button', { name: 'Sunset' });
    await sunset.click();
    await expect(sunset).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('button', { name: 'Classic' })).toHaveAttribute('aria-pressed', 'false');
    await expect.poll(() => css(page, 'background-image')).toContain('linear-gradient');

    await page.getByRole('button', { name: 'Pill' }).click();
    await expect(page.getByRole('button', { name: 'Pill' })).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => previewButton.evaluate((el) => getComputedStyle(el).borderRadius)).toBe('9999px');

    await page.getByRole('combobox', { name: 'Font' }).click();
    await page.getByRole('option', { name: 'Mono' }).click();
    await expect(page.getByRole('combobox', { name: 'Font' })).toHaveText('Mono');
    await expect.poll(() => css(page, 'font-family')).toMatch(/mono/i);

    await page.getByLabel('Button colour').fill('#ff0000');
    await expect(page.getByText('#ff0000')).toBeVisible();
    await expect.poll(() => previewButton.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(255, 0, 0)');
    await page.getByLabel('Background colour').fill('#000000');
    await expect.poll(() => css(page, 'background-color')).toBe('rgb(0, 0, 0)');
    // A dark custom background switches the text to a light colour.
    await expect.poll(() => css(page, 'color')).toBe('rgb(255, 255, 255)');

    // Reset the background colour back to the preset.
    await page.getByRole('button', { name: 'Reset' }).nth(1).click();
    await expect(page.getByText('From preset')).toBeVisible();

    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByText('All changes saved')).toBeVisible();
    const saved = await user.call<{ theme: unknown }>('GET', `/trees/${tree.id}`);
    expect(saved.theme).toEqual({ preset: 'sunset', buttonStyle: 'pill', fontFamily: 'mono', accent: '#ff0000', background: null });
  });

  test('social links: validation, https added on blur, icons in the preview', async ({ page }) => {
    const { user, tree } = await openAppearance(page);
    const save = page.getByRole('button', { name: 'Save', exact: true });

    const github = page.getByLabel('GitHub');
    await github.fill('not a url');
    await expect(page.getByText('Enter a full web address')).toBeVisible();
    await expect(save).toBeDisabled();

    await github.fill('github.com/someone');
    await github.blur();
    await expect(github).toHaveValue('https://github.com/someone');
    await expect(page.getByText('Enter a full web address')).toBeHidden();
    await page.getByLabel('Website').fill('https://me.example.org');
    await expect(page.getByLabel('Page preview').locator('svg')).toHaveCount(2);

    await save.click();
    await expect(page.getByText('All changes saved')).toBeVisible();
    const saved = await user.call<{ socials: Record<string, string> }>('GET', `/trees/${tree.id}`);
    expect(saved.socials).toEqual({ github: 'https://github.com/someone', website: 'https://me.example.org' });

    // Clearing a field removes the link.
    await github.fill('');
    await save.click();
    await expect(page.getByText('All changes saved')).toBeVisible();
    expect((await user.call<{ socials: Record<string, string> }>('GET', `/trees/${tree.id}`)).socials).toEqual({
      website: 'https://me.example.org',
    });
  });

  test('email, WhatsApp and the new networks: validated, normalised, linked on the public page', async ({ page }) => {
    const { user, tree } = await openAppearance(page);
    const save = page.getByRole('button', { name: 'Save', exact: true });

    const email = page.getByLabel('Email');
    await email.fill('not an email');
    await expect(page.getByText('Enter an email address like me@example.com')).toBeVisible();
    await expect(save).toBeDisabled();
    await email.fill('me@example.org');

    const whatsapp = page.getByLabel('WhatsApp');
    await whatsapp.fill('wa.me/15555550100');
    await expect(page.getByText('Enter your number with the country code')).toBeVisible();
    await whatsapp.fill('1 (555) 555-0100');
    await whatsapp.blur();
    await expect(whatsapp).toHaveValue('+15555550100');

    await page.getByLabel('Twitch').fill('twitch.tv/me');
    await page.getByLabel('Twitch').blur();
    await expect(page.getByLabel('Twitch')).toHaveValue('https://twitch.tv/me');
    await expect(save).toBeEnabled();
    await save.click();
    await expect(page.getByText('All changes saved')).toBeVisible();
    expect((await user.call<{ socials: Record<string, string> }>('GET', `/trees/${tree.id}`)).socials).toEqual({
      email: 'me@example.org',
      whatsapp: '+15555550100',
      twitch: 'https://twitch.tv/me',
    });

    await page.goto(`${SITE_URL}/${tree.name}`);
    const socials = page.getByRole('navigation', { name: 'Social profiles' });
    await expect(socials.getByRole('link', { name: 'Email' })).toHaveAttribute('href', 'mailto:me@example.org');
    await expect(socials.getByRole('link', { name: 'WhatsApp' })).toHaveAttribute('href', 'https://wa.me/15555550100');
    await expect(socials.getByRole('link', { name: 'Twitch' })).toHaveAttribute('href', 'https://twitch.tv/me');
  });

  test('renaming: taken names are refused, and the public link moves', async ({ page, request }) => {
    const other = await newPhoneUser();
    const { tree: taken } = await seedTree(other);
    const { tree } = await openAppearance(page, { links: ['A'] });
    const field = page.getByLabel('Page name');
    const save = page.getByRole('button', { name: 'Save', exact: true });

    await field.fill(taken.name);
    await expect(page.getByText('This name is already taken')).toBeVisible();
    await expect(save).toBeDisabled();

    await field.fill('x');
    await expect(page.getByText(/Use 3-30 characters/)).toBeVisible();

    const next = uniqueName('renamed');
    await field.fill(next);
    await expect(page.getByText('Available. Renaming breaks links you have already shared.')).toBeVisible();
    await save.click();
    await expect(page.getByText('All changes saved')).toBeVisible();
    await expect(page.getByRole('link', { name: `localhost:5174/${next}` })).toBeVisible();

    expect((await request.get(`${SITE_URL}/${next}`)).status()).toBe(200);
    expect((await request.get(`${SITE_URL}/${tree.name}`)).status()).toBe(404);
    // The old name is free again.
    const check = await request.get(`${API_URL}/trees/names/${tree.name}/available`);
    expect((await check.json()).data).toMatchObject({ available: true });
  });

  test('hide from search engines: noindex on the public page, page still works', async ({ page, request }) => {
    const { user, tree } = await openAppearance(page, { links: ['A'] });
    const toggle = page.getByRole('switch', { name: 'Hide from search engines' });
    await expect(toggle).not.toBeChecked();
    await expect(page.getByText('Your page can show up in Google and AI search results')).toBeVisible();

    await toggle.click();
    await expect(page.getByText('Anyone with the link can still open it.')).toBeVisible();
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByText('All changes saved')).toBeVisible();
    expect((await user.call<{ hideFromSearch: boolean }>('GET', `/trees/${tree.id}`)).hideFromSearch).toBe(true);

    const html = await (await request.get(`${SITE_URL}/${tree.name}`)).text();
    expect(html).toContain('<meta name="robots" content="noindex, nofollow"/>');
    expect(html).not.toContain('application/ld+json');
    expect(html).toContain('>A</a>');

    const sitemap = await (await request.get(`${API_URL}/public/sitemap`)).json();
    expect(sitemap.data.pages.map((p: { name: string }) => p.name)).not.toContain(tree.name);
  });

  test('avatar upload: image goes to storage; wrong type and big files are refused', async ({ page }) => {
    const { user, tree } = await openAppearance(page);
    const input = page.locator('input[type=file]');

    await input.setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') });
    await expect(page.getByText('Please choose an image file')).toBeVisible();

    await input.setInputFiles({ name: 'huge.png', mimeType: 'image/png', buffer: Buffer.alloc(2 * 1024 * 1024 + 1) });
    await expect(page.getByText('Images must be smaller than 2 MB')).toBeVisible();

    await input.setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer: PNG_1PX });
    const previewImg = page.getByLabel('Page preview').locator('img');
    await expect(previewImg).toHaveAttribute('src', new RegExp(`${STORAGE_HOST.replace(/\./g, '\\.')}/.*profile_pic%2F`));
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByText('All changes saved')).toBeVisible();
    const saved = await user.call<{ avatarUrl: string | null }>('GET', `/trees/${tree.id}`);
    expect(saved.avatarUrl).toContain(`profile_pic%2F${user.uid}%2F`);
    // The uploaded file is really there.
    expect((await page.request.get(saved.avatarUrl!)).ok()).toBe(true);

    await page.getByRole('button', { name: 'Remove' }).click();
    await expect(previewImg).toHaveCount(0);
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByText('All changes saved')).toBeVisible();
    expect((await user.call<{ avatarUrl: string | null }>('GET', `/trees/${tree.id}`)).avatarUrl).toBeNull();
  });
});

test.describe('tree editor: analytics', () => {
  test('views and clicks from the public page show up', async ({ page, request }) => {
    const user = await newPhoneUser();
    const { tree, links } = await seedTree(user, { links: ['Popular', 'Quiet', 'Off'] });
    await user.call('PATCH', `/trees/${tree.id}/links/${links[2].id}`, { enabled: false });

    // Four visitors (the API counts one view per visitor per 30 minutes), as the public page sends them.
    const referrers = ['https://www.instagram.com/', 'https://l.instagram.com/?u=x', 'https://t.co/abc', ''];
    for (const [i, referrer] of referrers.entries()) {
      const res = await request.post(`${API_URL}/public/trees/${tree.name}/view`, {
        headers: { 'User-Agent': visitorUa(i) },
        form: { referrer },
      });
      expect(res.status()).toBe(202);
    }
    // Not counted: a repeat by the first visitor, a link-preview bot.
    await request.post(`${API_URL}/public/trees/${tree.name}/view`, { headers: { 'User-Agent': visitorUa(0) } });
    await request.post(`${API_URL}/public/trees/${tree.name}/view`, { headers: { 'User-Agent': 'Twitterbot/1.0' } });
    // Three visitors click, the first twice (counted once).
    for (const i of [0, 0, 1, 2]) {
      const res = await request.get(`${API_URL}/r/${tree.id}/${links[0].id}`, {
        maxRedirects: 0,
        headers: { 'User-Agent': visitorUa(i) },
      });
      expect(res.status()).toBe(302);
    }

    await loginWithPhone(page, user.phone);
    await page.goto(`/trees/${tree.id}?tab=analytics`);
    const stat = (label: string) => page.locator('.MuiCard-root').filter({ has: page.getByText(label, { exact: true }) }).first(); // stat cards come before the chart, whose legend repeats the labels
    await expect(stat('Views')).toContainText('4');
    await expect(stat('Views')).toContainText('4 all time');
    await expect(stat('Clicks')).toContainText('3 all time');
    await expect(stat('Click rate')).toContainText('75%');
    await expect(stat('Unique visitors')).toContainText('4');
    // Breakdowns of the four counted views.
    const rows = (title: string) => page.getByRole('region', { name: title }).getByTestId('breakdown-row');
    await expect(rows('Top referrers')).toHaveText([
      // Ties are sorted by key, so 'direct' comes first.
      /^Direct or unknown\s*1$/,
      /^instagram\.com\s*1$/,
      /^l\.instagram\.com\s*1$/,
      /^t\.co\s*1$/,
    ]);
    await expect(rows('Devices')).toHaveText([/^Desktop\s*4$/]);
    // No country header in front of the test API, so every view is 'unknown' and the list is hidden.
    await expect(page.getByRole('region', { name: 'Countries' })).toHaveCount(0);
    await expect(page.getByText('Off (hidden)')).toBeVisible();
    await expect(page.getByText('Days are in UTC.')).toBeVisible();
    // Per-link click rate: the link's clicks in the period per page view.
    const linkStat = (title: string) => page.getByTestId('link-stat').filter({ hasText: title });
    await expect(linkStat('Popular')).toContainText('75% click rate');
    await expect(linkStat('Quiet')).toContainText('0% click rate');

    for (const days of ['7 days', '90 days', '30 days']) {
      await page.getByRole('button', { name: days }).click();
      await expect(page.getByRole('button', { name: days })).toHaveAttribute('aria-pressed', 'true');
      await expect(stat('Views')).toContainText('4 all time');
    }

    // The trees list shows the same totals.
    await page.getByRole('link', { name: 'Back to pages' }).click();
    const card = page.getByTestId('tree-card');
    await expect(card.getByLabel('Page views')).toHaveText('4');
    await expect(card.getByLabel('Link clicks')).toHaveText('3');
  });

  test('a tree with no activity shows zeros', async ({ page }) => {
    const user = await newPhoneUser();
    const { tree } = await seedTree(user);
    await loginWithPhone(page, user.phone);
    await page.goto(`/trees/${tree.id}?tab=analytics`);
    await expect(page.getByText('Click rate')).toBeVisible();
    await expect(page.getByText('–')).toBeVisible();
    await expect(page.getByText('No links yet.')).toBeVisible();
    await expect(page.getByRole('region', { name: 'Top referrers' })).toContainText('No data yet.');
  });
});
