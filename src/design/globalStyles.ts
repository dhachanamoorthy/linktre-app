import type { DesignConfig } from './options';

/**
 * Global CSS for the canvas and motion settings. Components opt in with class names that do
 * nothing on their own: `app-canvas` (page background), `app-page` (route content), `app-stagger`
 * (children enter one after another), `app-lift` (hover lift), `app-preview` (phone preview).
 */

const MOTION = {
  subtle: { dur: 240, rise: 6, step: 35, lift: 2, press: 0.98, ease: 'cubic-bezier(.2, .8, .2, 1)' },
  expressive: { dur: 460, rise: 16, step: 60, lift: 4, press: 0.96, ease: 'cubic-bezier(.34, 1.4, .64, 1)' },
};

function canvasCss(c: DesignConfig) {
  if (c.canvas === 'glow')
    return `.app-canvas {
      background-image:
        radial-gradient(60rem 30rem at 10% -10%, rgba(var(--mui-palette-primary-mainChannel) / 0.12), transparent 60%),
        radial-gradient(50rem 30rem at 100% 0%, rgba(var(--mui-palette-secondary-mainChannel) / 0.10), transparent 60%);
      background-attachment: fixed;
    }`;
  if (c.canvas === 'dots')
    return `.app-canvas {
      background-image: radial-gradient(rgba(var(--mui-palette-text-primaryChannel) / 0.09) 1px, transparent 1px);
      background-size: 22px 22px;
      background-attachment: fixed;
    }`;
  return '';
}

function motionCss(c: DesignConfig) {
  if (c.motion === 'off') return '';
  const m = MOTION[c.motion];
  // Only the first few children wait their turn; later ones (and newly added rows) come in together.
  const delays = Array.from({ length: 8 }, (_, i) => `> :nth-of-type(${i + 1}) { animation-delay: ${i * m.step}ms; }`)
    .map((rule) => `.app-stagger ${rule}\n.app-preview .lp-links ${rule.replace('> ', '> li')}`)
    .join('\n');
  // `translate` and `scale` are separate from `transform`, so they don't fight dnd-kit's inline transform.
  return `
  @keyframes app-rise { from { opacity: 0; translate: 0 ${m.rise}px; } }
  @keyframes app-pop { from { opacity: 0; scale: .94; } }
  @keyframes app-fade { from { opacity: 0; } }
  @media (prefers-reduced-motion: no-preference) {
    .app-page { animation: app-rise ${m.dur}ms ${m.ease} backwards; }
    .app-stagger > * { animation: app-rise ${m.dur}ms ${m.ease} backwards; }
    ${delays}
    /* A page's content replacing its loading skeleton, and a tab's panel replacing the previous one. */
    .app-page > *, .app-page .MuiTabs-root ~ * { animation: app-fade ${m.dur}ms ease-out backwards; }
    .MuiDialog-paper, .MuiPopover-paper { animation: app-pop ${m.dur}ms ${m.ease} backwards; }

    .app-lift { transition: translate ${m.dur}ms ${m.ease}, box-shadow ${m.dur}ms ${m.ease}, border-color .2s; }
    .app-lift:hover {
      translate: 0 -${m.lift}px;
      box-shadow: 0 2px 4px rgb(16 24 40 / 0.06), 0 14px 32px -8px rgb(16 24 40 / 0.22);
      border-color: rgba(var(--mui-palette-primary-mainChannel) / 0.35);
    }

    .MuiButtonBase-root { transition-property: background-color, box-shadow, border-color, color, scale, filter; }
    .MuiButton-root:active, .MuiIconButton-root:active, .MuiToggleButton-root:active, .MuiChip-clickable:active {
      scale: ${m.press};
      transition: scale 80ms ease-out;
    }
    .MuiTab-root { transition: color .2s; }
    .MuiTabs-indicator { transition-timing-function: ${m.ease} !important; transition-duration: ${m.dur}ms !important; }
    body { transition: background-color .3s, color .3s; }

    /* Phone preview: the public page's own entrance, hover and press. */
    .app-preview .lp-page { transition: background .4s, color .4s; }
    .app-preview .lp-avatar { animation: app-pop ${m.dur}ms ${m.ease} backwards; }
    .app-preview .lp-title, .app-preview .lp-bio, .app-preview .lp-socials { animation: app-rise ${m.dur}ms ${m.ease} 60ms backwards; }
    .app-preview .lp-links > li { animation: app-rise ${m.dur}ms ${m.ease} backwards; }
    .app-preview .lp-links a { transition: translate ${m.dur}ms ${m.ease}, scale 80ms ease-out, box-shadow .2s, filter .2s; }
    .app-preview .lp-links a:hover { transform: none; translate: 0 -${m.lift}px; filter: brightness(1.06); }
    .app-preview .lp-links a:active { scale: ${m.press}; }
  }`;
}

export const designCss = (c: DesignConfig) => `${canvasCss(c)}\n${motionCss(c)}`;
