import type { ReactNode } from 'react';
import { SITE_NAME } from './site';

/** JSON for a <script>, with `<` escaped so user text cannot close the tag. */
export const scriptJson = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c');

export interface DocumentProps {
  title: string;
  description?: string;
  /** Absolute URL: rel=canonical and og:url. */
  canonical?: string;
  robots: 'index, follow' | 'noindex, nofollow';
  /** Share title, when it differs from the document title. */
  shareTitle?: string;
  shareType?: 'website' | 'profile';
  image?: string | null;
  largeImage?: boolean;
  keywords?: string[];
  css: string;
  jsonLd?: unknown;
  /** Inline script run at the end of the body. */
  script?: string;
  children: ReactNode;
}

/** A complete HTML page. Rendered to static markup: no React runs in the browser. */
export function Document(p: DocumentProps) {
  const shareTitle = p.shareTitle ?? p.title;
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{p.title}</title>
        {p.description && <meta name="description" content={p.description} />}
        {p.keywords && <meta name="keywords" content={p.keywords.join(',')} />}
        <meta name="application-name" content={SITE_NAME} />
        <meta name="robots" content={p.robots} />
        <meta name="format-detection" content="telephone=no" />
        {p.canonical && (
          <>
            <link rel="canonical" href={p.canonical} />
            <meta property="og:url" content={p.canonical} />
            <meta property="og:site_name" content={SITE_NAME} />
            <meta property="og:type" content={p.shareType ?? 'website'} />
            <meta property="og:title" content={shareTitle} />
            {p.description && <meta property="og:description" content={p.description} />}
            {p.image && <meta property="og:image" content={p.image} />}
            <meta name="twitter:card" content={p.largeImage ? 'summary_large_image' : 'summary'} />
            <meta name="twitter:title" content={shareTitle} />
            {p.description && <meta name="twitter:description" content={p.description} />}
            {p.image && <meta name="twitter:image" content={p.image} />}
          </>
        )}
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="apple-touch-icon" href="/logo192.png" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* Same fonts as app.html */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Montserrat:wght@500;700&display=swap"
        />
        <style dangerouslySetInnerHTML={{ __html: `body{margin:0}${p.css}` }} />
        {p.jsonLd !== undefined && (
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: scriptJson(p.jsonLd) }} />
        )}
      </head>
      <body>
        {p.children}
        {p.script && <script dangerouslySetInnerHTML={{ __html: p.script }} />}
      </body>
    </html>
  );
}
