import AddRoundedIcon from '@mui/icons-material/AddRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import IosShareRoundedIcon from '@mui/icons-material/IosShareRounded';
import LinkRoundedIcon from '@mui/icons-material/LinkRounded';
import TouchAppRoundedIcon from '@mui/icons-material/TouchAppRounded';
import VisibilityRoundedIcon from '@mui/icons-material/VisibilityRounded';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardActionArea,
  CardActions,
  CardContent,
  IconButton,
  Skeleton,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { NewTreeDialog } from '../components/NewTreeDialog';
import { ShareDialog } from '../components/ShareDialog';
import { errorMessage } from '../lib/api';
import { config } from '../lib/config';
import { useDeleteTree, useMe, useTrees } from '../lib/queries';
import type { Tree } from '../lib/types';
import { resolveTheme } from '../theme/presets';

const gridSx = {
  display: 'grid',
  gap: 2.5,
  gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' },
};

function Stat({ icon, value, label }: { icon: React.ReactNode; value: number; label: string }) {
  return (
    <Tooltip title={label}>
      <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', color: 'text.secondary' }}>
        {icon}
        <Typography variant="body2">{value.toLocaleString()}</Typography>
      </Stack>
    </Tooltip>
  );
}

function TreeCard({ tree, onShare, onDelete }: { tree: Tree; onShare: () => void; onDelete: () => void }) {
  const t = resolveTheme(tree.theme);
  return (
    <Card className="app-lift" sx={{ display: 'flex', flexDirection: 'column' }} data-testid="tree-card">
      <CardActionArea component={RouterLink} to={`/trees/${tree.id}`} sx={{ flexGrow: 1 }}>
        <Box sx={{ height: 72, background: t.background }} />
        <CardContent sx={{ pt: 0 }}>
          <Avatar
            src={tree.avatarUrl ?? undefined}
            sx={{ width: 56, height: 56, mt: -3.5, mb: 1, border: 3, borderColor: 'background.paper' }}
          >
            {tree.title[0]?.toUpperCase()}
          </Avatar>
          <Typography variant="h6" noWrap>
            {tree.title}
          </Typography>
          <Typography variant="body2" color="text.secondary" noWrap>
            {config.publicSiteUrl.replace(/^https?:\/\//, '')}/{tree.name}
          </Typography>
          <Stack direction="row" spacing={2} sx={{ mt: 1.5 }}>
            <Stat icon={<LinkRoundedIcon fontSize="small" />} value={tree.linkCount} label="Links" />
            <Stat icon={<VisibilityRoundedIcon fontSize="small" />} value={tree.views} label="Page views" />
            <Stat icon={<TouchAppRoundedIcon fontSize="small" />} value={tree.clicks} label="Link clicks" />
          </Stack>
        </CardContent>
      </CardActionArea>
      <CardActions sx={{ justifyContent: 'flex-end' }}>
        <Tooltip title="Edit">
          <IconButton component={RouterLink} to={`/trees/${tree.id}`} aria-label="Edit">
            <EditRoundedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title="Share">
          <IconButton onClick={onShare} aria-label="Share">
            <IosShareRoundedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title="Delete">
          <IconButton onClick={onDelete} aria-label="Delete">
            <DeleteOutlineRoundedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </CardActions>
    </Card>
  );
}

export function TreesPage() {
  const { data: me } = useMe();
  const { data: trees, isPending, error } = useTrees();
  const del = useDeleteTree();
  const [creating, setCreating] = useState(false);
  const [sharing, setSharing] = useState<Tree | null>(null);
  const [deleting, setDeleting] = useState<Tree | null>(null);

  return (
    <Stack spacing={4}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ justifyContent: 'space-between' }}>
        <div>
          <Typography variant="h4">
            {me?.displayName ? `Hi, ${me.displayName.split(' ')[0]}` : 'Your pages'}
          </Typography>
          <Typography color="text.secondary">Each page is a free public page of links you can share anywhere.</Typography>
        </div>
        <Button
          variant="contained"
          size="large"
          startIcon={<AddRoundedIcon />}
          onClick={() => setCreating(true)}
          sx={{ alignSelf: { sm: 'center' } }}
        >
          New page
        </Button>
      </Stack>

      {error && <Alert severity="error">{errorMessage(error)}</Alert>}

      {isPending ? (
        <Box sx={gridSx}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} variant="rounded" height={230} />
          ))}
        </Box>
      ) : trees && trees.length > 0 ? (
        <Box className="app-stagger" sx={gridSx}>
          {trees.map((tree) => (
            <TreeCard key={tree.id} tree={tree} onShare={() => setSharing(tree)} onDelete={() => setDeleting(tree)} />
          ))}
        </Box>
      ) : (
        !error && (
          <Card sx={{ textAlign: 'center', py: 8, px: 2, borderStyle: 'dashed' }}>
            <Typography variant="h6">No pages yet</Typography>
            <Typography color="text.secondary" sx={{ mb: 3 }}>
              Create your first tree, add a few links, and share one URL everywhere.
            </Typography>
            <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => setCreating(true)}>
              Create a page
            </Button>
          </Card>
        )
      )}

      <NewTreeDialog open={creating} onClose={() => setCreating(false)} />
      <ShareDialog tree={sharing} onClose={() => setSharing(null)} />
      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Delete "${deleting?.title}"?`}
        busy={del.isPending}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && del.mutate(deleting.id, { onSettled: () => setDeleting(null) })}
      >
        Its {deleting?.linkCount} links and all analytics will be removed, and the name
        <b> {deleting?.name}</b> becomes available to others. This cannot be undone.
      </ConfirmDialog>
    </Stack>
  );
}
