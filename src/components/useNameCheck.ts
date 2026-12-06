import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { TREE_NAME_PATTERN, TREE_NAME_RULE } from '../lib/validation';

export type NameStatus =
  | { state: 'idle' | 'checking' }
  | { state: 'ok' }
  | { state: 'error'; message: string };

const REASONS = {
  invalid: `Use ${TREE_NAME_RULE}`,
  reserved: 'This name is reserved',
  taken: 'This name is already taken',
};

/**
 * Debounced availability check for a tree name. `current` is the tree's existing
 * name (when renaming), which counts as available.
 */
export function useNameCheck(name: string, current?: string): NameStatus {
  const value = name.trim().toLowerCase();
  // Answers that need no request.
  const immediate: NameStatus | null =
    !value || value === current
      ? { state: 'idle' }
      : !TREE_NAME_PATTERN.test(value)
        ? { state: 'error', message: REASONS.invalid }
        : null;
  const needsCheck = immediate === null;
  const [result, setResult] = useState<{ name: string; status: NameStatus } | null>(null);

  useEffect(() => {
    if (!needsCheck) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      let status: NameStatus;
      try {
        const res = await api.checkName(value);
        status = res.available ? { state: 'ok' } : { state: 'error', message: REASONS[res.reason] };
      } catch {
        status = { state: 'idle' };
      }
      if (!cancelled) setResult({ name: value, status });
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [value, needsCheck]);

  if (immediate) return immediate;
  return result?.name === value ? result.status : { state: 'checking' };
}
