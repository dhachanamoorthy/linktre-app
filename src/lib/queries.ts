import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSnackbar } from 'notistack';
import { api, errorMessage } from './api';
import type { Link, Tree, TreeUpdate, User } from './types';

/** All server state goes through these hooks; keys are listed here. */
export const queryKeys = {
  me: ['me'] as const,
  trees: ['trees'] as const,
  tree: (id: string) => ['trees', id] as const,
  links: (id: string) => ['trees', id, 'links'] as const,
  analytics: (id: string, days: number) => ['trees', id, 'analytics', days] as const,
};

export const useMe = () => useQuery({ queryKey: queryKeys.me, queryFn: api.getMe });
export const useTrees = () => useQuery({ queryKey: queryKeys.trees, queryFn: api.listTrees });
export const useTree = (id: string) =>
  useQuery({ queryKey: queryKeys.tree(id), queryFn: () => api.getTree(id) });
export const useLinks = (treeId: string) =>
  useQuery({ queryKey: queryKeys.links(treeId), queryFn: () => api.listLinks(treeId) });
export const useAnalytics = (treeId: string, days: number) =>
  useQuery({
    queryKey: queryKeys.analytics(treeId, days),
    queryFn: () => api.getAnalytics(treeId, days),
  });

function useErrorToast() {
  const { enqueueSnackbar } = useSnackbar();
  return (err: unknown) => enqueueSnackbar(errorMessage(err), { variant: 'error' });
}

export function useUpdateMe() {
  const qc = useQueryClient();
  const onError = useErrorToast();
  return useMutation({
    mutationFn: api.updateMe,
    onSuccess: (me: User) => qc.setQueryData(queryKeys.me, me),
    onError,
  });
}

export function useCreateTree() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: api.createTree,
    onSuccess: (tree) => {
      qc.setQueryData(queryKeys.tree(tree.id), tree);
      void qc.invalidateQueries({ queryKey: queryKeys.trees, exact: true });
    },
  });
}

export function useUpdateTree(treeId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: TreeUpdate) => api.updateTree(treeId, body),
    onSuccess: (tree) => {
      qc.setQueryData(queryKeys.tree(treeId), tree);
      void qc.invalidateQueries({ queryKey: queryKeys.trees, exact: true });
    },
  });
}

export function useDeleteTree() {
  const qc = useQueryClient();
  const onError = useErrorToast();
  return useMutation({
    mutationFn: api.deleteTree,
    onSuccess: (_res, treeId) => {
      qc.setQueryData<Tree[]>(queryKeys.trees, (trees) => trees?.filter((t) => t.id !== treeId));
      qc.removeQueries({ queryKey: queryKeys.tree(treeId) });
    },
    onError,
  });
}

/** Link list mutations. Toggle, edit and reorder update the cache first and roll back on error. */
export function useLinkMutations(treeId: string) {
  const qc = useQueryClient();
  const onError = useErrorToast();
  const key = queryKeys.links(treeId);

  const refreshTree = () => {
    void qc.invalidateQueries({ queryKey: queryKeys.tree(treeId), exact: true });
    void qc.invalidateQueries({ queryKey: queryKeys.trees, exact: true });
  };

  const optimistic = async (apply: (links: Link[]) => Link[]) => {
    await qc.cancelQueries({ queryKey: key });
    const previous = qc.getQueryData<Link[]>(key);
    if (previous) qc.setQueryData<Link[]>(key, apply(previous));
    return { previous };
  };
  const rollback = (err: unknown, _vars: unknown, ctx?: { previous?: Link[] }) => {
    if (ctx?.previous) qc.setQueryData(key, ctx.previous);
    onError(err);
  };

  const create = useMutation({
    mutationFn: (body: { title: string; url: string }) => api.createLink(treeId, body),
    onSuccess: (link) => {
      qc.setQueryData<Link[]>(key, (links) => [...(links ?? []), link]);
      refreshTree();
    },
    onError,
  });

  const update = useMutation({
    mutationFn: ({ id, ...body }: { id: string } & Partial<Pick<Link, 'title' | 'url' | 'enabled'>>) =>
      api.updateLink(treeId, id, body),
    onMutate: ({ id, ...body }) => optimistic((links) => links.map((l) => (l.id === id ? { ...l, ...body } : l))),
    onError: rollback,
    onSuccess: (link) => qc.setQueryData<Link[]>(key, (links) => links?.map((l) => (l.id === link.id ? link : l))),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.deleteLink(treeId, id),
    onMutate: (id) => optimistic((links) => links.filter((l) => l.id !== id)),
    onError: rollback,
    onSuccess: refreshTree,
  });

  const reorder = useMutation({
    mutationFn: (ids: string[]) => api.reorderLinks(treeId, ids),
    onMutate: (ids) =>
      optimistic((links) => {
        const byId = new Map(links.map((l) => [l.id, l]));
        return ids.map((id, position) => ({ ...byId.get(id)!, position }));
      }),
    onError: rollback,
    onSuccess: (links) => qc.setQueryData(key, links),
  });

  return { create, update, remove, reorder };
}
