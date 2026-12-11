/** Display helpers for the analytics breakdowns (keys as the API stores them, see ../linktre/docs/api.md). */

export type BreakdownKind = 'referrers' | 'devices' | 'countries';

const regionNames = (() => {
  try {
    return new Intl.DisplayNames(['en'], { type: 'region' });
  } catch {
    return null;
  }
})();

/** Human label for a breakdown key: `direct`, `other`, `unknown`, device types and country codes. */
export function breakdownLabel(kind: BreakdownKind, key: string): string {
  if (key === 'other') return 'Other';
  if (kind === 'referrers') return key === 'direct' ? 'Direct or unknown' : key;
  if (kind === 'devices') return key.charAt(0).toUpperCase() + key.slice(1);
  if (key === 'unknown' || !/^[A-Z]{2}$/.test(key)) return 'Unknown';
  try {
    return regionNames?.of(key) ?? key;
  } catch {
    return key;
  }
}

/**
 * Whether a countries breakdown names at least one real country. The API only knows countries
 * when ANALYTICS_COUNTRY_HEADER is set behind a CDN or load balancer; until then every view is
 * `unknown`, and the dashboard hides the list rather than show a single "Unknown" row.
 */
export const hasKnownCountry = (entries: { key: string }[] | undefined) =>
  (entries ?? []).some((e) => /^[A-Z]{2}$/.test(e.key));

/** Whole-percent share, or '' when there is no total. */
export const share = (count: number, total: number) => (total > 0 ? `${Math.round((count / total) * 100)}%` : '');
