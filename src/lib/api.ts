import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { config } from './config';
import { auth } from './firebase';
import type {
  AccountExport,
  Link,
  LinkCreate,
  LinkUpdate,
  NameAvailability,
  Tree,
  TreeAnalytics,
  TreeUpdate,
  User,
} from './types';

/** Error thrown by every API call; `message` is safe to show to the user. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code: string,
    readonly errors: string[] = [],
  ) {
    super(message);
  }
}

interface Envelope<T> {
  status: number;
  code: string;
  msg: string;
  data: T;
  errors?: string[];
}

const http = axios.create({ baseURL: config.apiUrl, timeout: 15_000 });

// A fresh Firebase ID token on every request (the SDK caches and refreshes it).
http.interceptors.request.use(async (req) => {
  const user = auth.currentUser;
  if (user) req.headers.set('Authorization', `Bearer ${await user.getIdToken()}`);
  return req;
});

http.interceptors.response.use(undefined, async (error: AxiosError<Envelope<unknown>>) => {
  const req = error.config as (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined;
  // A token can be revoked or expire between refreshes: force one refresh and retry once.
  if (error.response?.status === 401 && req && !req._retried && auth.currentUser) {
    req._retried = true;
    req.headers.set('Authorization', `Bearer ${await auth.currentUser.getIdToken(true)}`);
    return http(req);
  }
  const body = error.response?.data;
  if (body && typeof body === 'object' && 'code' in body) {
    const detail = body.errors?.length ? `: ${body.errors.join('; ')}` : '';
    throw new ApiError(`${body.msg}${detail}`, body.status, body.code, body.errors);
  }
  throw new ApiError(
    error.code === 'ECONNABORTED' ? 'The server took too long to respond' : 'Could not reach the server',
    error.response?.status ?? 0,
    'NETWORK_ERROR',
  );
});

async function call<T>(promise: Promise<{ data: Envelope<T> }>): Promise<T> {
  return (await promise).data.data;
}

export const api = {
  syncMe: () => call<User>(http.post('/me/sync')),
  getMe: () => call<User>(http.get('/me')),
  updateMe: (body: { displayName?: string; photoURL?: string | null }) =>
    call<User>(http.patch('/me', body)),
  // Both can take a while with many pages: allow longer than the default.
  exportAccount: () => call<AccountExport>(http.get('/me/export', { timeout: 60_000 })),
  deleteAccount: () => call<{ uid: string }>(http.delete('/me', { timeout: 60_000 })),

  listTrees: () => call<Tree[]>(http.get('/trees')),
  getTree: (id: string) => call<Tree>(http.get(`/trees/${id}`)),
  createTree: (body: { name: string; title?: string }) => call<Tree>(http.post('/trees', body)),
  updateTree: (id: string, body: TreeUpdate) => call<Tree>(http.patch(`/trees/${id}`, body)),
  deleteTree: (id: string) => call<{ id: string }>(http.delete(`/trees/${id}`)),
  checkName: (name: string) =>
    call<NameAvailability>(http.get(`/trees/names/${encodeURIComponent(name)}/available`)),

  listLinks: (treeId: string) =>
    call<Link[]>(http.get(`/trees/${treeId}/links`)).then((links) => links.map(withLinkDefaults)),
  createLink: (treeId: string, body: LinkCreate) =>
    call<Link>(http.post(`/trees/${treeId}/links`, body)).then(withLinkDefaults),
  updateLink: (treeId: string, linkId: string, body: LinkUpdate) =>
    call<Link>(http.patch(`/trees/${treeId}/links/${linkId}`, body)).then(withLinkDefaults),
  deleteLink: (treeId: string, linkId: string) =>
    call<{ id: string }>(http.delete(`/trees/${treeId}/links/${linkId}`)),
  reorderLinks: (treeId: string, ids: string[]) =>
    call<Link[]>(http.put(`/trees/${treeId}/links/order`, { ids })).then((links) =>
      links.map(withLinkDefaults),
    ),

  getAnalytics: (treeId: string, days: number) =>
    call<TreeAnalytics>(http.get(`/trees/${treeId}/analytics`, { params: { days } })),
};

/**
 * An API from before link types omits `type` and `featured`: read those links as plain,
 * unfeatured links so the editor still works if the dashboard deploys first.
 */
export function withLinkDefaults(link: Link): Link {
  return { ...link, type: link.type ?? 'link', featured: link.featured ?? false };
}

export const errorMessage = (err: unknown) =>
  err instanceof Error ? err.message : 'Something went wrong';
