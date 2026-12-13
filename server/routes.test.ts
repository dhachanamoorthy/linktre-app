import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { DASHBOARD_ROUTES, isDashboardPath } from '../src/public/routes';
import presets from '../src/theme/presets.json';

const root = path.resolve(import.meta.dirname, '..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');
const unique = (text: string, pattern: RegExp) => [...new Set([...text.matchAll(pattern)].map((m) => m[1]))].sort();
const routes = [...DASHBOARD_ROUTES].sort();

describe('dashboard routes agree', () => {
  it('in App.tsx', () => expect(unique(read('src/App.tsx'), /path="\/(\w+)/g)).toEqual(routes));
  it('in netlify.toml', () => expect(unique(read('netlify.toml'), /from = "\/(\w+)\/\*"/g)).toEqual(routes));
  it('in netlify.toml security headers (dashboard must not be framed)', () => {
    const toml = read('netlify.toml');
    expect(unique(toml, /for = "\/(\w+)\/\*"/g).filter((r) => r !== 'assets')).toEqual(routes);
    const blocks = toml.split('[[headers]]').slice(1);
    for (const path of ['/app.html', ...routes.map((r) => `/${r}/*`)]) {
      const block = blocks.find((b) => b.includes(`for = "${path}"`)) ?? '';
      expect(block, path).toContain("frame-ancestors 'none'");
      expect(block, path).toContain('X-Frame-Options = "DENY"');
    }
  });
  it('in the Netlify function', () => {
    const src = read('netlify/functions/public.mjs');
    expect(unique(src, /'\/(\w+)'/g)).toEqual(routes);
    expect(unique(src, /'\/(\w+)\/\*'/g)).toEqual(['assets', ...routes].sort());
  });
  it('and are told apart from page names', () => {
    expect(['/login', '/trees/abc', '/home/'].every(isDashboardPath)).toBe(true);
    expect(['/', '/loginx', '/ada', '/ada/trees'].some(isDashboardPath)).toBe(false);
  });
});

const constants = path.join(root, '../linktre/src/module/tree/tree.constants.ts');
describe.skipIf(!existsSync(constants))('the API agrees', () => {
  const list = (name: string) => {
    const m = new RegExp(`${name}\\s*=\\s*(?:new Set\\()?\\[([^\\]]*)\\]`).exec(readFileSync(constants, 'utf8'));
    return m ? [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]).sort() : [];
  };
  it('dashboard routes are reserved names', () =>
    expect(list('RESERVED_TREE_NAMES')).toEqual(expect.arrayContaining([...routes, 'app'])));
  it('theme ids match presets.json', () => {
    expect(list('THEME_PRESETS')).toEqual(Object.keys(presets.presets).sort());
    expect(list('BUTTON_STYLES')).toEqual(Object.keys(presets.buttonStyles).sort());
    expect(list('FONT_FAMILIES')).toEqual(Object.keys(presets.fonts).sort());
  });
});
