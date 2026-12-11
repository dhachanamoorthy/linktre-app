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
import EventRoundedIcon from '@mui/icons-material/EventRounded';
import HorizontalRuleRoundedIcon from '@mui/icons-material/HorizontalRuleRounded';
import SmartDisplayRoundedIcon from '@mui/icons-material/SmartDisplayRounded';
import StarBorderRoundedIcon from '@mui/icons-material/StarBorderRounded';
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import TitleRoundedIcon from '@mui/icons-material/TitleRounded';
import TouchAppRoundedIcon from '@mui/icons-material/TouchAppRounded';
import {
  Box,
  Button,
  Card,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  IconButton,
  Skeleton,
  Stack,
  Switch,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { EMBED_HINT, EMBED_PROVIDER_LABELS, embedHeight, parseEmbed } from '../lib/embed';
import { useLinkMutations } from '../lib/queries';
import { formatWhen, isLive, type Schedule, scheduleEdit, scheduleStatus, toLocalInput, useNow } from '../lib/schedule';
import type { Link, LinkType } from '../lib/types';
import { isValidUrl, normaliseUrl } from '../lib/validation';
import { ConfirmDialog } from './ConfirmDialog';

/** How a row is named in labels and dialogs; dividers have no title. */
const rowName = (link: Link) => (link.type === 'divider' ? 'divider' : link.title);

/** Player preview in the "add embed" form, from the client-side parse (the API builds the saved URLs). */
function EmbedPreview({ url }: { url: string }) {
  const embed = parseEmbed(url);
  if (!embed) return null;
  const height = embedHeight(embed.provider, embed.embedUrl);
  return (
    <Box>
      <Typography variant="caption" color="text.secondary">
        Preview ({EMBED_PROVIDER_LABELS[embed.provider]})
      </Typography>
      <Box
        component="iframe"
        data-testid="embed-preview"
        src={embed.embedUrl}
        title="Embed preview"
        loading="lazy"
        sandbox="allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox"
        allow="encrypted-media; fullscreen; picture-in-picture"
        referrerPolicy="strict-origin-when-cross-origin"
        sx={{ display: 'block', width: '100%', border: 0, borderRadius: 2, ...(height ? { height } : { aspectRatio: '16 / 9' }) }}
      />
    </Box>
  );
}

/**
 * Title + URL fields, shared by "add" and "edit". Headers (`withUrl` false) have a title only; an embed
 * (`embed`) takes a YouTube, Spotify or SoundCloud link and shows a preview.
 */
function LinkForm({
  initial,
  withUrl = true,
  embed = false,
  submitLabel,
  busy,
  onSubmit,
  onCancel,
}: {
  initial?: { title: string; url: string };
  withUrl?: boolean;
  embed?: boolean;
  submitLabel: string;
  busy?: boolean;
  onSubmit: (value: { title: string; url?: string }) => void;
  onCancel?: () => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [url, setUrl] = useState(initial?.url ?? '');
  const [touched, setTouched] = useState(false);
  const urlOk = !withUrl || (embed ? parseEmbed(url) !== null : isValidUrl(url));
  const valid = title.trim().length > 0 && urlOk;

  return (
    <Stack
      component="form"
      spacing={1.5}
      onSubmit={(e) => {
        e.preventDefault();
        setTouched(true);
        if (!valid) return;
        onSubmit(withUrl ? { title: title.trim(), url: normaliseUrl(url) } : { title: title.trim() });
        if (!initial) {
          setTitle('');
          setUrl('');
          setTouched(false);
        }
      }}
    >
      <TextField
        label={withUrl ? 'Title' : 'Header text'}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        slotProps={{ htmlInput: { maxLength: 80 } }}
        error={touched && !title.trim()}
      />
      {withUrl && (
        <TextField
          label={embed ? 'YouTube, Spotify or SoundCloud link' : 'URL'}
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder={embed ? 'https://youtu.be/…' : 'example.com/my-page'}
          error={touched && !urlOk}
          helperText={
            touched && !urlOk ? (embed ? EMBED_HINT : 'Enter a web address like example.com') : undefined
          }
          slotProps={{ htmlInput: { inputMode: 'url', autoCapitalize: 'off' } }}
        />
      )}
      {embed && <EmbedPreview url={url} />}
      <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
        {onCancel && <Button onClick={onCancel}>Cancel</Button>}
        <Button type="submit" variant="contained" disabled={busy}>
          {submitLabel}
        </Button>
      </Stack>
    </Stack>
  );
}

/** "Show from / until" for one link, in the browser's time zone; saved as UTC. Mounted only while open. */
function ScheduleDialog({
  link,
  onClose,
  onSave,
}: {
  link: Link;
  onClose: () => void;
  onSave: (value: Partial<Schedule>) => void;
}) {
  const [from, setFrom] = useState(toLocalInput(link.startsAt));
  const [until, setUntil] = useState(toLocalInput(link.endsAt));
  // Only edited fields are sent; `invalid` is the API's INVALID_SCHEDULE rule. An end in the past is fine.
  const { changes, invalid } = scheduleEdit(link, from, until);
  const save = (value: Partial<Schedule>) => {
    if (Object.keys(value).length > 0) onSave(value);
    onClose();
  };

  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>{link.type === 'divider' ? 'Schedule divider' : `Schedule "${link.title}"`}</DialogTitle>
      <DialogContent>
        <DialogContentText sx={{ mb: 2 }}>
          It shows on your page only between these times (your time zone). Leave a field empty for no limit.
        </DialogContentText>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <TextField
            label="Show from"
            type="datetime-local"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <TextField
            label="Show until"
            type="datetime-local"
            value={until}
            onChange={(e) => setUntil(e.target.value)}
            error={invalid}
            helperText={invalid ? 'Must be after the start' : undefined}
            slotProps={{ inputLabel: { shrink: true } }}
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button
          color="inherit"
          sx={{ mr: 'auto' }}
          disabled={!link.startsAt && !link.endsAt}
          onClick={() => save({ startsAt: null, endsAt: null })}
        >
          Clear schedule
        </Button>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          disabled={invalid}
          onClick={() => save(changes)}
        >
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
}

/** "Scheduled", "Expired" or "Live until …"; nothing for links without a schedule. */
function ScheduleChip({ link, now }: { link: Link; now: number }) {
  const status = scheduleStatus(link, now);
  if (!status) return null;
  const range = [link.startsAt && `from ${formatWhen(link.startsAt)}`, link.endsAt && `until ${formatWhen(link.endsAt)}`]
    .filter(Boolean)
    .join(' ');
  const chip =
    status === 'scheduled' ? (
      <Chip size="small" color="info" variant="outlined" label="Scheduled" />
    ) : status === 'expired' ? (
      <Chip size="small" variant="outlined" label="Expired" />
    ) : (
      <Chip size="small" color="success" variant="outlined" label={`Live until ${formatWhen(link.endsAt!)}`} />
    );
  return <Tooltip title={`Shown ${range}`}>{chip}</Tooltip>;
}

function LinkRow({
  link,
  now,
  onToggle,
  onFeature,
  onSave,
  onSchedule,
  onDelete,
}: {
  link: Link;
  now: number;
  onToggle: (enabled: boolean) => void;
  onFeature: (featured: boolean) => void;
  onSave: (value: { title: string; url?: string }) => void;
  onSchedule: (value: Partial<Schedule>) => void;
  onDelete: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [scheduling, setScheduling] = useState(false);
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: link.id });

  return (
    <Card
      ref={setNodeRef}
      data-testid="link-row"
      sx={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isLive(link, now) ? 1 : 0.6, // dimmed when visitors don't see it
        zIndex: isDragging ? 1 : 'auto',
        boxShadow: isDragging ? 8 : 0,
        position: 'relative',
      }}
    >
      {editing ? (
        <Box sx={{ p: 2 }}>
          <LinkForm
            initial={link}
            withUrl={link.type === 'link' || link.type === 'embed'}
            embed={link.type === 'embed'}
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
            aria-label={`Reorder ${rowName(link)}`}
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
            {link.type === 'divider' ? (
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', color: 'text.secondary' }}>
                <HorizontalRuleRoundedIcon fontSize="small" />
                <Typography>Divider</Typography>
              </Stack>
            ) : (
              <Typography sx={{ fontWeight: 600 }} noWrap>
                {link.title}
              </Typography>
            )}
            {link.type === 'header' ? (
              <Typography variant="body2" color="text.secondary">
                Section header
              </Typography>
            ) : (
              (link.type === 'link' || link.type === 'embed') && (
                <Typography variant="body2" color="text.secondary" noWrap>
                  {link.type === 'embed' && 'Embed · '}
                  {link.url}
                </Typography>
              )
            )}
          </Box>
          <Stack
            direction="row"
            spacing={1}
            useFlexGap
            sx={{
              alignItems: 'center',
              justifyContent: 'flex-end',
              flexWrap: { xs: 'wrap', sm: 'nowrap' }, // narrow phones: controls wrap instead of overflowing
              flexShrink: 0,
              width: { xs: '100%', sm: 'auto' },
            }}
          >
            <ScheduleChip link={link} now={now} />
            {link.type === 'link' && (
              <>
                <Tooltip title="All-time clicks">
                  <Chip size="small" icon={<TouchAppRoundedIcon />} label={link.clicks} variant="outlined" />
                </Tooltip>
                <Tooltip title={link.featured ? 'Featured: click to stop highlighting' : 'Highlight this link'}>
                  <IconButton
                    onClick={() => onFeature(!link.featured)}
                    aria-label="Featured"
                    aria-pressed={link.featured}
                    color={link.featured ? 'warning' : 'default'}
                  >
                    {link.featured ? <StarRoundedIcon fontSize="small" /> : <StarBorderRoundedIcon fontSize="small" />}
                  </IconButton>
                </Tooltip>
              </>
            )}
            <Tooltip title={link.enabled ? 'Visible: click to hide' : 'Hidden: click to show'}>
              <Switch
                checked={link.enabled}
                onChange={(e) => onToggle(e.target.checked)}
                slotProps={{ input: { 'aria-label': 'Visible on page' } }}
              />
            </Tooltip>
            <IconButton onClick={() => setScheduling(true)} aria-label="Schedule">
              <EventRoundedIcon fontSize="small" />
            </IconButton>
            {link.type !== 'divider' && (
              <IconButton onClick={() => setEditing(true)} aria-label="Edit link">
                <EditRoundedIcon fontSize="small" />
              </IconButton>
            )}
            <IconButton onClick={onDelete} aria-label="Delete link">
              <DeleteOutlineRoundedIcon fontSize="small" />
            </IconButton>
          </Stack>
        </Box>
      )}
      {scheduling && <ScheduleDialog link={link} onClose={() => setScheduling(false)} onSave={onSchedule} />}
    </Card>
  );
}

export function LinksPanel({ treeId, links, loading }: { treeId: string; links: Link[]; loading: boolean }) {
  const { create, update, remove, reorder } = useLinkMutations(treeId);
  /** Which "add" form is open; dividers need no form. */
  const [adding, setAdding] = useState<Exclude<LinkType, 'divider'> | null>(null);
  const [deleting, setDeleting] = useState<Link | null>(null);
  const now = useNow();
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
            {adding === 'header' ? 'Add a section header' : adding === 'embed' ? 'Add an embed' : 'Add a link'}
          </Typography>
          <LinkForm
            key={adding}
            withUrl={adding !== 'header'}
            embed={adding === 'embed'}
            submitLabel="Add"
            busy={create.isPending}
            onCancel={() => setAdding(null)}
            onSubmit={(v) => create.mutate({ type: adding, ...v }, { onSuccess: () => setAdding(null) })}
          />
        </Card>
      ) : (
        <Stack spacing={1}>
          <Button variant="contained" size="large" startIcon={<AddRoundedIcon />} onClick={() => setAdding('link')}>
            Add link
          </Button>
          <Button variant="outlined" startIcon={<SmartDisplayRoundedIcon />} onClick={() => setAdding('embed')}>
            Add embed
          </Button>
          <Stack direction="row" spacing={1}>
            <Button fullWidth variant="outlined" startIcon={<TitleRoundedIcon />} onClick={() => setAdding('header')}>
              Add header
            </Button>
            <Button
              fullWidth
              variant="outlined"
              startIcon={<HorizontalRuleRoundedIcon />}
              disabled={create.isPending}
              onClick={() => create.mutate({ type: 'divider' })}
            >
              Add divider
            </Button>
          </Stack>
        </Stack>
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
            <Stack className="app-stagger" spacing={1.25}>
              {links.map((link) => (
                <LinkRow
                  key={link.id}
                  link={link}
                  now={now}
                  onToggle={(enabled) => update.mutate({ id: link.id, enabled })}
                  onFeature={(featured) => update.mutate({ id: link.id, featured })}
                  onSave={(v) => update.mutate({ id: link.id, ...v })}
                  onSchedule={(v) => update.mutate({ id: link.id, ...v })}
                  onDelete={() => setDeleting(link)}
                />
              ))}
            </Stack>
          </SortableContext>
        </DndContext>
      )}
      {links.length > 1 && (
        <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center' }}>
          Drag the handle to reorder. Hidden, scheduled and expired links stay saved but are not shown on your page.
        </Typography>
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        title={deleting?.type === 'divider' ? 'Delete this divider?' : `Delete "${deleting?.title}"?`}
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) remove.mutate(deleting.id);
          setDeleting(null);
        }}
      >
        {deleting?.type === 'link' ? 'Its click history is removed from the per-link stats.' : 'It is removed from your page.'}
      </ConfirmDialog>
    </Stack>
  );
}
