import type { APIRoute } from 'astro';
import { getPosts, getServices } from '../lib/content';

export const prerender = false;

export const GET: APIRoute = async ({ site }) => {
  const origin = (site?.toString() || 'https://www.krainii.com.ua').replace(
    /\/$/,
    ''
  );

  const [postsUk, postsPl, servicesUk, servicesPl] = await Promise.all([
    getPosts('uk'),
    getPosts('pl'),
    getServices('uk'),
    getServices('pl'),
  ]);

  const staticPairs = [
    { uk: '/', pl: '/pl' },
    { uk: '/posluhy', pl: '/pl/uslugi' },
    { uk: '/blog', pl: '/pl/blog' },
    { uk: '/polityka-konfidentsiinosti', pl: '/pl/polityka-prywatnosci' },
  ];

  const entries: Array<{ loc: string; uk?: string; pl?: string; lastmod?: string }> = [];

  for (const pair of staticPairs) {
    entries.push({ loc: `${origin}${pair.uk}`, uk: `${origin}${pair.uk}`, pl: `${origin}${pair.pl}` });
    entries.push({ loc: `${origin}${pair.pl}`, uk: `${origin}${pair.uk}`, pl: `${origin}${pair.pl}` });
  }

  for (const s of servicesUk) {
    const ukUrl = `${origin}/posluhy/${s.slug}`;
    const plUrl = s.translationSlug ? `${origin}/pl/uslugi/${s.translationSlug}` : undefined;
    entries.push({ loc: ukUrl, uk: ukUrl, pl: plUrl });
  }

  for (const s of servicesPl) {
    const plUrl = `${origin}/pl/uslugi/${s.slug}`;
    const ukUrl = s.translationSlug ? `${origin}/posluhy/${s.translationSlug}` : undefined;
    entries.push({ loc: plUrl, uk: ukUrl, pl: plUrl });
  }

  for (const p of postsUk) {
    const ukUrl = `${origin}/blog/${p.slug}`;
    const plUrl = p.translationSlug ? `${origin}/pl/blog/${p.translationSlug}` : undefined;
    entries.push({ loc: ukUrl, uk: ukUrl, pl: plUrl, lastmod: p.publishedDate });
  }

  for (const p of postsPl) {
    const plUrl = `${origin}/pl/blog/${p.slug}`;
    const ukUrl = p.translationSlug ? `${origin}/blog/${p.translationSlug}` : undefined;
    entries.push({ loc: plUrl, uk: ukUrl, pl: plUrl, lastmod: p.publishedDate });
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries
  .map(
    (e) => `  <url>
    <loc>${e.loc}</loc>${e.lastmod ? `\n    <lastmod>${e.lastmod}</lastmod>` : ''}${
      e.uk
        ? `\n    <xhtml:link rel="alternate" hreflang="uk-UA" href="${e.uk}" />\n    <xhtml:link rel="alternate" hreflang="x-default" href="${e.uk}" />`
        : ''
    }${e.pl ? `\n    <xhtml:link rel="alternate" hreflang="pl-PL" href="${e.pl}" />` : ''}
  </url>`
  )
  .join('\n')}
</urlset>`;

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=86400',
    },
  });
};
