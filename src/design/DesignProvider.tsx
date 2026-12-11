import { CssBaseline, GlobalStyles, ThemeProvider } from '@mui/material';
import { lazy, type ReactNode, Suspense, useEffect, useMemo, useState } from 'react';
import { buildTheme } from '../theme';
import { DesignContext } from './context';
import { designCss } from './globalStyles';
import { SHIPPED, type DesignConfig, googleFontsHref, loadConfig, saveConfig } from './options';

/** The lab exists only under `vite dev` (Alt+D opens it): production always uses SHIPPED and drops the panel's code. */
const LAB = import.meta.env.DEV;
const DesignLab = LAB ? lazy(() => import('./DesignLab').then((m) => ({ default: m.DesignLab }))) : () => null;

function useLabFonts(config: DesignConfig) {
  useEffect(() => {
    if (!LAB) return;
    const href = googleFontsHref(config);
    let link = document.getElementById('lab-fonts') as HTMLLinkElement | null;
    if (!href) return link?.remove();
    if (!link) {
      link = Object.assign(document.createElement('link'), { id: 'lab-fonts', rel: 'stylesheet' });
      document.head.append(link);
    }
    if (link.href !== href) link.href = href;
  }, [config]);
}

/** MUI theme for the dashboard, built from the design config (the lab's choice in dev, SHIPPED otherwise). */
export function DesignProvider({ children }: { children: ReactNode }) {
  const [config, setConfigState] = useState<DesignConfig>(() => (LAB ? loadConfig() : SHIPPED));
  const [replayKey, setReplayKey] = useState(0);
  const theme = useMemo(() => buildTheme(config), [config]);
  const css = useMemo(() => designCss(config), [config]);
  useLabFonts(config);

  const state = useMemo(
    () => ({
      config,
      setConfig: (c: DesignConfig) => {
        setConfigState(c);
        saveConfig(c);
      },
      replayKey,
      replay: () => setReplayKey((k) => k + 1),
    }),
    [config, replayKey],
  );

  return (
    <DesignContext value={state}>
      <ThemeProvider theme={theme} defaultMode="system">
        <CssBaseline />
        {css.trim() && <GlobalStyles styles={css} />}
        {children}
        {LAB && (
          <Suspense fallback={null}>
            <DesignLab />
          </Suspense>
        )}
      </ThemeProvider>
    </DesignContext>
  );
}
