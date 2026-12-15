import { createClient, type SanityClient } from '@sanity/client';
import { createImageUrlBuilder } from '@sanity/image-url';

const rawProjectId = (import.meta.env.PUBLIC_SANITY_PROJECT_ID || '').trim();
const dataset = (import.meta.env.PUBLIC_SANITY_DATASET || 'production').trim();

export function getSanityConfig() {
  const isValid =
    Boolean(rawProjectId) &&
    rawProjectId !== 'unconfigured-project' &&
    rawProjectId !== 'your_project_id' &&
    /^[a-z0-9-]+$/.test(rawProjectId);

  return {
    projectId: rawProjectId,
    dataset: dataset || 'production',
    apiVersion: '2025-02-01',
    isConfigured: isValid,
  };
}

export function isSanityConfigured(): boolean {
  return getSanityConfig().isConfigured;
}

let cachedClient: SanityClient | null = null;

export function getSanityClient(): SanityClient | null {
  const cfg = getSanityConfig();
  if (!cfg.isConfigured) return null;

  if (!cachedClient) {
    cachedClient = createClient({
      projectId: cfg.projectId,
      dataset: cfg.dataset,
      apiVersion: cfg.apiVersion,
      // Direct live API in dev for 0ms lag after Publish; global CDN in production
      useCdn: Boolean(import.meta.env.PROD),
      perspective: 'published',
    });
  }
  return cachedClient;
}

export function urlForImage(source: any) {
  const cfg = getSanityConfig();
  if (!cfg.isConfigured || !source?.asset) return null;
  return createImageUrlBuilder({
    projectId: cfg.projectId,
    dataset: cfg.dataset,
  }).image(source);
}
