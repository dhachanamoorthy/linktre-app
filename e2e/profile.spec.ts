import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { loginWithPhone, newPhoneUser, PNG_1PX, seedTree, SITE_URL, STORAGE_HOST } from './helpers';

/** Names of the user's files in the Storage emulator. */
async function uploadsOf(uid: string): Promise<string[]> {
  const url = `http://${STORAGE_HOST}/v0/b/demo-linktre.appspot.com/o?prefix=${encodeURIComponent(`profile_pic/${uid}/`)}`;
  const res = await fetch(url, { headers: { Authorization: 'Bearer owner' } });
  const { items = [] } = (await res.json()) as { items?: { name: string }[] };
  return items.map((i) => i.name);
}

test.describe('profile', () => {
  test('phone user: details, display name, photo', async ({ page }) => {
    const user = await newPhoneUser();
    await loginWithPhone(page, user.phone);
    await page.getByRole('button', { name: 'Account menu' }).click();
    await page.getByRole('menuitem', { name: 'Profile' }).click();
    await expect(page).toHaveURL(/\/profile$/);

    await expect(page.getByLabel('Phone')).toHaveValue(user.phone!);
    await expect(page.getByLabel('Phone')).toBeDisabled();
    await expect(page.getByLabel('Email')).toHaveValue('—');
    await expect(page.getByText(/Signed in with Phone · Member since/)).toBeVisible();

    const name = page.getByLabel('Display name');
    const save = page.getByRole('button', { name: 'Save' });
    await expect(save).toBeDisabled();
    await name.fill('   ');
    await expect(save).toBeDisabled();
    await name.fill('Ada Lovelace');
    await save.click();
    await expect(page.getByText('Name updated')).toBeVisible();
    await expect(save).toBeDisabled();
    expect(await user.call<{ displayName: string }>('GET', '/me')).toMatchObject({ displayName: 'Ada Lovelace' });

    // The header menu and the trees page greet the new name.
    await page.getByRole('button', { name: 'Account menu' }).click();
    await expect(page.getByRole('menu')).toContainText('Ada Lovelace');
    await page.keyboard.press('Escape');
    await page.getByRole('link', { name: 'My pages' }).click();
    await expect(page.getByRole('heading', { name: 'Hi, Ada' })).toBeVisible();
    await page.goto('/profile');

    await page.locator('input[type=file]').setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer: PNG_1PX });
    await expect(page.getByText('Photo updated')).toBeVisible();
    const photo = (await user.call<{ photoURL: string | null }>('GET', '/me')).photoURL;
    expect(photo).toContain(`profile_pic%2F${user.uid}%2F`);
    await expect(page.locator('main img, .MuiContainer-root img').first()).toHaveAttribute('src', photo!);

    await page.getByRole('button', { name: 'Remove' }).click();
    await expect(page.getByText('Photo removed')).toBeVisible();
    expect((await user.call<{ photoURL: string | null }>('GET', '/me')).photoURL).toBeNull();
  });

  test('Google user: email is shown from the provider', async ({ page }) => {
    await page.goto('/login');
    const popupPromise = page.waitForEvent('popup');
    await page.getByRole('button', { name: 'Continue with Google' }).click();
    const popup = await popupPromise;
    await popup.waitForLoadState('networkidle');
    await popup.getByRole('button', { name: /add new account/i }).click();
    await popup.locator('#email-input').fill(`alan-${Date.now()}@example.com`);
    await popup.locator('#display-name-input').fill('Alan Turing');
    await popup.locator('#email-input').press('Enter');
    await expect(page).toHaveURL(/\/trees$/);

    await page.goto('/profile');
    await expect(page.getByLabel('Email')).toHaveValue(/^alan-\d+@example\.com$/);
    await expect(page.getByLabel('Phone')).toHaveValue('—');
    await expect(page.getByLabel('Display name')).toHaveValue('Alan Turing');
    await expect(page.getByText(/Signed in with Google/)).toBeVisible();
  });

  test('download the data, then delete the account', async ({ page, request }) => {
    const user = await newPhoneUser();
    const { tree } = await seedTree(user, { links: ['Blog'] });
    await loginWithPhone(page, user.phone);
    await page.goto('/profile');
    await page.locator('input[type=file]').setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer: PNG_1PX });
    await expect(page.getByText('Photo updated')).toBeVisible();
    expect(await uploadsOf(user.uid)).toHaveLength(1);

    const downloading = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download my data' }).click();
    const download = await downloading;
    expect(download.suggestedFilename()).toMatch(/^linkpost-data-\d{4}-\d{2}-\d{2}\.json$/);
    const data = JSON.parse(await readFile(await download.path(), 'utf8'));
    expect(data.pages).toMatchObject([{ name: tree.name, links: [{ title: 'Blog' }] }]);

    await page.getByRole('button', { name: 'Delete account' }).click();
    const confirm = page.getByRole('button', { name: 'Delete my account' });
    await expect(confirm).toBeDisabled();
    await page.getByLabel('Type DELETE to confirm').fill('DELETE');
    await confirm.click();

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByText('Your account was deleted')).toBeVisible();
    expect(await uploadsOf(user.uid)).toEqual([]);
    expect((await request.get(`${SITE_URL}/${tree.name}`)).status()).toBe(404);
  });

  test('sign out from the profile page', async ({ page }) => {
    await loginWithPhone(page);
    await page.goto('/profile');
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('colour mode cycles light → dark → system and is remembered', async ({ page }) => {
    await loginWithPhone(page);
    const html = page.locator('html');
    await page.getByRole('button', { name: 'Account menu' }).click();
    const item = page.getByRole('menuitem', { name: /^Theme:/ });

    // Start from a known mode whatever the default is.
    while (!/Theme: light/.test(await item.innerText())) await item.click();
    await expect(html).toHaveClass(/light/);
    await item.click();
    await expect(item).toContainText('Theme: dark');
    await expect(html).toHaveClass(/dark/);

    await page.reload();
    await expect(html).toHaveClass(/dark/);
    await page.getByRole('button', { name: 'Account menu' }).click();
    await page.getByRole('menuitem', { name: /^Theme:/ }).click();
    await expect(page.getByRole('menuitem', { name: /^Theme:/ })).toContainText('Theme: system');
  });
});
