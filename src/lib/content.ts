import Markdoc from '@markdoc/markdoc';
import { toHTML, uriLooksSafe } from '@portabletext/to-html';
import type { Locale } from '../i18n/ui';
import { getSanityClient, urlForImage } from './sanity';
import { translateUkToPl, translateHtmlUkToPl } from './translate';

import siteSettingsFallback from '../data/settings/site.json';
import faqUkFallback from '../data/faq/uk.json';
import faqPlFallback from '../data/faq/pl.json';

const rawServicesUk = import.meta.glob('../data/services-uk/*.mdoc', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const rawServicesPl = import.meta.glob('../data/services-pl/*.mdoc', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const rawPostsUk = import.meta.glob('../data/posts-uk/*.mdoc', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const rawPostsPl = import.meta.glob('../data/posts-pl/*.mdoc', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

export interface SiteSettings {
  lawyerNameUk: string;
  lawyerNamePl: string;
  certificateNumber: string;
  experienceYears: string;
  phonePoland: string;
  email: string;
  addressPoland: string;
  telegramUrl: string;
  whatsappUrl: string;
  viberUrl: string;
  workingHoursUk: string;
  workingHoursPl: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface TocItem {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface ServiceEntry {
  slug: string;
  title: string;
  shortDescription: string;
  category: string;
  icon: string;
  order: number;
  featured: boolean;
  highlights: string[];
  translationSlug?: string;
  seoTitle?: string;
  seoDescription?: string;
}

export interface ServiceWithHtml extends ServiceEntry {
  html: string;
}

export type CoverFitMode = 'auto' | 'cover' | 'contain';
export type CoverPostSize = 'full' | 'wide' | 'medium' | 'small' | 'hide';
export type CoverPostAlign = 'left' | 'center' | 'right';

export interface PostEntry {
  slug: string;
  title: string;
  excerpt: string;
  publishedDate: string;
  category: string;
  readingTime: number;
  featured?: boolean;
  layoutMode?: 'single' | 'cards';
  coverImageUrl?: string | null;
  coverAmbientUrl?: string | null;
  coverImageAlt?: string | null;
  coverAspectRatio?: number | null;
  coverFit?: CoverFitMode;
  coverObjectPosition?: string;
  coverPostSize?: CoverPostSize;
  coverPostAlign?: CoverPostAlign;
  translationSlug?: string;
  seoTitle?: string;
  seoDescription?: string;
}

export interface PostWithHtml extends PostEntry {
  html: string;
  toc: TocItem[];
  sectionCards?: string[];
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function unquoteScalar(raw: string): string {
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed
      .slice(1, -1)
      .replace(/\\"/g, '"')
      .replace(/\\'/g, "'");
  }
  return trimmed;
}

function parseMdocFile(rawContent: string): {
  data: Record<string, any>;
  body: string;
} {
  const match = rawContent.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) {
    return { data: {}, body: rawContent };
  }

  const [, frontmatter, body] = match;
  const data: Record<string, any> = {};
  const lines = frontmatter.split(/\r?\n/);
  let currentListKey: string | null = null;

  for (const line of lines) {
    if (!line.trim()) continue;

    const listMatch = line.match(/^\s+-\s+(.*)$/);
    if (listMatch && currentListKey) {
      data[currentListKey].push(unquoteScalar(listMatch[1]));
      continue;
    }

    const kvMatch = line.match(/^([A-Za-z0-9_]+):\s*(.*)$/);
    if (kvMatch) {
      const [, key, rawVal] = kvMatch;
      if (!rawVal.trim()) {
        currentListKey = key;
        data[key] = [];
      } else {
        currentListKey = null;
        const val = unquoteScalar(rawVal);
        if (val === 'true') data[key] = true;
        else if (val === 'false') data[key] = false;
        else if (/^\d+$/.test(val) && (key === 'order' || key === 'readingTime'))
          data[key] = Number(val);
        else data[key] = val;
      }
    }
  }

  return { data, body };
}

function stripHtmlTags(html: string): string {
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
}

function injectHeadingIdsAndExtractToc(rawHtml: string): {
  html: string;
  toc: TocItem[];
} {
  const toc: TocItem[] = [];
  let counter = 0;

  const html = rawHtml.replace(
    /<h([23])([^>]*)>([\s\S]*?)<\/h\1>/gi,
    (_full, levelStr, attrs, inner) => {
      counter += 1;
      const level = Number(levelStr) as 2 | 3;
      const text = stripHtmlTags(inner);
      const id = `sec-${counter}`;
      if (text) {
        toc.push({ id, text, level });
      }
      const cleanAttrs = attrs.replace(/\sid="[^"]*"/i, '');
      const existingClsMatch = cleanAttrs.match(/\sclass="([^"]*)"/i);
      if (existingClsMatch) {
        const merged = cleanAttrs.replace(
          /\sclass="([^"]*)"/i,
          ` class="${existingClsMatch[1]} scroll-mt-28"`
        );
        return `<h${level}${merged} id="${id}">${inner}</h${level}>`;
      }
      return `<h${level}${cleanAttrs} id="${id}" class="scroll-mt-28">${inner}</h${level}>`;
    }
  );

  return { html, toc };
}

function renderMarkdocWithToc(markdownBody: string): {
  html: string;
  toc: TocItem[];
} {
  const ast = Markdoc.parse(markdownBody);
  const rawHtml = Markdoc.renderers.html(Markdoc.transform(ast));
  return injectHeadingIdsAndExtractToc(rawHtml);
}

function estimateReadingTime(html: string): number {
  const words = stripHtmlTags(html).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 180));
}
function extractYouTubeId(rawUrl: string): string | null {
  if (!rawUrl) return null;
  const m = rawUrl.match(
    /(?:youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
  );
  return m ? m[1] : null;
}

function renderPortableTextWithToc(
  blocks: any[],
  locale: Locale = 'uk',
  layoutMode: 'single' | 'cards' = 'single'
): {
  html: string;
  toc: TocItem[];
  sectionCards?: string[];
} {
  if (!Array.isArray(blocks) || blocks.length === 0) {
    return { html: '', toc: [] };
  }

  const ptOptions: Parameters<typeof toHTML>[1] = {
    components: {
      block: {
        lead: ({ children }) => `<p class="prose-lead">${children}</p>`,
        h2: ({ children }) => `<h2>${children}</h2>`,
        h3: ({ children }) => `<h3>${children}</h3>`,
        h4: ({ children }) => `<h4 class="prose-h4">${children}</h4>`,
        blockquote: ({ children }) => `<blockquote>${children}</blockquote>`,
      },
      types: {
        sectionCard: ({ value }) => {
          const eyebrow = value?.eyebrow ? escapeHtml(String(value.eyebrow).trim()) : '';
          const badge = value?.badge ? escapeHtml(String(value.badge).trim()) : '';
          const title = value?.title ? escapeHtml(String(value.title).trim()) : '';
          const variant = value?.variant || 'default';
          const variantCls =
            variant === 'gold'
              ? ' article-section-card-gold'
              : variant === 'cool'
                ? ' article-section-card-cool'
                : '';
          const innerBlocks = Array.isArray(value?.content) ? value.content : [];
          const innerHtml =
            innerBlocks.length > 0 ? toHTML(innerBlocks, ptOptions) : '';
          const marginCls = layoutMode === 'cards' ? '' : ' my-8';

          return `<section class="article-section-card${variantCls}${marginCls}">
            ${
              eyebrow
                ? `<p class="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-gold-400 font-semibold mb-2.5">${eyebrow}</p>`
                : ''
            }
            ${
              title
                ? `<div class="flex items-center gap-3 mb-4">
                    ${
                      badge
                        ? `<span class="w-10 h-10 rounded-xl bg-gold-400/15 border border-gold-400/35 text-gold-300 flex items-center justify-center text-lg shrink-0">${badge}</span>`
                        : ''
                    }
                    <h2 class="!m-0 text-xl sm:text-2xl font-extrabold text-white leading-snug tracking-[-0.025em]">${
                      badge ? `<span class="sr-only">${badge} </span>` : ''
                    }${title}</h2>
                  </div>`
                : ''
            }
            <div class="article-section-body">${innerHtml}</div>
          </section>`;
        },

        cardsGrid: ({ value }) => {
          const title = value?.title ? escapeHtml(String(value.title).trim()) : '';
          const cols =
            value?.columns === 3
              ? 'sm:grid-cols-2 lg:grid-cols-3'
              : value?.columns === 1
                ? 'grid-cols-1'
                : 'sm:grid-cols-2';
          const cards = Array.isArray(value?.cards) ? value.cards : [];
          if (cards.length === 0) return '';

          const cardsHtml = cards
            .map((c: any) => {
              const badge = c?.badge ? escapeHtml(String(c.badge).trim()) : '';
              const cTitle = escapeHtml(String(c?.title || '').trim());
              const subtitle = c?.subtitle
                ? escapeHtml(String(c.subtitle).trim())
                : '';
              const text = c?.text ? escapeHtml(String(c.text).trim()) : '';
              const linkLabel = c?.linkLabel
                ? escapeHtml(String(c.linkLabel).trim())
                : '';
              const rawHref = String(c?.linkHref || '').trim();
              const safeHref =
                rawHref && uriLooksSafe(rawHref) ? escapeHtml(rawHref) : '';
              const isExt = /^https?:\/\//i.test(rawHref);

              return `<div class="article-mini-card">
                <div class="mini-card-top">
                  ${badge ? `<span class="mini-card-badge">${badge}</span>` : '<span></span>'}
                  ${subtitle ? `<span class="mini-card-pill">${subtitle}</span>` : ''}
                </div>
                <div class="mini-card-body">
                  <p class="mini-card-title">${cTitle}</p>
                  ${text ? `<p class="mini-card-text">${text}</p>` : ''}
                </div>
                ${
                  safeHref
                    ? `<div class="mt-4 pt-3 border-t border-white/10">
                        <a href="${safeHref}"${
                          isExt ? ' target="_blank" rel="noopener noreferrer"' : ''
                        } class="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-300 hover:text-gold-400 no-underline">
                          <span>${linkLabel || (locale === 'pl' ? 'Szczegóły' : 'Детальніше')}</span>
                          <span>→</span>
                        </a>
                      </div>`
                    : ''
                }
              </div>`;
            })
            .join('');

          return `<div class="not-prose my-7">
            ${title ? `<p class="text-lg font-bold text-white mb-4">${title}</p>` : ''}
            <div class="grid grid-cols-1 ${cols} gap-4 items-stretch">${cardsHtml}</div>
          </div>`;
        },

        image: ({ value }) => {
          const builder = urlForImage(value);
          if (!builder) return '';
          const legacyCompact = value?.layout === 'compact';
          const size = value?.size || (legacyCompact ? 'medium' : 'full');
          const align = value?.align || 'center';
          const frame = value?.frame || 'glass';
          const wrap =
            value?.wrap === true && size !== 'full' && size !== 'wide' && align !== 'center';
          const widthMap: Record<string, number> = {
            full: 1400,
            wide: 1000,
            medium: 700,
            small: 480,
            tiny: 320,
          };
          const src = builder
            .width(widthMap[size] || 1400)
            .fit('max')
            .auto('format')
            .url();
          const alt = escapeHtml(value?.alt || '');
          const caption = value?.caption ? escapeHtml(value.caption) : '';
          const cls = [
            'post-img',
            `post-img--${size}`,
            `post-img--${align}`,
            `post-img--${frame}`,
            wrap ? 'post-img--wrap' : '',
          ]
            .filter(Boolean)
            .join(' ');
          const objPos = computeSanityObjectPosition(value, 'hotspot');
          const imgStyle =
            frame === 'circle' && objPos !== '50% 50%'
              ? ` style="object-position: ${escapeHtml(objPos)};"`
              : '';
          return `<figure class="${cls}"><img src="${src}" alt="${alt}" loading="lazy" decoding="async"${imgStyle} />${
            caption ? `<figcaption>${caption}</figcaption>` : ''
          }</figure>`;
        },

        callout: ({ value }) => {
          const tone = value?.tone || 'law';
          const title = value?.title ? escapeHtml(value.title) : '';
          const text = escapeHtml(value?.text || '');
          const toneMap: Record<
            string,
            { cls: string; badge: string; icon: string }
          > = {
            law: {
              cls: 'border-gold-400/40 bg-gold-400/[0.07]',
              badge: 'bg-gold-400/18 border-gold-400/40 text-gold-300',
              icon: '⚖️',
            },
            info: {
              cls: 'border-sky-400/35 bg-sky-400/[0.07]',
              badge: 'bg-sky-400/18 border-sky-400/40 text-sky-300',
              icon: '💡',
            },
            warning: {
              cls: 'border-amber-400/40 bg-amber-400/[0.08]',
              badge: 'bg-amber-400/18 border-amber-400/40 text-amber-300',
              icon: '⚠️',
            },
            success: {
              cls: 'border-emerald-400/35 bg-emerald-400/[0.07]',
              badge: 'bg-emerald-400/18 border-emerald-400/40 text-emerald-300',
              icon: '✅',
            },
          };
          const cfg = toneMap[tone] || toneMap.law;
          return `<div class="not-prose my-7 rounded-2xl border ${cfg.cls} p-5 sm:p-6 backdrop-blur-md">
            <div class="flex items-start gap-3.5">
              <span class="w-9 h-9 rounded-xl border ${cfg.badge} flex items-center justify-center text-base shrink-0">${cfg.icon}</span>
              <div class="min-w-0 flex-1">
                ${title ? `<p class="text-base font-bold text-white leading-snug mb-1.5">${title}</p>` : ''}
                <p class="text-sm sm:text-[15px] text-slate-200/95 leading-relaxed whitespace-pre-line m-0">${text}</p>
              </div>
            </div>
          </div>`;
        },

        keyValueCard: ({ value }) => {
          const title = value?.title ? escapeHtml(value.title.trim()) : '';
          const items = Array.isArray(value?.items) ? value.items : [];
          if (items.length === 0) return '';

          const rowsHtml = items
            .map((item: any) => {
              const rawLabel = String(item?.label || '').trim();
              const rawVal = String(item?.value || '').trim();
              const explicitNote = String(item?.note || '').trim();
              const copyable = Boolean(item?.copyable);

              // Smart split when value contains an em-dash explanation like "0001281541 — номер у реєстрі"
              let mainValue = rawVal;
              let subNote = explicitNote;
              if (!subNote) {
                const dashMatch = rawVal.match(/^([^\s—–-][\s\S]{1,42}?)\s+[—–]\s+([\s\S]+)$/);
                if (dashMatch) {
                  mainValue = dashMatch[1].trim();
                  subNote = dashMatch[2].trim();
                }
              }

              const labelHtml = escapeHtml(rawLabel);
              const mainHtml = escapeHtml(mainValue);
              const noteHtml = subNote ? escapeHtml(subNote) : '';
              const copyTarget = escapeHtml(mainValue);

              return `<div class="kv-row">
                <div class="kv-label">${labelHtml}</div>
                <div class="kv-val-wrap">
                  <div class="min-w-0">
                    <div class="kv-val-main">${mainHtml}</div>
                    ${noteHtml ? `<span class="kv-val-note">${noteHtml}</span>` : ''}
                  </div>
                  ${
                    copyable
                      ? `<button type="button" data-copy-val="${copyTarget}" class="kv-copy-btn" title="${
                          locale === 'pl' ? 'Kopiuj' : 'Скопіювати'
                        }">${locale === 'pl' ? 'Kopiuj' : 'Копіювати'}</button>`
                      : ''
                  }
                </div>
              </div>`;
            })
            .join('');

          return `<div class="kv-card">
            ${title ? `<div class="kv-card-header">${title}</div>` : ''}
            <div>${rowsHtml}</div>
          </div>`;
        },

        stepsBlock: ({ value }) => {
          const title = value?.title ? escapeHtml(value.title) : '';
          const steps = Array.isArray(value?.steps) ? value.steps : [];
          if (steps.length === 0) return '';
          const itemsHtml = steps
            .map((s: any, idx: number) => {
              const num = String(idx + 1).padStart(2, '0');
              const stTitle = escapeHtml(s?.title || '');
              const stText = escapeHtml(s?.text || '');
              return `<div class="relative flex gap-4 p-4 sm:p-5 rounded-2xl bg-white/[0.04] border border-white/10">
                <span class="font-mono-tech text-xs font-bold w-9 h-9 rounded-xl bg-gold-400/15 border border-gold-400/35 text-gold-300 flex items-center justify-center shrink-0">${num}</span>
                <div class="min-w-0">
                  <p class="text-base font-bold text-white leading-snug mb-1 m-0">${stTitle}</p>
                  <p class="text-sm text-slate-300/90 leading-relaxed whitespace-pre-line m-0">${stText}</p>
                </div>
              </div>`;
            })
            .join('');
          return `<div class="not-prose my-8 space-y-3">
            ${title ? `<p class="text-lg font-bold text-white mb-3">${title}</p>` : ''}
            ${itemsHtml}
          </div>`;
        },

        tableBlock: ({ value }) => {
          const caption = value?.caption ? escapeHtml(value.caption) : '';
          const headers = Array.isArray(value?.headers) ? value.headers : [];
          const rows = Array.isArray(value?.rows) ? value.rows : [];
          if (headers.length === 0 && rows.length === 0) return '';
          const thead =
            headers.length > 0
              ? `<thead><tr class="border-b border-white/15 bg-white/[0.06]">${headers
                  .map(
                    (h: string) =>
                      `<th class="px-4 py-3 text-left text-xs font-mono-tech uppercase tracking-wider text-gold-300 font-semibold">${escapeHtml(
                        h || ''
                      )}</th>`
                  )
                  .join('')}</tr></thead>`
              : '';
          const tbody = `<tbody>${rows
            .map((r: any) => {
              const cells = Array.isArray(r?.cells) ? r.cells : [];
              return `<tr class="border-b border-white/[0.07] last:border-0 hover:bg-white/[0.03]">${cells
                .map(
                  (c: string) =>
                    `<td class="px-4 py-3 text-sm text-slate-200 leading-relaxed">${escapeHtml(
                      c || ''
                    )}</td>`
                )
                .join('')}</tr>`;
            })
            .join('')}</tbody>`;
          return `<div class="not-prose my-8 overflow-x-auto rounded-2xl border border-white/14 bg-white/[0.03]">
            <table class="w-full border-collapse min-w-[460px]">${thead}${tbody}</table>
            ${caption ? `<p class="px-4 py-2.5 text-xs text-slate-400 border-t border-white/10 m-0">${caption}</p>` : ''}
          </div>`;
        },

        ctaBlock: ({ value }) => {
          const title = value?.title ? escapeHtml(value.title) : '';
          const text = value?.text ? escapeHtml(value.text) : '';
          const btn = escapeHtml(value?.buttonLabel || 'Консультація');
          const rawHref = value?.href || '#contact';
          const href = uriLooksSafe(rawHref) ? escapeHtml(rawHref) : '#contact';
          const isExternal = /^https?:\/\//i.test(rawHref);
          const extAttrs = isExternal
            ? ' target="_blank" rel="noopener noreferrer"'
            : '';
          return `<div class="cta-card not-prose">
            <div class="cta-card-copy">
              ${title ? `<p class="cta-card-title">${title}</p>` : ''}
              ${text ? `<p class="cta-card-text">${text}</p>` : ''}
            </div>
            <a href="${href}"${extAttrs} class="cta-card-btn">
              <span class="cta-card-btn-label">${btn}</span>
              <span class="cta-card-btn-arrow" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7"/><path d="M8 7h9v9"/></svg>
              </span>
            </a>
          </div>`;
        },

        imageGallery: ({ value }) => {
          const imgs = Array.isArray(value?.images) ? value.images : [];
          if (imgs.length === 0) return '';
          const cols = value?.columns === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2';
          const caption = value?.caption ? escapeHtml(value.caption) : '';
          const cards = imgs
            .map((img: any) => {
              const b = urlForImage(img);
              if (!b) return '';
              const src = b.width(900).height(650).fit('crop').auto('format').url();
              const alt = escapeHtml(img?.alt || '');
              return `<div class="overflow-hidden rounded-2xl border border-white/12 bg-white/[0.03] aspect-[16/11]">
                <img src="${src}" alt="${alt}" loading="lazy" decoding="async" class="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-500" />
              </div>`;
            })
            .join('');
          return `<figure class="not-prose my-8">
            <div class="grid grid-cols-1 ${cols} gap-4">${cards}</div>
            ${caption ? `<figcaption class="mt-2.5 text-xs text-slate-400 text-center">${caption}</figcaption>` : ''}
          </figure>`;
        },

        htmlBlock: ({ value }) => {
          const raw = String(value?.code || '');
          if (!raw.trim()) return '';
          const safe = raw
            .replace(/<script[\s\S]*?<\/script\s*>/gi, '')
            .replace(/<script[^>]*>/gi, '')
            .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
            .replace(/(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, '$1=$2#$2');
          return `<div class="not-prose html-embed my-8">${safe}</div>`;
        },

        youtubeEmbed: ({ value }) => {
          const videoId = extractYouTubeId(value?.url || '');
          if (!videoId) return '';
          const caption = value?.caption ? escapeHtml(value.caption) : '';
          return `<figure class="not-prose my-8 overflow-hidden rounded-2xl border border-white/14 bg-[#080F1E]">
            <div class="aspect-video w-full">
              <iframe src="https://www.youtube-nocookie.com/embed/${videoId}" title="${
                caption || 'YouTube video'
              }" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen class="w-full h-full border-0"></iframe>
            </div>
            ${caption ? `<figcaption class="px-4 py-2.5 text-xs text-slate-400 border-t border-white/10">${caption}</figcaption>` : ''}
          </figure>`;
        },

        inlineFaq: ({ value }) => {
          const title = value?.title ? escapeHtml(value.title) : '';
          const items = Array.isArray(value?.items) ? value.items : [];
          if (items.length === 0) return '';
          const detailsHtml = items
            .map((it: any) => {
              const q = escapeHtml(it?.question || '');
              const a = escapeHtml(it?.answer || '');
              return `<details class="group rounded-2xl border border-white/12 bg-white/[0.04] open:border-gold-400/40 transition-colors">
                <summary class="cursor-pointer list-none px-5 py-4 font-semibold text-sm sm:text-base text-white flex items-center justify-between gap-3">
                  <span>${q}</span>
                  <span class="text-gold-400 font-mono-tech text-lg leading-none transition-transform duration-200 group-open:rotate-45">+</span>
                </summary>
                <div class="px-5 pb-4 pt-0 text-sm text-slate-300/90 leading-relaxed whitespace-pre-line border-t border-white/[0.07] mt-1 pt-3">${a}</div>
              </details>`;
            })
            .join('');
          return `<div class="not-prose my-8 space-y-2.5">
            ${title ? `<p class="text-lg font-bold text-white mb-3">${title}</p>` : ''}
            ${detailsHtml}
          </div>`;
        },

        divider: ({ value }) => {
          const style = value?.style || 'scales';
          if (style === 'dots') {
            return `<div class="not-prose my-9 flex items-center justify-center gap-3 text-gold-400/70" aria-hidden="true"><span>•</span><span>•</span><span>•</span></div>`;
          }
          if (style === 'line') {
            return `<hr class="not-prose my-9 border-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />`;
          }
          return `<div class="not-prose my-9 flex items-center gap-4" aria-hidden="true">
            <span class="h-px flex-1 bg-gradient-to-r from-transparent via-gold-400/35 to-transparent"></span>
            <span class="text-gold-400/85 text-sm">⚖️</span>
            <span class="h-px flex-1 bg-gradient-to-r from-transparent via-gold-400/35 to-transparent"></span>
          </div>`;
        },
      },
      marks: {
        underline: ({ children }) =>
          `<span class="underline decoration-gold-400/60 underline-offset-4">${children}</span>`,
        'strike-through': ({ children }) =>
          `<s class="text-slate-400">${children}</s>`,
        highlight: ({ children }) =>
          `<mark class="prose-highlight">${children}</mark>`,
        code: ({ children }) => `<code class="prose-code">${children}</code>`,
        link: ({ children, value }) => {
          const href = value?.href || '';
          if (!uriLooksSafe(href)) return children;
          const isExternal =
            value?.blank === true ||
            (value?.blank !== false && /^https?:\/\//i.test(href));
          const attrs = isExternal
            ? ' target="_blank" rel="noopener noreferrer"'
            : '';
          return `<a href="${escapeHtml(href)}"${attrs}>${children}</a>`;
        },
      },
    },
  };

  if (layoutMode === 'cards') {
    const groups: Array<{ isExplicitCard: boolean; blocks: any[] }> = [];
    let currentBuf: any[] = [];

    const flushBuf = () => {
      if (currentBuf.length > 0) {
        groups.push({ isExplicitCard: false, blocks: currentBuf });
        currentBuf = [];
      }
    };

    for (const blk of blocks) {
      if (blk?._type === 'sectionCard') {
        flushBuf();
        groups.push({ isExplicitCard: true, blocks: [blk] });
      } else if (blk?._type === 'block' && blk?.style === 'h2') {
        flushBuf();
        currentBuf.push(blk);
      } else if (blk?._type === 'divider') {
        flushBuf();
      } else {
        currentBuf.push(blk);
      }
    }
    flushBuf();

    const toc: TocItem[] = [];
    let counter = 0;

    const sectionCards = groups
      .map((g) => {
        const chunkRaw = toHTML(g.blocks, ptOptions);
        const withIds = chunkRaw.replace(
          /<h([23])([^>]*)>([\s\S]*?)<\/h\1>/gi,
          (_full, levelStr, attrs, inner) => {
            counter += 1;
            const level = Number(levelStr) as 2 | 3;
            const text = stripHtmlTags(inner);
            const id = `sec-${counter}`;
            if (text) toc.push({ id, text, level });
            const cleanAttrs = attrs.replace(/\sid="[^"]*"/i, '');
            const existingClsMatch = cleanAttrs.match(/\sclass="([^"]*)"/i);
            if (existingClsMatch) {
              const merged = cleanAttrs.replace(
                /\sclass="([^"]*)"/i,
                ` class="${existingClsMatch[1]} scroll-mt-28"`
              );
              return `<h${level}${merged} id="${id}">${inner}</h${level}>`;
            }
            return `<h${level}${cleanAttrs} id="${id}" class="scroll-mt-28">${inner}</h${level}>`;
          }
        );
        return g.isExplicitCard
          ? withIds
          : `<section class="article-section-card">${withIds}</section>`;
      })
      .filter(Boolean);

    return {
      html: sectionCards.join('\n'),
      toc,
      sectionCards,
    };
  }

  const rawHtml = toHTML(blocks, ptOptions);
  return injectHeadingIdsAndExtractToc(rawHtml);
}

function slugFromGlobPath(filePath: string): string {
  const base = filePath.split('/').pop() || '';
  return base.replace(/\.mdoc$/, '');
}

// ============================================================================
// SITE SETTINGS
// ============================================================================
export async function getSiteSettings(): Promise<SiteSettings> {
  const client = getSanityClient();
  if (client) {
    try {
      const doc = await client.fetch<Partial<SiteSettings> | null>(
        `*[_type == "siteSettings"][0]{
          lawyerNameUk,
          lawyerNamePl,
          certificateNumber,
          experienceYears,
          phonePoland,
          email,
          addressPoland,
          telegramUrl,
          whatsappUrl,
          viberUrl,
          workingHoursUk,
          workingHoursPl
        }`
      );
      if (doc && doc.lawyerNameUk) {
        return {
          ...siteSettingsFallback,
          ...doc,
        };
      }
    } catch (err) {
      console.warn('[Sanity] Fallback to local siteSettings:', err);
    }
  }
  return siteSettingsFallback;
}

// ============================================================================
// FAQ
// ============================================================================
export async function getFaq(locale: Locale): Promise<FaqItem[]> {
  const client = getSanityClient();
  if (client) {
    try {
      const items = await client.fetch<FaqItem[]>(
        `*[_type == "faq" && (language == $locale || ($locale == "uk" && !defined(language)))] | order(order asc, _createdAt asc) {
          question,
          answer
        }`,
        { locale }
      );
      if (Array.isArray(items) && items.length > 0) {
        return items;
      }
    } catch (err) {
      console.warn('[Sanity] Fallback to local FAQ:', err);
    }
  }
  return locale === 'pl' ? faqPlFallback.items : faqUkFallback.items;
}

// ============================================================================
// SERVICES
// ============================================================================
function getLocalServicesWithHtml(locale: Locale): ServiceWithHtml[] {
  const files = locale === 'pl' ? rawServicesPl : rawServicesUk;
  return Object.entries(files)
    .map(([filePath, raw]) => {
      const slug = slugFromGlobPath(filePath);
      const { data, body } = parseMdocFile(raw);
      const { html } = renderMarkdocWithToc(body);
      return {
        slug,
        title: data.title || slug,
        shortDescription: data.shortDescription || '',
        category: data.category || 'poland',
        icon: data.icon || 'scale',
        order: typeof data.order === 'number' ? data.order : 99,
        featured: data.featured !== false,
        highlights: Array.isArray(data.highlights) ? data.highlights : [],
        translationSlug: data.translationSlug || undefined,
        seoTitle: data.seoTitle || undefined,
        seoDescription: data.seoDescription || undefined,
        html,
      };
    })
    .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
}

export async function getServices(locale: Locale): Promise<ServiceEntry[]> {
  const client = getSanityClient();
  if (client) {
    try {
      const docs = await client.fetch<any[]>(
        `*[_type == "service" && (language == $locale || ($locale == "uk" && !defined(language)))] | order(order asc, _createdAt asc) {
          "slug": slug.current,
          title,
          shortDescription,
          category,
          icon,
          order,
          featured,
          highlights,
          translationSlug,
          seoTitle,
          seoDescription
        }`,
        { locale }
      );
      if (Array.isArray(docs) && docs.length > 0) {
        return docs.map((d) => ({
          slug: d.slug,
          title: d.title,
          shortDescription: d.shortDescription || '',
          category: d.category || 'poland',
          icon: d.icon || 'scale',
          order: typeof d.order === 'number' ? d.order : 99,
          featured: d.featured !== false,
          highlights: Array.isArray(d.highlights) ? d.highlights : [],
          translationSlug: d.translationSlug || undefined,
          seoTitle: d.seoTitle || undefined,
          seoDescription: d.seoDescription || undefined,
        }));
      }
    } catch (err) {
      console.warn('[Sanity] Fallback to local services:', err);
    }
  }

  return getLocalServicesWithHtml(locale).map(({ html: _html, ...rest }) => rest);
}

export async function getServicesWithHtml(
  locale: Locale
): Promise<ServiceWithHtml[]> {
  const client = getSanityClient();
  if (client) {
    try {
      const docs = await client.fetch<any[]>(
        `*[_type == "service" && (language == $locale || ($locale == "uk" && !defined(language)))] | order(order asc, _createdAt asc) {
          "slug": slug.current,
          title,
          shortDescription,
          category,
          icon,
          order,
          featured,
          highlights,
          translationSlug,
          seoTitle,
          seoDescription,
          body
        }`,
        { locale }
      );
      if (Array.isArray(docs) && docs.length > 0) {
        return docs.map((d) => {
          const { html } = renderPortableTextWithToc(d.body || [], locale);
          return {
            slug: d.slug,
            title: d.title,
            shortDescription: d.shortDescription || '',
            category: d.category || 'poland',
            icon: d.icon || 'scale',
            order: typeof d.order === 'number' ? d.order : 99,
            featured: d.featured !== false,
            highlights: Array.isArray(d.highlights) ? d.highlights : [],
            translationSlug: d.translationSlug || undefined,
            seoTitle: d.seoTitle || undefined,
            seoDescription: d.seoDescription || undefined,
            html,
          };
        });
      }
    } catch (err) {
      console.warn('[Sanity] Fallback to local services with HTML:', err);
    }
  }

  return getLocalServicesWithHtml(locale);
}

export async function getServiceBySlug(
  locale: Locale,
  slug: string
): Promise<ServiceWithHtml | null> {
  const all = await getServicesWithHtml(locale);
  return all.find((s) => s.slug === slug) ?? null;
}

// ============================================================================
// BLOG POSTS
// ============================================================================
function getLocalPostsWithHtml(locale: Locale): PostWithHtml[] {
  const files = locale === 'pl' ? rawPostsPl : rawPostsUk;
  return Object.entries(files)
    .map(([filePath, raw]) => {
      const slug = slugFromGlobPath(filePath);
      const { data, body } = parseMdocFile(raw);
      const { html, toc } = renderMarkdocWithToc(body);
      return {
        slug,
        title: data.title || slug,
        excerpt: data.excerpt || '',
        publishedDate: data.publishedDate || '2026-01-01',
        category: data.category || 'legalization',
        readingTime: typeof data.readingTime === 'number' ? data.readingTime : 5,
        featured: Boolean(data.featured),
        coverImageUrl: null,
        coverImageAlt: data.title || slug,
        coverAspectRatio: null,
        translationSlug: data.translationSlug || undefined,
        seoTitle: data.seoTitle || undefined,
        seoDescription: data.seoDescription || undefined,
        html,
        toc,
      };
    })
    .sort((a, b) => (b.publishedDate ?? '').localeCompare(a.publishedDate ?? ''));
}

function computeSanityObjectPosition(imageObj: any, positionPreset?: string): string {
  const presetMap: Record<string, string> = {
    center: '50% 50%',
    top: '50% 0%',
    bottom: '50% 100%',
    left: '0% 50%',
    right: '100% 50%',
  };
  if (positionPreset && positionPreset !== 'hotspot' && presetMap[positionPreset]) {
    return presetMap[positionPreset];
  }
  const hs = imageObj?.hotspot;
  if (hs && typeof hs.x === 'number' && typeof hs.y === 'number') {
    const crop = imageObj?.crop || {};
    const cropLeft = typeof crop.left === 'number' ? crop.left : 0;
    const cropRight = typeof crop.right === 'number' ? crop.right : 0;
    const cropTop = typeof crop.top === 'number' ? crop.top : 0;
    const cropBottom = typeof crop.bottom === 'number' ? crop.bottom : 0;
    const cropW = Math.max(0.05, 1 - cropLeft - cropRight);
    const cropH = Math.max(0.05, 1 - cropTop - cropBottom);
    const relX = Math.min(1, Math.max(0, (hs.x - cropLeft) / cropW));
    const relY = Math.min(1, Math.max(0, (hs.y - cropTop) / cropH));
    return `${(relX * 100).toFixed(1)}% ${(relY * 100).toFixed(1)}%`;
  }
  return '50% 50%';
}

function computeEffectiveAspectRatio(rawRatio: unknown, crop: any): number | null {
  if (typeof rawRatio !== 'number' || !Number.isFinite(rawRatio) || rawRatio <= 0) {
    return null;
  }
  if (!crop) return rawRatio;
  const cropLeft = typeof crop.left === 'number' ? crop.left : 0;
  const cropRight = typeof crop.right === 'number' ? crop.right : 0;
  const cropTop = typeof crop.top === 'number' ? crop.top : 0;
  const cropBottom = typeof crop.bottom === 'number' ? crop.bottom : 0;
  const cropW = Math.max(0.05, 1 - cropLeft - cropRight);
  const cropH = Math.max(0.05, 1 - cropTop - cropBottom);
  return rawRatio * (cropW / cropH);
}

function mapSanityPostMeta(d: any): PostEntry {
  const builder = d.coverImage ? urlForImage(d.coverImage) : null;
  const coverImageUrl = builder
    ? builder.width(1600).fit('max').auto('format').url()
    : null;
  const coverAmbientUrl = builder
    ? builder.width(96).blur(55).quality(45).auto('format').url()
    : null;
  const coverAspectRatio = computeEffectiveAspectRatio(
    d.coverAspectRatio,
    d.coverImage?.crop
  );
  const rawFit = d.coverFit || d.coverImage?.fit;
  const coverFit: CoverFitMode =
    rawFit === 'cover' || rawFit === 'contain' ? rawFit : 'auto';
  const coverObjectPosition = computeSanityObjectPosition(
    d.coverImage,
    d.coverPosition || d.coverImage?.position
  );
  const rawPostSize = d.coverPostSize || d.coverImage?.postSize;
  const coverPostSize: CoverPostSize =
    rawPostSize === 'wide' ||
    rawPostSize === 'medium' ||
    rawPostSize === 'small' ||
    rawPostSize === 'hide'
      ? rawPostSize
      : 'full';
  const rawPostAlign = d.coverPostAlign || d.coverImage?.postAlign;
  const coverPostAlign: CoverPostAlign =
    rawPostAlign === 'left' || rawPostAlign === 'right'
      ? rawPostAlign
      : 'center';

  return {
    slug: d.slug,
    title: d.title,
    excerpt: d.excerpt || '',
    publishedDate: d.publishedDate || '2026-01-01',
    category: d.category || 'legalization',
    readingTime: typeof d.readingTime === 'number' ? d.readingTime : 5,
    featured: Boolean(d.featured),
    layoutMode: d.layoutMode === 'cards' ? 'cards' : 'single',
    coverImageUrl,
    coverAmbientUrl,
    coverImageAlt: d.coverImage?.alt || d.title,
    coverAspectRatio,
    coverFit,
    coverObjectPosition,
    coverPostSize,
    coverPostAlign,
    translationSlug: d.translationSlug || undefined,
    seoTitle: d.seoTitle || undefined,
    seoDescription: d.seoDescription || undefined,
  };
}

export async function getPosts(locale: Locale): Promise<PostEntry[]> {
  const client = getSanityClient();
  if (client) {
    try {
      const docs = await client.fetch<any[]>(
        `*[_type == "post" && (language == $locale || ($locale == "uk" && !defined(language))) && defined(slug.current)] | order(featured desc, publishedDate desc, _createdAt desc) {
          "slug": slug.current,
          title,
          excerpt,
          publishedDate,
          category,
          readingTime,
          featured,
          layoutMode,
          coverImage,
          coverFit,
          coverPosition,
          coverPostSize,
          coverPostAlign,
          "coverAspectRatio": coverImage.asset->metadata.dimensions.aspectRatio,
          translationSlug,
          seoTitle,
          seoDescription
        }`,
        { locale }
      );

      let results: PostEntry[] = Array.isArray(docs) ? docs.map(mapSanityPostMeta) : [];

      // Auto-translate untranslated Ukrainian posts when viewing Polish (/pl/blog)
      if (locale === 'pl') {
        const ukDocs = await client.fetch<any[]>(
          `*[_type == "post" && (language == "uk" || !defined(language)) && defined(slug.current)] | order(featured desc, publishedDate desc, _createdAt desc) {
            "slug": slug.current,
            title,
            excerpt,
            publishedDate,
            category,
            readingTime,
            featured,
            layoutMode,
            coverImage,
            coverFit,
            coverPosition,
            coverPostSize,
            coverPostAlign,
            "coverAspectRatio": coverImage.asset->metadata.dimensions.aspectRatio,
            translationSlug,
            seoTitle,
            seoDescription
          }`
        );

        const existingPlSlugs = new Set(results.map((r) => r.slug));
        const untranslatedUk = (ukDocs || []).filter(
          (u) => !u.translationSlug || !existingPlSlugs.has(u.translationSlug)
        );

        if (untranslatedUk.length > 0) {
          const translatedPosts = await Promise.all(
            untranslatedUk.map(async (u) => {
              const meta = mapSanityPostMeta(u);
              const [trTitle, trExcerpt] = await Promise.all([
                translateUkToPl(meta.title),
                translateUkToPl(meta.excerpt),
              ]);
              return {
                ...meta,
                title: trTitle,
                excerpt: trExcerpt,
                translationSlug: u.slug,
              };
            })
          );
          results = [...results, ...translatedPosts].sort((a, b) =>
            (b.publishedDate ?? '').localeCompare(a.publishedDate ?? '')
          );
        }
      }

      if (results.length > 0) {
        return results;
      }
    } catch (err) {
      console.warn('[Sanity] Fallback to local posts:', err);
    }
  }

  return getLocalPostsWithHtml(locale).map(
    ({ html: _html, toc: _toc, ...rest }) => rest
  );
}

export async function getPostsWithHtml(locale: Locale): Promise<PostWithHtml[]> {
  const client = getSanityClient();
  if (client) {
    try {
      const docs = await client.fetch<any[]>(
        `*[_type == "post" && (language == $locale || ($locale == "uk" && !defined(language))) && defined(slug.current)] | order(featured desc, publishedDate desc, _createdAt desc) {
          "slug": slug.current,
          title,
          excerpt,
          publishedDate,
          category,
          readingTime,
          featured,
          layoutMode,
          coverImage,
          coverFit,
          coverPosition,
          coverPostSize,
          coverPostAlign,
          "coverAspectRatio": coverImage.asset->metadata.dimensions.aspectRatio,
          translationSlug,
          seoTitle,
          seoDescription,
          body
        }`,
        { locale }
      );
      if (Array.isArray(docs) && docs.length > 0) {
        return docs.map((d) => {
          const meta = mapSanityPostMeta(d);
          const { html, toc, sectionCards } = renderPortableTextWithToc(
            d.body || [],
            locale,
            meta.layoutMode || 'single'
          );
          return {
            ...meta,
            readingTime:
              typeof d.readingTime === 'number' && d.readingTime > 0
                ? d.readingTime
                : estimateReadingTime(html),
            html,
            toc,
            sectionCards,
          };
        });
      }
    } catch (err) {
      console.warn('[Sanity] Fallback to local posts with HTML:', err);
    }
  }

  return getLocalPostsWithHtml(locale);
}

export async function getPostBySlug(
  locale: Locale,
  slug: string
): Promise<PostWithHtml | null> {
  const client = getSanityClient();
  if (client) {
    try {
      const d = await client.fetch<any | null>(
        `*[_type == "post" && (language == $locale || ($locale == "uk" && !defined(language))) && slug.current == $slug][0] {
          "slug": slug.current,
          title,
          excerpt,
          publishedDate,
          category,
          readingTime,
          featured,
          layoutMode,
          coverImage,
          coverFit,
          coverPosition,
          coverPostSize,
          coverPostAlign,
          "coverAspectRatio": coverImage.asset->metadata.dimensions.aspectRatio,
          translationSlug,
          seoTitle,
          seoDescription,
          body
        }`,
        { locale, slug }
      );
      if (d) {
        const meta = mapSanityPostMeta(d);
        const { html, toc, sectionCards } = renderPortableTextWithToc(
          d.body || [],
          locale,
          meta.layoutMode || 'single'
        );
        return {
          ...meta,
          readingTime:
            typeof d.readingTime === 'number' && d.readingTime > 0
              ? d.readingTime
              : estimateReadingTime(html),
          html,
          toc,
          sectionCards,
        };
      }

      // Auto-translate Ukrainian post on-the-fly if Polish version doesn't exist yet
      if (locale === 'pl') {
        const ukDoc = await client.fetch<any | null>(
          `*[_type == "post" && (language == "uk" || !defined(language)) && slug.current == $slug][0] {
            "slug": slug.current,
            title,
            excerpt,
            publishedDate,
            category,
            readingTime,
            featured,
            layoutMode,
            coverImage,
            coverFit,
            coverPosition,
            coverPostSize,
            coverPostAlign,
            "coverAspectRatio": coverImage.asset->metadata.dimensions.aspectRatio,
            translationSlug,
            seoTitle,
            seoDescription,
            body
          }`,
          { slug }
        );

        if (ukDoc) {
          const meta = mapSanityPostMeta(ukDoc);
          const { html, toc, sectionCards } = renderPortableTextWithToc(
            ukDoc.body || [],
            'pl',
            meta.layoutMode || 'single'
          );
          const [trTitle, trExcerpt, trHtml, trToc] = await Promise.all([
            translateUkToPl(meta.title),
            translateUkToPl(meta.excerpt),
            translateHtmlUkToPl(html),
            Promise.all(
              toc.map(async (item) => ({
                ...item,
                text: await translateUkToPl(item.text),
              }))
            ),
          ]);

          return {
            ...meta,
            title: trTitle,
            excerpt: trExcerpt,
            seoTitle: trTitle,
            seoDescription: trExcerpt,
            translationSlug: ukDoc.slug,
            readingTime:
              typeof ukDoc.readingTime === 'number' && ukDoc.readingTime > 0
                ? ukDoc.readingTime
                : estimateReadingTime(trHtml),
            html: trHtml,
            toc: trToc,
            sectionCards,
          };
        }
      }
    } catch (err) {
      console.warn('[Sanity] Fallback to local post by slug:', err);
    }
  }

  const localAll = getLocalPostsWithHtml(locale);
  return localAll.find((p) => p.slug === slug) ?? null;
}
