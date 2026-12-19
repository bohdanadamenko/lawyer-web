const translationCache = new Map<string, string>();

/**
 * Lightweight UK -> PL translator using public Google Translate endpoint
 * with in-memory caching and safe fallback to original text.
 */
export async function translateUkToPl(text: string): Promise<string> {
  const trimmed = text.trim();
  if (!trimmed) return text;

  const cached = translationCache.get(trimmed);
  if (cached) return cached;

  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=uk&tl=pl&dt=t&q=${encodeURIComponent(
      trimmed
    )}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);

    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);

    if (!res.ok) return text;
    const data = (await res.json()) as any;
    if (!Array.isArray(data) || !Array.isArray(data[0])) return text;

    const translated = data[0]
      .map((chunk: any) => (Array.isArray(chunk) ? chunk[0] : ''))
      .join('')
      .trim();

    if (translated) {
      if (translationCache.size > 500) {
        const firstKey = translationCache.keys().next().value;
        if (firstKey) translationCache.delete(firstKey);
      }
      translationCache.set(trimmed, translated);
      return translated;
    }
  } catch {
    // Graceful fallback to original Ukrainian text on network/timeout error
  }

  return text;
}

/**
 * Translates visible text segments inside rendered HTML while preserving all tags & attributes.
 */
export async function translateHtmlUkToPl(html: string): Promise<string> {
  if (!html) return html;

  const segments: string[] = [];
  const placeholderPrefix = '___TR_SEG_';

  const tokenized = html.replace(/>([^<]+)</g, (full, inner) => {
    const clean = inner.trim();
    if (!clean) return full;
    const idx = segments.length;
    segments.push(clean);
    return `>${placeholderPrefix}${idx}___<`;
  });

  if (segments.length === 0) return html;

  // Batch segments in groups of 15 to minimize HTTP round-trips
  const translatedSegments: string[] = [...segments];
  const BATCH_SIZE = 15;

  for (let i = 0; i < segments.length; i += BATCH_SIZE) {
    const batch = segments.slice(i, i + BATCH_SIZE);
    const joined = batch.join('\n|||\n');
    const translatedBatch = await translateUkToPl(joined);
    const parts = translatedBatch.split(/\n?\|\|\|\n?/);

    if (parts.length === batch.length) {
      for (let j = 0; j < batch.length; j++) {
        translatedSegments[i + j] = parts[j].trim() || batch[j];
      }
    } else {
      // Fallback: translate individually if delimiter count drifted
      const individual = await Promise.all(batch.map((s) => translateUkToPl(s)));
      for (let j = 0; j < batch.length; j++) {
        translatedSegments[i + j] = individual[j];
      }
    }
  }

  return tokenized.replace(
    new RegExp(`${placeholderPrefix}(\\d+)___`, 'g'),
    (_m, idxStr) => translatedSegments[Number(idxStr)] ?? ''
  );
}
