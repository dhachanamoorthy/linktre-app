import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded';
import DarkModeRoundedIcon from '@mui/icons-material/DarkModeRounded';
import LightModeRoundedIcon from '@mui/icons-material/LightModeRounded';
import ReplayRoundedIcon from '@mui/icons-material/ReplayRounded';
import RestartAltRoundedIcon from '@mui/icons-material/RestartAltRounded';
import SettingsBrightnessRoundedIcon from '@mui/icons-material/SettingsBrightnessRounded';
import TuneRoundedIcon from '@mui/icons-material/TuneRounded';
import {
  Box,
  Button,
  Chip,
  Divider,
  Drawer,
  IconButton,
  MenuItem,
  Select,
  Slider,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
  useColorScheme,
} from '@mui/material';
import { useSnackbar } from 'notistack';
import { type ReactNode, useEffect, useState } from 'react';
import { useDesign } from './context';
import {
  ACCENTS,
  type AccentId,
  COMBOS,
  SHIPPED,
  type DesignConfig,
  FONTS,
  type FontId,
  loadSaved,
  NEUTRALS,
  type NeutralId,
  storeSaved,
} from './options';

const WIDTH = 340;
const same = (a: DesignConfig, b: DesignConfig) => JSON.stringify(a) === JSON.stringify(b);

/** Every font at one weight, so the font menus can show each name in its own face. */
function useAllFonts(open: boolean) {
  useEffect(() => {
    if (!open || document.getElementById('lab-fonts-all')) return;
    const families = Object.values(FONTS)
      .filter((f) => f.google)
      .map((f) => `family=${f.google!.replace(/ /g, '+')}:wght@600`);
    const link = Object.assign(document.createElement('link'), {
      id: 'lab-fonts-all',
      rel: 'stylesheet',
      href: `https://fonts.googleapis.com/css2?${families.join('&')}&display=swap`,
    });
    document.head.append(link);
  }, [open]);
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Stack spacing={1.25}>
      <Typography variant="overline" color="text.secondary" sx={{ lineHeight: 1.5 }}>
        {title}
      </Typography>
      {children}
    </Stack>
  );
}

function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Record<T, string>;
  onChange: (v: T) => void;
}) {
  return (
    <Stack spacing={0.5}>
      <Typography variant="caption" sx={{ fontWeight: 600 }}>
        {label}
      </Typography>
      <ToggleButtonGroup
        exclusive
        size="small"
        fullWidth
        value={value}
        onChange={(_e, v: T | null) => v && onChange(v)}
        sx={{ '& .MuiToggleButton-root': { py: 0.5, textTransform: 'none', fontSize: 12 } }}
      >
        {(Object.keys(options) as T[]).map((k) => (
          <ToggleButton key={k} value={k}>
            {options[k]}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
    </Stack>
  );
}

function FontSelect({
  label,
  value,
  onChange,
  allowSame,
}: {
  label: string;
  value: FontId | 'same';
  onChange: (v: FontId | 'same') => void;
  allowSame?: boolean;
}) {
  return (
    <Stack spacing={0.5}>
      <Typography variant="caption" sx={{ fontWeight: 600 }}>
        {label}
      </Typography>
      <Select size="small" value={value} onChange={(e) => onChange(e.target.value)}>
        {allowSame && <MenuItem value="same">Same as body</MenuItem>}
        {(Object.keys(FONTS) as FontId[]).map((id) => (
          <MenuItem key={id} value={id} sx={{ fontFamily: FONTS[id].css, fontWeight: 600 }}>
            {FONTS[id].label}
          </MenuItem>
        ))}
      </Select>
    </Stack>
  );
}

/**
 * Dev-only panel for trying fonts, colours, shapes and motion on the real dashboard. It has no button:
 * Alt+D opens and closes it; Alt+[ and Alt+] step through the combinations.
 */
export function DesignLab() {
  const { config, setConfig, replay } = useDesign();
  const { mode, setMode } = useColorScheme();
  const { enqueueSnackbar } = useSnackbar();
  const [open, setOpen] = useState(() => localStorage.getItem('linkpost.designLab.open') === '1');
  const [saved, setSaved] = useState(loadSaved);
  const [name, setName] = useState('');
  useAllFonts(open);

  const set = <K extends keyof DesignConfig>(key: K, value: DesignConfig[K]) => setConfig({ ...config, [key]: value });
  const all = { ...COMBOS, ...saved };
  const names = Object.keys(all);
  const active = names.find((n) => same(all[n], config));

  const toggle = (next: boolean) => {
    setOpen(next);
    localStorage.setItem('linkpost.designLab.open', next ? '1' : '0');
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey) return;
      if (e.code === 'KeyD') {
        e.preventDefault();
        toggle(!open);
      } else if (e.code === 'BracketLeft' || e.code === 'BracketRight') {
        e.preventDefault();
        const i = active ? names.indexOf(active) : -1;
        const next = names[(i + (e.code === 'BracketRight' ? 1 : names.length - 1)) % names.length];
        setConfig(all[next]);
        enqueueSnackbar(next, { autoHideDuration: 1200 });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const saveCombo = () => {
    const key = name.trim();
    if (!key) return;
    const next = { ...saved, [key]: config };
    setSaved(next);
    storeSaved(next);
    setName('');
  };
  const removeCombo = (key: string) => {
    const next = { ...saved };
    delete next[key];
    setSaved(next);
    storeSaved(next);
  };
  const copy = () =>
    void navigator.clipboard
      .writeText(JSON.stringify(config, null, 2))
      .then(() => enqueueSnackbar('Config copied', { variant: 'success' }));

  return (
    <>
      <Drawer
        anchor="right"
        variant="persistent"
        open={open}
        slotProps={{
          paper: {
            sx: { width: WIDTH, maxWidth: '100vw', borderLeft: 1, borderColor: 'divider', boxShadow: 12, zIndex: 1300 },
          },
        }}
      >
        <Stack direction="row" sx={{ alignItems: 'center', px: 2, py: 1.5, gap: 1 }}>
          <TuneRoundedIcon color="primary" />
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            Design lab
          </Typography>
          <ToggleButtonGroup
            exclusive
            size="small"
            value={mode ?? 'system'}
            onChange={(_e, v: 'light' | 'dark' | 'system' | null) => v && setMode(v)}
          >
            <ToggleButton value="light" aria-label="Light">
              <LightModeRoundedIcon fontSize="small" />
            </ToggleButton>
            <ToggleButton value="system" aria-label="System">
              <SettingsBrightnessRoundedIcon fontSize="small" />
            </ToggleButton>
            <ToggleButton value="dark" aria-label="Dark">
              <DarkModeRoundedIcon fontSize="small" />
            </ToggleButton>
          </ToggleButtonGroup>
          <IconButton onClick={() => toggle(false)} aria-label="Close design lab" size="small">
            <CloseRoundedIcon />
          </IconButton>
        </Stack>
        <Divider />

        <Stack spacing={3} sx={{ p: 2, overflowY: 'auto', flexGrow: 1 }}>
          <Section title="Combinations">
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
              {names.map((n) => (
                <Chip
                  key={n}
                  label={n}
                  size="small"
                  color={n === active ? 'primary' : 'default'}
                  variant={n === active ? 'filled' : 'outlined'}
                  onClick={() => setConfig(all[n])}
                  onDelete={n in saved ? () => removeCombo(n) : undefined}
                />
              ))}
            </Box>
            <Stack direction="row" spacing={1}>
              <TextField
                variant="outlined"
                placeholder="Name this combination"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && saveCombo()}
              />
              <Button variant="outlined" onClick={saveCombo} disabled={!name.trim()}>
                Save
              </Button>
            </Stack>
            <Typography variant="caption" color="text.secondary">
              Alt+[ and Alt+] step through these. Saved ones stay in this browser.
            </Typography>
          </Section>

          <Section title="Typography">
            <FontSelect label="Body" value={config.bodyFont} onChange={(v) => set('bodyFont', v as FontId)} />
            <FontSelect label="Headings" value={config.headingFont} onChange={(v) => set('headingFont', v)} allowSame />
            <Choice label="Type tuning" value={config.type} options={{ current: 'Current', refined: 'Refined' }} onChange={(v) => set('type', v)} />
          </Section>

          <Section title="Colour">
            <Stack spacing={0.5}>
              <Typography variant="caption" sx={{ fontWeight: 600 }}>
                Accent
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {(Object.keys(ACCENTS) as AccentId[]).map((id) => (
                  <Tooltip key={id} title={ACCENTS[id].label}>
                    <Box
                      component="button"
                      onClick={() => set('accent', id)}
                      aria-label={ACCENTS[id].label}
                      sx={{
                        width: 32,
                        height: 32,
                        borderRadius: '50%',
                        cursor: 'pointer',
                        border: 2,
                        borderColor: config.accent === id ? 'text.primary' : 'transparent',
                        outline: '2px solid',
                        outlineColor: 'background.paper',
                        outlineOffset: -4,
                        background: `linear-gradient(135deg, ${ACCENTS[id].light.primary} 50%, ${ACCENTS[id].light.secondary} 50%)`,
                      }}
                    />
                  </Tooltip>
                ))}
              </Box>
            </Stack>
            <Choice
              label="Neutrals"
              value={config.neutral}
              options={Object.fromEntries(Object.entries(NEUTRALS).map(([k, n]) => [k, n.label])) as Record<NeutralId, string>}
              onChange={(v) => set('neutral', v)}
            />
            <Choice label="Background" value={config.canvas} options={{ plain: 'Plain', glow: 'Glow', dots: 'Dots' }} onChange={(v) => set('canvas', v)} />
          </Section>

          <Section title="Shape">
            <Stack spacing={0.5}>
              <Typography variant="caption" sx={{ fontWeight: 600 }}>
                Corner radius: {config.radius}px
              </Typography>
              <Slider
                size="small"
                min={4}
                max={24}
                step={2}
                marks
                value={config.radius}
                onChange={(_e, v) => set('radius', v)}
              />
            </Stack>
            <Choice label="Buttons" value={config.buttonShape} options={{ rounded: 'Rounded', pill: 'Pill' }} onChange={(v) => set('buttonShape', v)} />
            <Choice
              label="Main button"
              value={config.buttonStyle}
              options={{ solid: 'Solid', gradient: 'Gradient', glow: 'Glow' }}
              onChange={(v) => set('buttonStyle', v)}
            />
          </Section>

          <Section title="Surfaces">
            <Choice
              label="Cards"
              value={config.cards}
              options={{ outlined: 'Outlined', elevated: 'Elevated', glass: 'Glass' }}
              onChange={(v) => set('cards', v)}
            />
            <Choice label="Inputs" value={config.inputs} options={{ outlined: 'Outlined', filled: 'Filled' }} onChange={(v) => set('inputs', v)} />
            <Choice label="Top bar" value={config.appBar} options={{ solid: 'Solid', glass: 'Frosted' }} onChange={(v) => set('appBar', v)} />
          </Section>

          <Section title="Motion">
            <Choice
              label="Animations"
              value={config.motion}
              options={{ off: 'Off', subtle: 'Subtle', expressive: 'Expressive' }}
              onChange={(v) => {
                set('motion', v);
                replay();
              }}
            />
            <Button startIcon={<ReplayRoundedIcon />} onClick={replay} disabled={config.motion === 'off'}>
              Replay page entrance
            </Button>
            <Typography variant="caption" color="text.secondary">
              Page transitions, cards and rows coming in, hover lift, button press, dialogs popping in, and the phone
              preview&apos;s entrance. Turned off for anyone whose system asks for reduced motion.
            </Typography>
          </Section>
        </Stack>

        <Divider />
        <Stack direction="row" spacing={1} sx={{ p: 2 }}>
          <Button fullWidth variant="contained" startIcon={<ContentCopyRoundedIcon />} onClick={copy}>
            Copy config
          </Button>
          <Button fullWidth startIcon={<RestartAltRoundedIcon />} onClick={() => setConfig(SHIPPED)} disabled={same(config, SHIPPED)}>
            Shipped
          </Button>
        </Stack>
      </Drawer>
    </>
  );
}
