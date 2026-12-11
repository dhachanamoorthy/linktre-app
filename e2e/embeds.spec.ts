import { expect, test } from '@playwright/test';
import { API_URL, linkRow, loginWithPhone, newPhoneUser, seedTree, SITE_URL } from './helpers';

const YT_PAGE = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';
const YT_EMBED = 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ';

test.describe('embeds', () => {
  test('add an embed in the dashboard: validation, preview, saved row', async ({ page }) => {
    const user = await newPhoneUser();
    const { tree } = await seedTree(user, { title: 'Embed editor' });
    await loginWithPhone(page, user.phone);
    await page.goto(`/trees/${tree.id}`);

    await page.getByRole('button', { name: 'Add embed' }).click();
    const form = page.locator('form').filter({ has: page.getByRole('button', { name: 'Add' }) });
    await form.getByLabel('Title').fill('My video');
    await form.getByLabel('YouTube, Spotify or SoundCloud link').fill('https://vimeo.com/123456');
    await form.getByRole('button', { name: 'Add' }).click();
    await expect(form.getByText(/Paste a YouTube video/)).toBeVisible();
    await expect(page.getByTestId('embed-preview')).toHaveCount(0);

    await form.getByLabel('YouTube, Spotify or SoundCloud link').fill('https://youtu.be/dQw4w9WgXcQ?si=abc');
    await expect(page.getByTestId('embed-preview')).toHaveAttribute('src', YT_EMBED);
    await form.getByRole('button', { name: 'Add' }).click();

    // The row shows the canonical URL the API stored, not the pasted one.
    await expect(linkRow(page, 'My video')).toContainText(`Embed · ${YT_PAGE}`);
    await expect(linkRow(page, 'My video').getByRole('button', { name: 'Featured' })).toHaveCount(0);
    await expect(page.getByRole('tab', { name: 'Links (0)' })).toBeVisible();
    await expect(page.getByLabel('Page preview')).toContainText('YouTube player');
  });

  test('the public page renders a sandboxed lazy iframe from the API-built URL, with a counted fallback link', async ({
    page,
    request,
  }) => {
    const user = await newPhoneUser();
    const { tree } = await seedTree(user, { title: 'Embed page' });
    const embed = await user.call<{ id: string; url: string; embedUrl: string }>('POST', `/trees/${tree.id}/links`, {
      type: 'embed',
      title: 'My video',
      url: 'https://youtu.be/dQw4w9WgXcQ?si=tracking&t=9',
    });
    expect(embed).toMatchObject({ url: YT_PAGE, embedUrl: YT_EMBED });
    // Hostile input never becomes a frame.
    const bad = await request.post(`${API_URL}/trees/${tree.id}/links`, {
      headers: { Authorization: `Bearer ${user.token}` },
      data: { type: 'embed', title: 'x', url: 'https://example.com/evil' },
    });
    expect(bad.status()).toBe(400);
    expect((await bad.json()).code).toBe('EMBED_UNSUPPORTED');

    const res = await page.goto(`${SITE_URL}/${tree.name}`);
    expect(res?.status()).toBe(200);
    const frame = page.locator('iframe');
    await expect(frame).toHaveCount(1);
    await expect(frame).toHaveAttribute('src', YT_EMBED);
    await expect(frame).toHaveAttribute('loading', 'lazy');
    await expect(frame).toHaveAttribute('sandbox', /allow-scripts/);
    await expect(frame).not.toHaveAttribute('sandbox', /allow-top-navigation/);
    expect(await page.content()).not.toContain('tracking');

    // The fallback link goes through the click counter, which redirects to the canonical page URL.
    const fallback = page.getByRole('link', { name: /My video · Open on YouTube/ });
    await expect(fallback).toHaveAttribute('href', `${API_URL}/r/${tree.id}/${embed.id}`);
    const redirect = await request.get(`${API_URL}/r/${tree.id}/${embed.id}`, { maxRedirects: 0 });
    expect(redirect.status()).toBe(302);
    expect(redirect.headers().location).toBe(YT_PAGE);
  });
});
