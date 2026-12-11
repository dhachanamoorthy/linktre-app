import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import IosShareRoundedIcon from "@mui/icons-material/IosShareRounded";
import OpenInNewRoundedIcon from "@mui/icons-material/OpenInNewRounded";
import {
  Alert,
  Box,
  Button,
  IconButton,
  Skeleton,
  Stack,
  Tab,
  Tabs,
  Typography,
} from "@mui/material";
import { useSnackbar } from "notistack";
import { useMemo, useState } from "react";
import { Link as RouterLink, useParams, useSearchParams } from "react-router";
import { AnalyticsPanel } from "../components/AnalyticsPanel";
import {
  type AppearanceDraft,
  AppearancePanel,
} from "../components/AppearancePanel";
import { LinksPanel } from "../components/LinksPanel";
import { PhonePreview } from "../components/PhonePreview";
import { ShareDialog } from "../components/ShareDialog";
import { useNameCheck } from "../components/useNameCheck";
import { errorMessage } from "../lib/api";
import { publicUrl } from "../lib/config";
import { useLinks, useTree, useUpdateTree } from "../lib/queries";
import type { Socials, Tree, TreeUpdate } from "../lib/types";

type TabId = "links" | "appearance" | "analytics";

const draftFrom = (t: Tree): AppearanceDraft => ({
  name: t.name,
  title: t.title,
  bio: t.bio,
  avatarUrl: t.avatarUrl,
  socials: t.socials,
  theme: t.theme,
  hideFromSearch: t.hideFromSearch,
});

const cleanSocials = (s: Socials): Socials =>
  Object.fromEntries(Object.entries(s).filter(([, v]) => v && v.trim()));

export function TreeEditorPage() {
  const { treeId = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const tab = (params.get("tab") as TabId | null) ?? "links";
  const { data: tree, error, isPending } = useTree(treeId);
  const links = useLinks(treeId);
  const save = useUpdateTree(treeId);
  const { enqueueSnackbar } = useSnackbar();
  const [sharing, setSharing] = useState(false);

  // Appearance edits are local until saved (null = no edits); the preview shows them live.
  const [edited, setDraft] = useState<AppearanceDraft | null>(null);
  const draft = edited ?? (tree ? draftFrom(tree) : null);
  const nameStatus = useNameCheck(draft?.name ?? "", tree?.name);

  const changes = useMemo<TreeUpdate>(() => {
    if (!tree || !draft) return {};
    const c: TreeUpdate = {};
    if (draft.name !== tree.name) c.name = draft.name;
    if (draft.title !== tree.title) c.title = draft.title;
    if (draft.bio !== tree.bio) c.bio = draft.bio;
    if (draft.avatarUrl !== tree.avatarUrl) c.avatarUrl = draft.avatarUrl;
    const socials = cleanSocials(draft.socials);
    if (JSON.stringify(socials) !== JSON.stringify(cleanSocials(tree.socials)))
      c.socials = socials;
    if (JSON.stringify(draft.theme) !== JSON.stringify(tree.theme))
      c.theme = draft.theme;
    if (draft.hideFromSearch !== tree.hideFromSearch)
      c.hideFromSearch = draft.hideFromSearch;
    return c;
  }, [tree, draft]);
  const dirty = Object.keys(changes).length > 0;

  if (error) {
    return (
      <Stack spacing={2}>
        <Alert severity="error">{errorMessage(error)}</Alert>
        <Button
          component={RouterLink}
          to="/trees"
          startIcon={<ArrowBackRoundedIcon />}
          sx={{ alignSelf: "flex-start" }}
        >
          Back to pages
        </Button>
      </Stack>
    );
  }
  if (isPending || !tree || !draft)
    return <Skeleton variant="rounded" height={480} />;

  const onSave = () =>
    save.mutate(changes, {
      onSuccess: () => {
        setDraft(null);
        enqueueSnackbar("Saved", { variant: "success" });
      },
    });

  return (
    <Stack spacing={3}>
      <Stack
        direction="row"
        spacing={1}
        sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 1 }}
      >
        <IconButton
          component={RouterLink}
          to="/trees"
          aria-label="Back to pages"
        >
          <ArrowBackRoundedIcon />
        </IconButton>
        <Box sx={{ minWidth: 0, flexGrow: 1 }}>
          <Typography variant="h5" noWrap>
            {tree.title}
          </Typography>
          <Typography
            component="a"
            href={publicUrl(tree.name)}
            target="_blank"
            rel="noopener"
            variant="body2"
            color="primary"
            sx={{ textDecoration: "none" }}
          >
            {publicUrl(tree.name).replace(/^https?:\/\//, "")}
          </Typography>
        </Box>
        <Button
          startIcon={<OpenInNewRoundedIcon />}
          href={publicUrl(tree.name)}
          target="_blank"
          rel="noopener"
        >
          Open
        </Button>
        <Button
          variant="contained"
          startIcon={<IosShareRoundedIcon />}
          onClick={() => setSharing(true)}
        >
          Share
        </Button>
      </Stack>

      <Box
        sx={{
          display: "grid",
          gap: 4,
          gridTemplateColumns: { xs: "1fr", md: "minmax(0, 1fr) 320px" },
        }}
      >
        <Stack spacing={2.5} sx={{ minWidth: 0 }}>
          <Tabs
            value={tab}
            onChange={(_e, v: TabId) =>
              setParams(v === "links" ? {} : { tab: v }, { replace: true })
            }
            sx={{ borderBottom: 1, borderColor: "divider" }}
          >
            <Tab
              value="links"
              label={`Links (${links.data?.filter((l) => l.type === "link").length ?? tree.linkCount})`}
            />
            <Tab
              value="appearance"
              label={dirty ? "Appearance •" : "Appearance"}
            />
            <Tab value="analytics" label="Analytics" />
          </Tabs>
          {tab === "links" && (
            <LinksPanel
              treeId={treeId}
              links={links.data ?? []}
              loading={links.isPending}
            />
          )}
          {tab === "appearance" && (
            <AppearancePanel
              draft={draft}
              onChange={setDraft}
              nameStatus={nameStatus}
              dirty={dirty}
              saving={save.isPending}
              error={save.error ? errorMessage(save.error) : null}
              onSave={onSave}
              onReset={() => {
                save.reset();
                setDraft(null);
              }}
            />
          )}
          {tab === "analytics" && <AnalyticsPanel treeId={treeId} />}
        </Stack>
        <Box
          sx={{
            display: {
              xs: tab === "analytics" ? "none" : "block",
              md: "block",
            },
          }}
        >
          <Box sx={{ position: { md: "sticky" }, top: { md: 96 } }}>
            <Typography
              variant="overline"
              color="text.secondary"
              sx={{ display: "block", textAlign: "center", mb: 1 }}
            >
              Preview{dirty ? " (unsaved)" : ""}
            </Typography>
            <PhonePreview tree={draft} links={links.data ?? []} />
          </Box>
        </Box>
      </Box>

      {sharing && <ShareDialog tree={tree} onClose={() => setSharing(false)} />}
    </Stack>
  );
}
