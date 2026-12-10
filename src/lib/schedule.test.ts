import { describe, expect, it } from 'vitest';
import { fromLocalInput, isLive, scheduleEdit, scheduleStatus, toLocalInput } from './schedule';

const NOW = Date.parse('2026-06-15T12:00:00.000Z');
const BEFORE = '2026-06-15T11:00:00.000Z';
const AFTER = '2026-06-15T13:00:00.000Z';
const link = (startsAt: string | null, endsAt: string | null, enabled = true) => ({ enabled, startsAt, endsAt });

describe('isLive (same rule as the API)', () => {
  it('needs enabled and the current time inside the window', () => {
    expect(isLive(link(null, null), NOW)).toBe(true);
    expect(isLive(link(null, null, false), NOW)).toBe(false);
    expect(isLive(link(BEFORE, AFTER), NOW)).toBe(true);
    expect(isLive(link(BEFORE, AFTER, false), NOW)).toBe(false);
    expect(isLive(link(AFTER, null), NOW)).toBe(false);
    expect(isLive(link(null, BEFORE), NOW)).toBe(false);
  });

  it('includes the start and excludes the end', () => {
    const noon = new Date(NOW).toISOString();
    expect(isLive(link(noon, null), NOW)).toBe(true);
    expect(isLive(link(null, noon), NOW)).toBe(false);
  });
});

describe('scheduleStatus', () => {
  it('is null without a schedule, or when live with no end', () => {
    expect(scheduleStatus(link(null, null), NOW)).toBeNull();
    expect(scheduleStatus(link(BEFORE, null), NOW)).toBeNull();
  });

  it('reports scheduled, expired and live-until', () => {
    expect(scheduleStatus(link(AFTER, null), NOW)).toBe('scheduled');
    expect(scheduleStatus(link(null, BEFORE), NOW)).toBe('expired');
    expect(scheduleStatus(link(BEFORE, AFTER), NOW)).toBe('live-until');
    expect(scheduleStatus(link(null, AFTER), NOW)).toBe('live-until');
  });

  it('never says live-until for a switched-off link, but still reports scheduled and expired', () => {
    expect(scheduleStatus(link(BEFORE, AFTER, false), NOW)).toBeNull();
    expect(scheduleStatus(link(null, AFTER, false), NOW)).toBeNull();
    expect(scheduleStatus(link(AFTER, null, false), NOW)).toBe('scheduled');
    expect(scheduleStatus(link(null, BEFORE, false), NOW)).toBe('expired');
  });
});

describe('datetime-local conversion', () => {
  it('round-trips through the browser time zone and saves UTC', () => {
    const iso = '2026-07-01T09:30:00.000Z';
    const local = toLocalInput(iso);
    expect(local).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
    expect(fromLocalInput(local)).toBe(iso);
    // The input's value is local wall-clock time.
    expect(new Date(fromLocalInput('2026-07-01T09:30')!).getHours()).toBe(9);
  });

  it('maps empty to null both ways', () => {
    expect(toLocalInput(null)).toBe('');
    expect(fromLocalInput('')).toBeNull();
  });
});

describe('scheduleEdit', () => {
  // Stored times with seconds, which a datetime-local input (minutes) cannot show.
  const stored = { startsAt: '2026-07-01T09:00:30.000Z', endsAt: '2026-07-01T09:00:45.000Z' };
  const untouched = [toLocalInput(stored.startsAt), toLocalInput(stored.endsAt)] as const;

  it('sends nothing when neither input changed, and keeps the stored seconds valid', () => {
    expect(scheduleEdit(stored, ...untouched)).toEqual({ changes: {}, invalid: false });
  });

  it('sends only the field that changed, checked against the stored other one', () => {
    const later = toLocalInput('2026-07-02T09:00:00.000Z');
    expect(scheduleEdit(stored, untouched[0], later)).toEqual({
      changes: { endsAt: '2026-07-02T09:00:00.000Z' },
      invalid: false,
    });
    const afterEnd = toLocalInput('2026-07-01T10:00:00.000Z');
    expect(scheduleEdit(stored, afterEnd, untouched[1])).toEqual({
      changes: { startsAt: '2026-07-01T10:00:00.000Z' },
      invalid: true,
    });
  });

  it('sends null for an emptied input', () => {
    expect(scheduleEdit(stored, '', untouched[1])).toEqual({ changes: { startsAt: null }, invalid: false });
    expect(scheduleEdit({ startsAt: null, endsAt: null }, '', '')).toEqual({ changes: {}, invalid: false });
  });
});
