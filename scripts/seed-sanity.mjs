import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { createClient } from '@sanity/client';

const projectId = (process.env.PUBLIC_SANITY_PROJECT_ID || '').trim();
const dataset = (process.env.PUBLIC_SANITY_DATASET || 'production').trim();
const token = (
  process.env.SANITY_API_WRITE_TOKEN ||
  process.env.SANITY_AUTH_TOKEN ||
  ''
).trim();

if (!projectId || projectId === 'unconfigured-project') {
  console.error(
    '❌ Помилка: Вкажіть PUBLIC_SANITY_PROJECT_ID у файлі .env перед запуском npm run sanity:seed'
  );
  process.exit(1);
}

if (!token) {
  console.error(
    '❌ Помилка: Вкажіть SANITY_API_WRITE_TOKEN (токен із правами Editor з https://www.sanity.io/manage) у файлі .env'
  );
  process.exit(1);
}

const client = createClient({
  projectId,
  dataset,
  apiVersion: '2025-02-01',
  token,
  useCdn: false,
});

const key = () => crypto.randomBytes(6).toString('hex');

function unquoteScalar(raw) {
  const t = raw.trim();
  if (
    (t.startsWith('"') && t.endsWith('"')) ||
    (t.startsWith("'") && t.endsWith("'"))
  ) {
    return t.slice(1, -1).replace(/\\"/g, '"').replace(/\\'/g, "'");
  }
  return t;
}

function parseMdoc(rawContent) {
  const match = rawContent.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return { data: {}, body: rawContent };

  const [, fm, body] = match;
  const data = {};
  let currentListKey = null;

  for (const line of fm.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const listMatch = line.match(/^\s+-\s+(.*)$/);
    if (listMatch && currentListKey) {
      data[currentListKey].push(unquoteScalar(listMatch[1]));
      continue;
    }
    const kvMatch = line.match(/^([A-Za-z0-9_]+):\s*(.*)$/);
    if (kvMatch) {
      const [, k, rawVal] = kvMatch;
      if (!rawVal.trim()) {
        currentListKey = k;
        data[k] = [];
      } else {
        currentListKey = null;
        const val = unquoteScalar(rawVal);
        if (val === 'true') data[k] = true;
        else if (val === 'false') data[k] = false;
        else if (/^\d+$/.test(val) && (k === 'order' || k === 'readingTime'))
          data[k] = Number(val);
        else data[k] = val;
      }
    }
  }
  return { data, body };
}

function parseInlineSpans(text) {
  const spans = [];
  const regex = /(\*\*([^*]+)\*\*|\*([^*]+)\*)/g;
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      spans.push({
        _type: 'span',
        _key: key(),
        text: text.slice(lastIndex, match.index),
        marks: [],
      });
    }
    if (match[2] !== undefined) {
      spans.push({
        _type: 'span',
        _key: key(),
        text: match[2],
        marks: ['strong'],
      });
    } else if (match[3] !== undefined) {
      spans.push({
        _type: 'span',
        _key: key(),
        text: match[3],
        marks: ['em'],
      });
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    spans.push({
      _type: 'span',
      _key: key(),
      text: text.slice(lastIndex),
      marks: [],
    });
  }

  return spans.length > 0
    ? spans
    : [{ _type: 'span', _key: key(), text, marks: [] }];
}

function markdownToPortableText(markdown) {
  const blocks = [];
  const lines = markdown.split(/\r?\n/);
  let paragraphBuf = [];

  const flushParagraph = () => {
    if (paragraphBuf.length > 0) {
      const joined = paragraphBuf.join(' ').trim();
      if (joined) {
        blocks.push({
          _type: 'block',
          _key: key(),
          style: 'normal',
          markDefs: [],
          children: parseInlineSpans(joined),
        });
      }
      paragraphBuf = [];
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushParagraph();
      continue;
    }

    if (line.startsWith('### ')) {
      flushParagraph();
      blocks.push({
        _type: 'block',
        _key: key(),
        style: 'h3',
        markDefs: [],
        children: parseInlineSpans(line.slice(4).trim()),
      });
      continue;
    }

    if (line.startsWith('## ')) {
      flushParagraph();
      blocks.push({
        _type: 'block',
        _key: key(),
        style: 'h2',
        markDefs: [],
        children: parseInlineSpans(line.slice(3).trim()),
      });
      continue;
    }

    if (line.startsWith('> ')) {
      flushParagraph();
      blocks.push({
        _type: 'block',
        _key: key(),
        style: 'blockquote',
        markDefs: [],
        children: parseInlineSpans(line.slice(2).trim()),
      });
      continue;
    }

    const bulletMatch = line.match(/^[*+-]\s+(.*)$/);
    if (bulletMatch) {
      flushParagraph();
      blocks.push({
        _type: 'block',
        _key: key(),
        style: 'normal',
        listItem: 'bullet',
        level: 1,
        markDefs: [],
        children: parseInlineSpans(bulletMatch[1].trim()),
      });
      continue;
    }

    const numMatch = line.match(/^\d+\.\s+(.*)$/);
    if (numMatch) {
      flushParagraph();
      blocks.push({
        _type: 'block',
        _key: key(),
        style: 'normal',
        listItem: 'number',
        level: 1,
        markDefs: [],
        children: parseInlineSpans(numMatch[1].trim()),
      });
      continue;
    }

    paragraphBuf.push(line);
  }

  flushParagraph();
  return blocks;
}

async function seed() {
  const root = process.cwd();
  console.log(`🚀 Імпорт матеріалів у Sanity (${projectId} / ${dataset})...`);

  // 1. Site Settings
  const siteRaw = await fs.readFile(
    path.join(root, 'src/data/settings/site.json'),
    'utf8'
  );
  const siteData = JSON.parse(siteRaw);
  await client.createOrReplace({
    _id: 'siteSettings',
    _type: 'siteSettings',
    ...siteData,
  });
  console.log('✓ Контакти та налаштування імпортовано');

  // 2. FAQs (UK + PL)
  for (const lang of ['uk', 'pl']) {
    const faqRaw = await fs.readFile(
      path.join(root, `src/data/faq/${lang}.json`),
      'utf8'
    );
    const { items } = JSON.parse(faqRaw);
    for (let i = 0; i < items.length; i++) {
      await client.createOrReplace({
        _id: `faq-${lang}-${i + 1}`,
        _type: 'faq',
        language: lang,
        order: i + 1,
        question: items[i].question,
        answer: items[i].answer,
      });
    }
    console.log(`✓ FAQ (${lang.toUpperCase()}): ${items.length} питань`);
  }

  // 3. Services (UK + PL)
  for (const lang of ['uk', 'pl']) {
    const dir = path.join(root, `src/data/services-${lang}`);
    const files = (await fs.readdir(dir)).filter((f) => f.endsWith('.mdoc'));
    for (const file of files) {
      const slug = file.replace(/\.mdoc$/, '');
      const raw = await fs.readFile(path.join(dir, file), 'utf8');
      const { data, body } = parseMdoc(raw);
      await client.createOrReplace({
        _id: `service-${lang}-${slug}`,
        _type: 'service',
        language: lang,
        title: data.title || slug,
        slug: { _type: 'slug', current: slug },
        shortDescription: data.shortDescription || '',
        category: data.category || 'poland',
        icon: data.icon || 'scale',
        order: typeof data.order === 'number' ? data.order : 10,
        featured: data.featured !== false,
        highlights: Array.isArray(data.highlights) ? data.highlights : [],
        translationSlug: data.translationSlug || '',
        seoTitle: data.seoTitle || '',
        seoDescription: data.seoDescription || '',
        body: markdownToPortableText(body),
      });
    }
    console.log(`✓ Послуги (${lang.toUpperCase()}): ${files.length} послуг`);
  }

  // 4. Blog Posts (UK + PL)
  for (const lang of ['uk', 'pl']) {
    const dir = path.join(root, `src/data/posts-${lang}`);
    const files = (await fs.readdir(dir)).filter((f) => f.endsWith('.mdoc'));
    for (const file of files) {
      const slug = file.replace(/\.mdoc$/, '');
      const raw = await fs.readFile(path.join(dir, file), 'utf8');
      const { data, body } = parseMdoc(raw);
      await client.createOrReplace({
        _id: `post-${lang}-${slug}`,
        _type: 'post',
        language: lang,
        title: data.title || slug,
        slug: { _type: 'slug', current: slug },
        excerpt: data.excerpt || '',
        publishedDate: data.publishedDate || '2026-08-01',
        category: data.category || 'legalization',
        readingTime:
          typeof data.readingTime === 'number' ? data.readingTime : 5,
        featured: false,
        translationSlug: data.translationSlug || '',
        seoTitle: data.seoTitle || '',
        seoDescription: data.seoDescription || '',
        body: markdownToPortableText(body),
      });
    }
    console.log(`✓ Блог (${lang.toUpperCase()}): ${files.length} статей`);
  }

  console.log('\n🎉 Готово! Усі матеріали успішно перенесено у Sanity Studio (/studio).');
}

seed().catch((err) => {
  console.error('❌ Помилка імпорту у Sanity:', err);
  process.exit(1);
});
