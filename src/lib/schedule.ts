import { useEffect, useState } from 'react';
import type { Link } from './types';

type Scheduled = Pick<Link, 'enabled' | 'startsAt' | 'endsAt'>;
export type Schedule = Pick<Link, 'startsAt' | 'endsAt'>;

/**
 * Whether visitors see the link at `now` (ms): enabled, started (start inclusive) and not ended (end
 * exclusive). Same rule as `isLive` in `../linktre/src/module/link/link.schedule.ts`; keep them in step.
 */
export function isLive(link: Scheduled, now: number): boolean {
  if (!link.enabled) return false;
  if (link.startsAt && now < Date.parse(link.startsAt)) return false;
  if (link.endsAt && now >= Date.parse(link.endsAt)) return false;
  return true;
}

/**
 * The schedule chip on a link row; null when there is nothing to say. "Scheduled" and "Expired" show even
 * when the link is switched off; "Live until" only when it is on (otherwise it would claim visitors see it).
 */
export function scheduleStatus(link: Scheduled, now: number): 'scheduled' | 'expired' | 'live-until' | null {
  if (link.startsAt && now < Date.parse(link.startsAt)) return 'scheduled';
  if (!link.endsAt) return null;
  if (now >= Date.parse(link.endsAt)) return 'expired';
  return link.enabled ? 'live-until' : null;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** ISO time → `<input type="datetime-local">` value in the browser's time zone ('' for null). */
export function toLocalInput(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** `datetime-local` value (local wall-clock time) → UTC ISO string for the API; '' → null. */
export function fromLocalInput(value: string): string | null {
  return value ? new Date(value).toISOString() : null;
}

/**
 * What the schedule dialog should save. A field is sent only if its input differs from what the stored
 * time shows as (inputs have minute precision, so re-saving an untouched time would drop its seconds).
 * `invalid` applies the API's rule (end after start) to the stored link with those changes.
 */
export function scheduleEdit(stored: Schedule, from: string, until: string): { changes: Partial<Schedule>; invalid: boolean } {
  const changes: Partial<Schedule> = {};
  if (from !== toLocalInput(stored.startsAt)) changes.startsAt = fromLocalInput(from);
  if (until !== toLocalInput(stored.endsAt)) changes.endsAt = fromLocalInput(until);
  const startsAt = changes.startsAt === undefined ? stored.startsAt : changes.startsAt;
  const endsAt = changes.endsAt === undefined ? stored.endsAt : changes.endsAt;
  return { changes, invalid: Boolean(startsAt && endsAt && Date.parse(endsAt) <= Date.parse(startsAt)) };
}

/** Short local date and time for chips and tooltips. */
export const formatWhen = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

/** Current time in ms, refreshed every `intervalMs`, so chips and the preview change when a window opens or closes. */
export function useNow(intervalMs = 30_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}
