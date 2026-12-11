import { describe, expect, it, vi } from 'vitest';
import type { Link } from './types';

vi.mock('./firebase', () => ({ auth: { currentUser: null } }));
vi.mock('./config', () => ({ config: { apiUrl: 'http://localhost' } }));

const { withLinkDefaults } = await import('./api');

describe('withLinkDefaults', () => {
  it('reads a link from an API without link types as a plain, unfeatured link', () => {
    const old = { id: 'a', title: 'Old', url: 'https://example.com' } as unknown as Link;
    expect(withLinkDefaults(old)).toMatchObject({ id: 'a', type: 'link', featured: false });
  });

  it('keeps the values the API sent', () => {
    const header = { id: 'h', title: 'Shop', url: '', type: 'header', featured: false } as Link;
    const featured = { id: 'f', title: 'Hi', url: 'https://x.io', type: 'link', featured: true } as Link;
    expect(withLinkDefaults(header).type).toBe('header');
    expect(withLinkDefaults(featured).featured).toBe(true);
  });
});
