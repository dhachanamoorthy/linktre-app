import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import {
  Alert,
  Avatar,
  Box,
  Button,
  ButtonBase,
  Card,
  CircularProgress,
  FormControlLabel,
  InputAdornment,
  MenuItem,
  Stack,
  Switch,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import type { ReactNode } from 'react';
import { config } from '../lib/config';
import { SOCIAL_KEYS, type ButtonStyle, type FontFamily, type ThemePreset } from '../lib/types';
import { invalidSocials, normaliseSocial, SOCIAL_LABELS, socialHint } from '../lib/socials';
import { BUTTON_STYLES, FONTS, PRESETS } from '../theme/presets';
import { ImageUploadButton } from './ImageUploadButton';
import type { PublicPageData } from '../public/PublicPage';
import { SocialIcon } from '../public/SocialIcon';
import type { NameStatus } from './useNameCheck';

export interface AppearanceDraft extends PublicPageData {
  name: string;
  hideFromSearch: boolean;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card sx={{ p: 2.5 }}>
      <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
        {title}
      </Typography>
      {children}
    </Card>
  );
}

function ColorField({ label, value, onChange }: { label: string; value: string | null; onChange: (v: string | null) => void }) {
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
      <Box
        component="input"
        type="color"
        value={value ?? '#888888'}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
        aria-label={label}
        // 16px font: iOS Safari zooms into any input with smaller text.
        sx={{
          width: 44,
          height: 44,
          border: 0,
          p: 0,
          bgcolor: 'transparent',
          cursor: 'pointer',
          fontSize: 16,
          flexShrink: 0,
        }}
      />
      <Box sx={{ flexGrow: 1 }}>
        <Typography variant="body2">{label}</Typography>
        <Typography variant="caption" color="text.secondary">
          {value ?? 'From preset'}
        </Typography>
      </Box>
      {value && (
        <Button size="small" onClick={() => onChange(null)}>
          Reset
        </Button>
      )}
    </Stack>
  );
}

export function AppearancePanel({
  draft,
  onChange,
  nameStatus,
  dirty,
  saving,
  error,
  onSave,
  onReset,
}: {
  draft: AppearanceDraft;
  onChange: (next: AppearanceDraft) => void;
  nameStatus: NameStatus;
  dirty: boolean;
  saving: boolean;
  error: string | null;
  onSave: () => void;
  onReset: () => void;
}) {
  const set = <K extends keyof AppearanceDraft>(key: K, value: AppearanceDraft[K]) => onChange({ ...draft, [key]: value });
  const setTheme = (patch: Partial<AppearanceDraft['theme']>) => set('theme', { ...draft.theme, ...patch });
  const badSocials = invalidSocials(draft.socials);
  const host = config.publicSiteUrl.replace(/^https?:\/\//, '');

  return (
    <Stack spacing={2}>
      <Section title="Profile">
        <Stack spacing={2}>
          <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
            <Avatar src={draft.avatarUrl ?? undefined} sx={{ width: 64, height: 64 }}>
              {draft.title[0]?.toUpperCase()}
            </Avatar>
            <ImageUploadButton label="Upload avatar" onUploaded={(url) => set('avatarUrl', url)} />
            {draft.avatarUrl && <Button onClick={() => set('avatarUrl', null)}>Remove</Button>}
          </Stack>
          <TextField
            label="Title"
            value={draft.title}
            onChange={(e) => set('title', e.target.value)}
            slotProps={{ htmlInput: { maxLength: 60 } }}
          />
          <TextField
            label="Bio"
            value={draft.bio}
            onChange={(e) => set('bio', e.target.value)}
            multiline
            minRows={2}
            helperText={`${draft.bio.length}/300`}
            slotProps={{ htmlInput: { maxLength: 300 } }}
          />
          <TextField
            label="Page name"
            value={draft.name}
            onChange={(e) => set('name', e.target.value.toLowerCase().replace(/\s+/g, '-'))}
            error={nameStatus.state === 'error'}
            helperText={
              nameStatus.state === 'error'
                ? nameStatus.message
                : nameStatus.state === 'ok'
                  ? 'Available. Renaming breaks links you have already shared.'
                  : 'Your public link'
            }
            slotProps={{
              input: {
                startAdornment: <InputAdornment position="start">{host}/</InputAdornment>,
                endAdornment: nameStatus.state === 'checking' ? <CircularProgress size={16} /> : undefined,
              },
            }}
          />
        </Stack>
      </Section>

      <Section title="Theme">
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1.5 }}>
          {(Object.keys(PRESETS) as ThemePreset[]).map((id) => {
            const p = PRESETS[id];
            const selected = draft.theme.preset === id;
            return (
              <ButtonBase
                key={id}
                onClick={() => setTheme({ preset: id })}
                aria-pressed={selected}
                sx={{
                  flexDirection: 'column',
                  borderRadius: 2,
                  overflow: 'hidden',
                  border: 2,
                  borderColor: selected ? 'primary.main' : 'divider',
                }}
              >
                <Box
                  sx={{
                    width: '100%',
                    height: 64,
                    background: p.backgroundImage ?? p.background,
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <Box sx={{ width: '60%', height: 12, borderRadius: 1, bgcolor: p.button }} />
                </Box>
                <Stack direction="row" spacing={0.5} sx={{ py: 0.75, alignItems: 'center' }}>
                  {selected && <CheckRoundedIcon fontSize="inherit" color="primary" />}
                  <Typography variant="caption" sx={{ fontWeight: 600 }}>
                    {p.label}
                  </Typography>
                </Stack>
              </ButtonBase>
            );
          })}
        </Box>
        <Stack spacing={2} sx={{ mt: 2.5 }}>
          <div>
            <Typography variant="body2" sx={{ mb: 1 }}>
              Buttons
            </Typography>
            <ToggleButtonGroup
              exclusive
              size="small"
              value={draft.theme.buttonStyle}
              onChange={(_e, v: ButtonStyle | null) => v && setTheme({ buttonStyle: v })}
            >
              {(Object.keys(BUTTON_STYLES) as ButtonStyle[]).map((id) => (
                <ToggleButton key={id} value={id}>
                  {BUTTON_STYLES[id].label}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
          </div>
          <TextField
            select
            label="Font"
            value={draft.theme.fontFamily}
            onChange={(e) => setTheme({ fontFamily: e.target.value as FontFamily })}
          >
            {(Object.keys(FONTS) as FontFamily[]).map((id) => (
              <MenuItem key={id} value={id} sx={{ fontFamily: FONTS[id].css }}>
                {FONTS[id].label}
              </MenuItem>
            ))}
          </TextField>
          <ColorField label="Button colour" value={draft.theme.accent} onChange={(v) => setTheme({ accent: v })} />
          <ColorField label="Background colour" value={draft.theme.background} onChange={(v) => setTheme({ background: v })} />
        </Stack>
      </Section>

      <Section title="Social links">
        <Stack spacing={1.5}>
          {SOCIAL_KEYS.map((k) => (
            <TextField
              key={k}
              label={SOCIAL_LABELS[k]}
              value={draft.socials[k] ?? ''}
              onChange={(e) => set('socials', { ...draft.socials, [k]: e.target.value })}
              onBlur={(e) => e.target.value && set('socials', { ...draft.socials, [k]: normaliseSocial(k, e.target.value) })}
              placeholder={k === 'whatsapp' ? '+1 555 555 0100' : k === 'email' ? 'me@example.com' : undefined}
              error={badSocials.includes(k)}
              helperText={badSocials.includes(k) ? socialHint(k) : undefined}
              slotProps={{
                input: { startAdornment: <SocialIcon kind={k} size={18} style={{ flexShrink: 0, marginRight: 8, opacity: 0.55 }} /> },
                htmlInput: {
                  inputMode: k === 'whatsapp' ? 'tel' : k === 'email' ? 'email' : 'url',
                  autoCapitalize: 'off',
                },
              }}
            />
          ))}
        </Stack>
      </Section>

      <Section title="Search engines">
        <FormControlLabel
          control={<Switch checked={draft.hideFromSearch} onChange={(e) => set('hideFromSearch', e.target.checked)} />}
          label="Hide from search engines"
        />
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          {draft.hideFromSearch
            ? 'Google and AI search tools are asked not to list this page. Anyone with the link can still open it.'
            : 'Your page can show up in Google and AI search results, which helps people find you.'}
        </Typography>
      </Section>

      {error && <Alert severity="error">{error}</Alert>}
      <Card
        sx={{
          p: 1.5,
          position: 'sticky',
          bottom: 16,
          display: 'flex',
          gap: 1,
          justifyContent: 'flex-end',
          alignItems: 'center',
          boxShadow: dirty ? 6 : 0,
        }}
      >
        <Typography variant="body2" color="text.secondary" sx={{ mr: 'auto', pl: 1 }}>
          {dirty ? 'Unsaved changes' : 'All changes saved'}
        </Typography>
        <Button onClick={onReset} disabled={!dirty || saving}>
          Discard
        </Button>
        <Button
          variant="contained"
          onClick={onSave}
          loading={saving}
          disabled={!dirty || nameStatus.state === 'error' || nameStatus.state === 'checking' || badSocials.length > 0 || !draft.title.trim()}
        >
          Save
        </Button>
      </Card>
    </Stack>
  );
}
