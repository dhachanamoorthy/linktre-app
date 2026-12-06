/** Client-side checks that mirror the API's validation, for instant feedback. */

export const TREE_NAME_PATTERN = /^[a-z0-9_-]{3,30}$/;
export const TREE_NAME_RULE = '3-30 characters: lowercase letters, digits, _ or -';

/** Adds https:// when the user typed a bare domain. */
export function normaliseUrl(input: string): string {
  const value = input.trim();
  if (!value) return value;
  return /^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`;
}

/** Whether the API will accept the URL: http(s) with a dotted host. */
export function isValidUrl(input: string): boolean {
  try {
    const url = new URL(normaliseUrl(input));
    return (url.protocol === 'http:' || url.protocol === 'https:') && url.hostname.includes('.');
  } catch {
    return false;
  }
}

export const E164_PATTERN = /^\+[1-9]\d{7,14}$/;
