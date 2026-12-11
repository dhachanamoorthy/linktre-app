import { expect, type Page } from '@playwright/test';
import { API_URL, SITE_URL } from '../playwright.config';

/** Shared helpers for the UI e2e tests. Every test makes its own users and tree names. */

const AUTH_HOST = process.env.FIREBASE_AUTH_EMULATOR_HOST ?? '127.0.0.1:9299';
/** host:port of the Storage emulator, for checking upload URLs. */
export const STORAGE_HOST = process.env.FIREBASE_STORAGE_EMULATOR_HOST ?? '127.0.0.1:9399';
const PROJECT = process.env.GCLOUD_PROJECT ?? 'demo-linktre';
const IDENTITY = `http://${AUTH_HOST}/identitytoolkit.googleapis.com/v1`;

export { API_URL, SITE_URL };

const rand = () => Math.random().toString(36).slice(2, 7);

/** A tree name no other test or run uses. */
export const uniqueName = (prefix = 't') => `${prefix}-${Date.now().toString(36)}${rand()}`.slice(0, 30);

/**
 * A desktop browser user agent. The API de-duplicates views and clicks per visitor (IP + user agent)
 * for 30 minutes and ignores bots, and every test runs from one IP: send `{ 'User-Agent': visitorUa(n) }`
 * with a different `n` to count as a different visitor.
 */
export const visitorUa = (n: number | string) =>
  `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.${n} Safari/537.36`;

/** A fresh E.164 number in the 555 range. */
export const randomPhone = () => `+1555${Math.floor(1_000_000 + Math.random() * 8_999_999)}`;

async function json<T>(res: Response): Promise<T> {
  const body = (await res.json()) as T;
  if (!res.ok) throw new Error(`${res.status} ${JSON.stringify(body)}`);
  return body;
}

/** The latest SMS code the Auth emulator "sent" to `phone`. */
export async function smsCode(phone: string): Promise<string> {
  for (let attempt = 0; attempt < 20; attempt++) {
    const { verificationCodes = [] } = await json<{ verificationCodes?: { phoneNumber: string; code: string }[] }>(
      await fetch(`http://${AUTH_HOST}/emulator/v1/projects/${PROJECT}/verificationCodes`),
    );
    const match = verificationCodes.filter((c) => c.phoneNumber === phone).at(-1);
    if (match) return match.code;
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`No verification code for ${phone}`);
}

/** Signs in to the dashboard through the real phone flow. */
export async function loginWithPhone(page: Page, phone = randomPhone(), expectPath: RegExp = /\/trees$/) {
  if (!/\/login/.test(page.url())) await page.goto('/login');
  await page.getByLabel('Phone number').fill(phone);
  await page.getByRole('button', { name: 'Send code' }).click();
  await expect(page.getByText(`We sent a 6-digit code to ${phone}`)).toBeVisible();
  await page.getByLabel('Code').fill(await smsCode(phone));
  await page.getByRole('button', { name: 'Verify and sign in' }).click();
  await expect(page).toHaveURL(expectPath);
  return phone;
}

type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

export interface ApiUser {
  uid: string;
  token: string;
  phone?: string;
  call<T = unknown>(method: Method, path: string, body?: unknown): Promise<T>;
}

function apiUser(uid: string, token: string, phone?: string): ApiUser {
  return {
    uid,
    token,
    phone,
    async call<T>(method: Method, path: string, body?: unknown) {
      const res = await fetch(`${API_URL}${path}`, {
        method,
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      return (await json<{ data: T }>(res)).data;
    },
  };
}

/** A phone user created through the Auth emulator REST API, synced with the API. Log in as them with `loginWithPhone(page, user.phone)`. */
export async function newPhoneUser(phone = randomPhone()): Promise<ApiUser> {
  const { sessionInfo } = await json<{ sessionInfo: string }>(
    await fetch(`${IDENTITY}/accounts:sendVerificationCode?key=fake`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phoneNumber: phone, recaptchaToken: 'ignored-by-emulator' }),
    }),
  );
  const { idToken, localId } = await json<{ idToken: string; localId: string }>(
    await fetch(`${IDENTITY}/accounts:signInWithPhoneNumber?key=fake`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionInfo, code: await smsCode(phone) }),
    }),
  );
  const user = apiUser(localId, idToken, phone);
  await user.call('POST', '/me/sync');
  return user;
}

export interface SeedTree {
  id: string;
  name: string;
  title: string;
}
export interface SeedLink {
  id: string;
  title: string;
  url: string;
}

/** Creates a tree with links (titles A, B, C… unless given) through the API. */
export async function seedTree(
  user: ApiUser,
  opts: { name?: string; title?: string; links?: (string | { title: string; url: string })[] } = {},
): Promise<{ tree: SeedTree; links: SeedLink[] }> {
  const tree = await user.call<SeedTree>('POST', '/trees', {
    name: opts.name ?? uniqueName(),
    title: opts.title,
  });
  const links: SeedLink[] = [];
  for (const l of opts.links ?? []) {
    const body = typeof l === 'string' ? { title: l, url: `https://${l.toLowerCase().replace(/\W+/g, '')}.example.com` } : l;
    links.push(await user.call<SeedLink>('POST', `/trees/${tree.id}/links`, body));
  }
  return { tree, links };
}

/** 1x1 transparent PNG. */
export const PNG_1PX = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
  'base64',
);

/** The editor row whose title is exactly `title` (a plain hasText filter would also match URLs). */
export const linkRow = (page: Page, title: string) =>
  page.getByTestId('link-row').filter({ has: page.getByText(title, { exact: true }) });

/** Moves a link with dnd-kit's keyboard sensor: pick up, arrow `steps` times (negative = up), drop. */
export async function keyboardMove(page: Page, title: string, steps: number) {
  const pause = () => page.waitForTimeout(150); // the sensor attaches its key listeners asynchronously
  await page.getByRole('button', { name: `Reorder ${title}` }).focus();
  await page.keyboard.press('Space');
  await pause();
  for (let i = 0; i < Math.abs(steps); i++) {
    await page.keyboard.press(steps < 0 ? 'ArrowUp' : 'ArrowDown');
    await pause();
  }
  await page.keyboard.press('Space');
}

/** Titles of the link rows in the editor, top to bottom. */
export const linkRowTitles = (page: Page) =>
  page.getByTestId('link-row').locator('p.MuiTypography-root:first-of-type').allInnerTexts();

/** Titles of the link buttons in the phone preview. */
export const previewLinkTitles = (page: Page) => page.getByLabel('Page preview').locator('a').allInnerTexts();
