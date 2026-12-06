import { SOCIAL_LABELS } from '../lib/socials';
import { SOCIAL_KEYS, type Socials, type TreeTheme } from '../lib/types';
import { resolveTheme } from '../theme/presets';
import { SocialIcon } from './SocialIcon';

export interface PublicPageData {
  title: string;
  bio: string;
  avatarUrl: string | null;
  socials: Socials;
  theme: TreeTheme;
}

interface Props {
  page: PublicPageData;
  /** `href` is what the button points at: the click counter on the real page, the URL itself in the preview. */
  links: { id: string; title: string; href: string }[];
  /** Phone preview in the dashboard: smaller, no headings or navigation of its own, links open in a new tab. */
  preview?: boolean;
}

/**
 * A user's public page. Rendered on the server for /<name> and in the dashboard's phone preview, so it
 * uses no MUI, hooks or browser APIs. Styles are in page.css; the caller loads it.
 */
export function PublicPage({ page, links, preview = false }: Props) {
  const t = resolveTheme(page.theme);
  const socials = SOCIAL_KEYS.filter((k) => page.socials[k]);
  const Root = preview ? 'div' : 'main';
  const Title = preview ? 'p' : 'h1';

  return (
    <Root
      className={preview ? 'lp-page lp-preview' : 'lp-page'}
      style={{ background: t.background, color: t.text, fontFamily: t.fontFamily }}
    >
      <div className="lp-column">
        {page.avatarUrl ? (
          <img className="lp-avatar" src={page.avatarUrl} alt="" width={96} height={96} />
        ) : (
          <div
            className="lp-avatar"
            // Outline themes have no button colour, so the initial takes the page's own colours.
            style={
              t.outline ? { border: `2px solid ${t.text}`, color: t.text } : { background: t.button, color: t.buttonText }
            }
            aria-hidden
          >
            {page.title.charAt(0).toUpperCase()}
          </div>
        )}
        <Title className="lp-title">{page.title}</Title>
        {page.bio && (
          <p className="lp-bio" style={{ color: t.muted }}>
            {page.bio}
          </p>
        )}

        {socials.length > 0 &&
          (preview ? (
            <div className="lp-socials">
              {socials.map((k) => (
                <span key={k}>
                  <SocialIcon kind={k} size={20} />
                </span>
              ))}
            </div>
          ) : (
            <nav className="lp-socials" aria-label="Social profiles">
              {socials.map((k) => (
                <a
                  key={k}
                  href={page.socials[k]}
                  aria-label={SOCIAL_LABELS[k]}
                  title={SOCIAL_LABELS[k]}
                  rel="noopener noreferrer me"
                >
                  <SocialIcon kind={k} size={24} />
                </a>
              ))}
            </nav>
          ))}

        {links.length > 0 ? (
          <ul className="lp-links">
            {links.map((link) => (
              <li key={link.id}>
                <a
                  href={link.href}
                  target={preview ? '_blank' : undefined}
                  rel="noopener noreferrer"
                  style={{
                    background: t.button,
                    color: t.buttonText,
                    borderRadius: t.radius,
                    border: `2px solid ${t.outline ? t.text : 'transparent'}`,
                  }}
                >
                  {link.title}
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="lp-empty" style={{ color: t.muted }}>
            {preview ? 'Your links will appear here' : 'No links yet.'}
          </p>
        )}

        {!preview && (
          <a className="lp-made-with" href="/">
            Made with Linkpost
          </a>
        )}
      </div>
    </Root>
  );
}
