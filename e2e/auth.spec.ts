import { expect, test } from '@playwright/test';
import { loginWithPhone, newPhoneUser, randomPhone, smsCode } from './helpers';

test.describe('sign-in', () => {
  test('protected pages redirect to login, and back after signing in', async ({ page }) => {
    await page.goto('/profile');
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name: 'Welcome to Linkpost' })).toBeVisible();
    await loginWithPhone(page, randomPhone(), /\/profile$/);
    await expect(page.getByRole('heading', { name: 'Profile' })).toBeVisible();
  });

  test('phone sign-in validates the number and the code', async ({ page }) => {
    await page.goto('/login');
    const send = page.getByRole('button', { name: 'Send code' });
    const phoneField = page.getByLabel('Phone number');

    await phoneField.fill('9876543210'); // no country code
    await expect(send).toBeDisabled();
    await phoneField.fill('+1 (555) 12');
    await expect(send).toBeDisabled();

    const phone = randomPhone();
    await phoneField.fill(phone.replace(/^(\+1)(555)/, '$1 $2 ')); // spaces are allowed
    await send.click();
    await expect(page.getByText(`We sent a 6-digit code to ${phone}`)).toBeVisible();

    const verify = page.getByRole('button', { name: 'Verify and sign in' });
    await page.getByLabel('Code').fill('12');
    await expect(verify).toBeDisabled();

    const real = await smsCode(phone);
    const wrong = real === '000000' ? '111111' : '000000';
    await page.getByLabel('Code').fill(wrong);
    await verify.click();
    await expect(page.getByRole('alert')).toContainText('That code is not correct');

    await page.getByLabel('Code').fill(real);
    await verify.click();
    await expect(page).toHaveURL(/\/trees$/);
  });

  test('"use a different number" goes back to the number step', async ({ page }) => {
    await page.goto('/login');
    const phone = randomPhone();
    await page.getByLabel('Phone number').fill(phone);
    await page.getByRole('button', { name: 'Send code' }).click();
    await page.getByRole('button', { name: 'Use a different number' }).click();
    await expect(page.getByLabel('Phone number')).toHaveValue(phone);
    await expect(page.getByRole('button', { name: 'Send code' })).toBeEnabled();
  });

  test('Google sign-in through the emulator popup', async ({ page }) => {
    await page.goto('/login');
    const popupPromise = page.waitForEvent('popup');
    await page.getByRole('button', { name: 'Continue with Google' }).click();
    const popup = await popupPromise;
    // The emulator's fake Google page; its handlers attach only after it has loaded.
    await popup.waitForLoadState('networkidle');
    await popup.getByRole('button', { name: /add new account/i }).click();
    await popup.locator('#autogen-button').click();
    await popup.locator('#display-name-input').fill('Grace Hopper');
    // Clicking the emulator's "Sign in" button does not submit its form in Playwright; Enter does.
    await popup.locator('#email-input').press('Enter');

    await expect(page).toHaveURL(/\/trees$/);
    await expect(page.getByRole('heading', { name: 'Hi, Grace' })).toBeVisible();
  });

  test('a closed Google popup shows a friendly error', async ({ page }) => {
    await page.goto('/login');
    const popupPromise = page.waitForEvent('popup');
    await page.getByRole('button', { name: 'Continue with Google' }).click();
    const popup = await popupPromise;
    await popup.waitForLoadState('networkidle');
    await popup.close();
    // Firebase polls for a closed popup, so the error takes a few seconds.
    await expect(page.getByRole('alert')).toContainText('The sign-in window was closed', { timeout: 30_000 });
    await expect(page.getByRole('button', { name: 'Continue with Google' })).toBeEnabled();
  });

  test('the session survives a reload, and signing out ends it', async ({ page }) => {
    await loginWithPhone(page);
    await page.reload();
    await expect(page).toHaveURL(/\/trees$/);
    await expect(page.getByRole('button', { name: 'New page' })).toBeVisible();

    await page.getByRole('button', { name: 'Account menu' }).click();
    await page.getByRole('menuitem', { name: 'Sign out' }).click();
    await expect(page).toHaveURL(/\/login$/);
    await page.goto('/trees');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('a signed-in user visiting /login goes to their trees', async ({ page }) => {
    const user = await newPhoneUser();
    await loginWithPhone(page, user.phone);
    await page.goto('/login');
    await expect(page).toHaveURL(/\/trees$/);
  });

  test('old and unknown routes', async ({ page }) => {
    await loginWithPhone(page);
    await page.goto('/home');
    await expect(page).toHaveURL(/\/trees$/);
    await page.goto('/'); // the landing page; its button takes signed-in people to their pages
    await page.getByRole('link', { name: 'Create your free page' }).first().click();
    await expect(page).toHaveURL(/\/trees$/);
    await page.goto('/trees/no/such/page');
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
    await page.getByRole('link', { name: 'Go to your pages' }).click();
    await expect(page).toHaveURL(/\/trees$/);
  });
});
