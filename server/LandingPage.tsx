import { Document } from './Document';
import { DESCRIPTION, FAQ, KEYWORDS, LIMITS, SITE_NAME, TAGLINE } from './site';
import siteCss from './site.css?inline';

const FEATURES = [
  {
    title: 'Completely free',
    text: 'Every feature, every theme, analytics and QR codes. No paid plan, no trial, no credit card.',
  },
  {
    title: 'All your links in one place',
    text: `Up to ${LIMITS.linksPerPage} links per page. Drag to reorder, hide a link for later, edit in seconds.`,
  },
  {
    title: 'Make it yours',
    text: '6 themes, 4 button styles, 4 fonts and your own colours, with a live preview while you edit.',
  },
  {
    title: 'See what people click',
    text: `Page views and clicks for every link, day by day, for the last ${LIMITS.analyticsDays} days.`,
  },
  {
    title: 'Share anywhere',
    text: 'One short link for Instagram, TikTok, YouTube or X, plus a QR code for posters, cards and slides.',
  },
  {
    title: 'Socials built in',
    text: 'Icons for Instagram, YouTube, X, TikTok, Threads, Twitch, Spotify, LinkedIn, GitHub, Facebook, WhatsApp, email and your website.',
  },
];

const steps = (siteUrl: string) => [
  { title: 'Sign in', text: 'Use Google, GitHub or your phone number.' },
  { title: 'Pick your name', text: `Your page lives at ${siteUrl.replace(/^https?:\/\//, '')}/yourname.` },
  { title: 'Add links and share', text: 'Add your links, choose a theme, and put your page in your bio.' },
];

const structuredData = (siteUrl: string) => ({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': `${siteUrl}/#website`,
      name: SITE_NAME,
      url: siteUrl,
      description: DESCRIPTION,
    },
    {
      '@type': 'WebApplication',
      name: SITE_NAME,
      url: siteUrl,
      applicationCategory: 'SocialNetworkingApplication',
      operatingSystem: 'Any (web browser)',
      description: DESCRIPTION,
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      featureList: FEATURES.map((f) => f.title),
    },
    {
      '@type': 'FAQPage',
      mainEntity: FAQ.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    },
  ],
});

/** The landing page at "/". */
export const landingDocument = (siteUrl: string) => (
  <Document
    title={`${SITE_NAME}: Free link tree and link in bio page`}
    shareTitle={`${SITE_NAME}: ${TAGLINE}`}
    description={DESCRIPTION}
    keywords={KEYWORDS}
    canonical={siteUrl}
    robots="index, follow"
    image={`${siteUrl}/og.png`}
    largeImage
    css={siteCss}
    jsonLd={structuredData(siteUrl)}
  >
    <div className="landing">
      <header>
        <div className="glow glow-left" />
        <div className="glow glow-right" />
        <div className="hero">
          <p className="badge">100% free · No credit card</p>
          <h1>{TAGLINE}</h1>
          <p className="lead">
            {SITE_NAME} is a free link tree (link-in-bio page). Put your profiles, shop, videos and projects on one simple page, pick
            a theme, and see what people click.
          </p>
          <div className="actions">
            <a className="button white" href="/login">
              Create your free page
            </a>
            <a className="button ghost" href="#how-it-works">
              How it works
            </a>
          </div>
        </div>
      </header>

      <main>
        <section aria-labelledby="features">
          <h2 id="features">Everything you need, free</h2>
          <ul className="features">
            {FEATURES.map((f) => (
              <li key={f.title}>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section id="how-it-works" aria-labelledby="how">
          <h2 id="how">Your page in a minute</h2>
          <ol className="steps">
            {steps(siteUrl).map((s, i) => (
              <li key={s.title}>
                <span className="number">{i + 1}</span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="narrow" aria-labelledby="faq">
          <h2 id="faq">Questions</h2>
          <div className="faq">
            {FAQ.map((f) => (
              <details key={f.q}>
                <summary>
                  <span>{f.q}</span>
                  <span className="plus" aria-hidden>
                    +
                  </span>
                </summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="closing">
          <h2>Ready? It’s free.</h2>
          <a className="button white" href="/login">
            Create your free page
          </a>
        </section>
      </main>

      <footer>
        {SITE_NAME}: a free link-in-bio page. · <a href="/login">Sign in</a>
      </footer>
    </div>
  </Document>
);
