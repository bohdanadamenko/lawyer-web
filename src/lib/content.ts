import { createReader } from '@keystatic/core/reader';
import Markdoc from '@markdoc/markdoc';
import keystaticConfig from '../../keystatic.config';
import type { Locale } from '../i18n/ui';

export const reader = createReader(process.cwd(), keystaticConfig);

export async function getSiteSettings() {
  const settings = await reader.singletons.siteSettings.read();
  if (!settings) {
    throw new Error('Site settings singleton not found in src/data/settings/site.json');
  }
  return settings;
}

export async function getFaq(locale: Locale) {
  const faq =
    locale === 'pl'
      ? await reader.singletons.faqPl.read()
      : await reader.singletons.faqUk.read();
  return faq?.items ?? [];
}

export async function getServices(locale: Locale) {
  const collection =
    locale === 'pl' ? reader.collections.servicesPl : reader.collections.servicesUk;
  const entries = await collection.all();

  return entries
    .map(({ slug, entry }) => ({
      slug,
      ...entry,
    }))
    .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
}

export async function getServiceBySlug(locale: Locale, slug: string) {
  const collection =
    locale === 'pl' ? reader.collections.servicesPl : reader.collections.servicesUk;
  const entry = await collection.read(slug);
  if (!entry) return null;

  const { node } = await entry.content();
  const transformed = Markdoc.transform(node);
  const html = Markdoc.renderers.html(transformed);

  return {
    slug,
    ...entry,
    html,
  };
}

export async function getPosts(locale: Locale) {
  const collection =
    locale === 'pl' ? reader.collections.postsPl : reader.collections.postsUk;
  const entries = await collection.all();

  return entries
    .map(({ slug, entry }) => ({
      slug,
      ...entry,
    }))
    .sort((a, b) => (b.publishedDate ?? '').localeCompare(a.publishedDate ?? ''));
}

export async function getPostBySlug(locale: Locale, slug: string) {
  const collection =
    locale === 'pl' ? reader.collections.postsPl : reader.collections.postsUk;
  const entry = await collection.read(slug);
  if (!entry) return null;

  const { node } = await entry.content();
  const transformed = Markdoc.transform(node);
  const html = Markdoc.renderers.html(transformed);

  return {
    slug,
    ...entry,
    html,
  };
}
