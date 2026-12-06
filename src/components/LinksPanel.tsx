import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import DragIndicatorRoundedIcon from '@mui/icons-material/DragIndicatorRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import TouchAppRoundedIcon from '@mui/icons-material/TouchAppRounded';
import {
  Box,
  Button,
  Card,
  Chip,
  IconButton,
  Skeleton,
  Stack,
  Switch,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { useLinkMutations } from '../lib/queries';
import type { Link } from '../lib/types';
import { isValidUrl, normaliseUrl } from '../lib/validation';
import { ConfirmDialog } from './ConfirmDialog';

/** Title + URL fields, shared by "add" and "edit". */
function LinkForm({
  initial,
  submitLabel,
  busy,
  onSubmit,
  onCancel,
}: {
  initial?: { title: string; url: string };
  submitLabel: string;
  busy?: boolean;
  onSubmit: (value: { title: string; url: string }) => void;
  onCancel?: () => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [url, setUrl] = useState(initial?.url ?? '');
  const [touched, setTouched] = useState(false);
  const urlOk = isValidUrl(url);
  const valid = title.trim().length > 0 && urlOk;

  return (
    <Stack
      component="form"
      spacing={1.5}
      onSubmit={(e) => {
        e.preventDefault();
        setTouched(true);
        if (!valid) return;
        onSubmit({ title: title.trim(), url: normaliseUrl(url) });
        if (!initial) {
          setTitle('');
          setUrl('');
          setTouched(false);
        }
      }}
    >
      <TextField
        label="Title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        slotProps={{ htmlInput: { maxLength: 80 } }}
        error={touched && !title.trim()}
      />
      <TextField
        label="URL"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        placeholder="example.com/my-page"
        error={touched && !urlOk}
        helperText={touched && !urlOk ? 'Enter a web address like example.com' : undefined}
        slotProps={{ htmlInput: { inputMode: 'url', autoCapitalize: 'off' } }}
      />
      <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
        {onCancel && <Button onClick={onCancel}>Cancel</Button>}
        <Button type="submit" variant="contained" disabled={busy}>
          {submitLabel}
        </Button>
      </Stack>
    </Stack>
  );
}

function LinkRow({
  link,
  onToggle,
  onSave,
  onDelete,
}: {
  link: Link;
  onToggle: (enabled: boolean) => void;
  onSave: (value: { title: string; url: string }) => void;
  onDelete: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: link.id });

  return (
    <Card
      ref={setNodeRef}
      data-testid="link-row"
      sx={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: link.enabled ? 1 : 0.6,
        zIndex: isDragging ? 1 : 'auto',
        boxShadow: isDragging ? 8 : 0,
        position: 'relative',
      }}
    >
      {editing ? (
        <Box sx={{ p: 2 }}>
          <LinkForm
            initial={link}
            submitLabel="Save"
            onCancel={() => setEditing(false)}
            onSubmit={(v) => {
              onSave(v);
              setEditing(false);
            }}
          />
        </Box>
      ) : (
        // Phones: title and URL get the full width, the controls move to a second line.
        <Box
          sx={{
            display: 'flex',
            flexWrap: { xs: 'wrap', sm: 'nowrap' },
            alignItems: 'center',
            gap: 1,
            p: 1,
            pr: 1.5,
          }}
        >
          <IconButton
            ref={setActivatorNodeRef}
            {...attributes}
            {...listeners}
            aria-label={`Reorder ${link.title}`}
            sx={{ cursor: 'grab', touchAction: 'none' }}
          >
            <DragIndicatorRoundedIcon />
          </IconButton>
          <Box
            sx={{
              minWidth: 0,
              flex: { xs: '1 1 calc(100% - 64px)', sm: '1 1 auto' },
            }}
          >
            <Typography sx={{ fontWeight: 600 }} noWrap>
              {link.title}
            </Typography>
            <Typography variant="body2" color="text.secondary" noWrap>
              {link.url}
            </Typography>
          </Box>
          <Stack
            direction="row"
            spacing={1}
            sx={{
              alignItems: 'center',
              justifyContent: 'flex-end',
              flexShrink: 0,
              width: { xs: '100%', sm: 'auto' },
            }}
          >
            <Tooltip title="All-time clicks">
              <Chip size="small" icon={<TouchAppRoundedIcon />} label={link.clicks} variant="outlined" />
            </Tooltip>
            <Tooltip title={link.enabled ? 'Visible: click to hide' : 'Hidden: click to show'}>
              <Switch
                checked={link.enabled}
                onChange={(e) => onToggle(e.target.checked)}
                slotProps={{ input: { 'aria-label': 'Visible on page' } }}
              />
            </Tooltip>
            <IconButton onClick={() => setEditing(true)} aria-label="Edit link">
              <EditRoundedIcon fontSize="small" />
            </IconButton>
            <IconButton onClick={onDelete} aria-label="Delete link">
              <DeleteOutlineRoundedIcon fontSize="small" />
            </IconButton>
          </Stack>
        </Box>
      )}
    </Card>
  );
}

export function LinksPanel({ treeId, links, loading }: { treeId: string; links: Link[]; loading: boolean }) {
  const { create, update, remove, reorder } = useLinkMutations(treeId);
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<Link | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const ids = links.map((l) => l.id);
    reorder.mutate(arrayMove(ids, ids.indexOf(String(active.id)), ids.indexOf(String(over.id))));
  };

  return (
    <Stack spacing={2}>
      {adding ? (
        <Card sx={{ p: 2 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 1.5 }}>
            Add a link
          </Typography>
          <LinkForm
            submitLabel="Add"
            busy={create.isPending}
            onCancel={() => setAdding(false)}
            onSubmit={(v) => create.mutate(v, { onSuccess: () => setAdding(false) })}
          />
        </Card>
      ) : (
        <Button variant="contained" size="large" startIcon={<AddRoundedIcon />} onClick={() => setAdding(true)}>
          Add link
        </Button>
      )}

      {loading ? (
        [0, 1, 2].map((i) => <Skeleton key={i} variant="rounded" height={64} />)
      ) : links.length === 0 ? (
        <Typography color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
          No links yet. Add your first one above.
        </Typography>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={links.map((l) => l.id)} strategy={verticalListSortingStrategy}>
            <Stack spacing={1.25}>
              {links.map((link) => (
                <LinkRow
                  key={link.id}
                  link={link}
                  onToggle={(enabled) => update.mutate({ id: link.id, enabled })}
                  onSave={(v) => update.mutate({ id: link.id, ...v })}
                  onDelete={() => setDeleting(link)}
                />
              ))}
            </Stack>
          </SortableContext>
        </DndContext>
      )}
      {links.length > 1 && (
        <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center' }}>
          Drag the handle to reorder. Hidden links stay saved but are not shown on your page.
        </Typography>
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Delete "${deleting?.title}"?`}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) remove.mutate(deleting.id);
          setDeleting(null);
        }}
      >
        Its click history is removed from the per-link stats.
      </ConfirmDialog>
    </Stack>
  );
}
