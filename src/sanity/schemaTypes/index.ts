import { defineType, defineField, defineArrayMember } from 'sanity';
import {
  InfoOutlineIcon,
  BulbOutlineIcon,
  BlockquoteIcon,
  ThListIcon,
  OlistIcon,
  LaunchIcon,
  ImagesIcon,
  PlayIcon,
  RemoveIcon,
  HelpCircleIcon,
  HighlightIcon,
  CodeIcon,
  ThLargeIcon,
  CreditCardIcon,
  ComponentIcon,
} from '@sanity/icons';

const isUniquePerLanguage = async (slug: string, context: any) => {
  const { document, getClient } = context;
  if (!document?.language) return true;
  const client = getClient({ apiVersion: '2025-02-01' });
  const id = document._id.replace(/^drafts\./, '');
  const params = {
    draft: `drafts.${id}`,
    published: id,
    slug,
    language: document.language,
    type: document._type,
  };
  const query = `!defined(*[_type == $type && !(_id in [$draft, $published]) && language == $language && slug.current == $slug][0]._id)`;
  return await client.fetch(query, params);
};

const createRichTextBlockMember = (includeH2 = true) =>
  defineArrayMember({
    type: 'block',
    styles: [
      { title: 'Звичайний текст', value: 'normal' },
      { title: 'Вступний лід-абзац (крупний)', value: 'lead' },
      ...(includeH2
        ? [{ title: 'Заголовок розділу (H2 — у зміст)', value: 'h2' }]
        : []),
      { title: 'Підзаголовок (H3 — у зміст)', value: 'h3' },
      { title: 'Малий підзаголовок (H4)', value: 'h4' },
      { title: 'Цитата', value: 'blockquote' },
    ],
    lists: [
      { title: 'Маркований список', value: 'bullet' },
      { title: 'Нумерований список', value: 'number' },
    ],
    marks: {
      decorators: [
        { title: 'Жирний (B)', value: 'strong' },
        { title: 'Курсив (I)', value: 'em' },
        { title: 'Підкреслений (U)', value: 'underline' },
        { title: 'Закреслений', value: 'strike-through' },
        {
          title: 'Золотий маркер (Виділення)',
          value: 'highlight',
          icon: HighlightIcon,
        },
        {
          title: 'Код / Номер / IBAN',
          value: 'code',
          icon: CodeIcon,
        },
      ],
      annotations: [
        {
          name: 'link',
          type: 'object',
          title: 'Посилання',
          fields: [
            defineField({
              name: 'href',
              type: 'url',
              title: 'URL адреса (https://, mailto:, tel: або /posluhy/...)',
              validation: (Rule) =>
                Rule.uri({
                  scheme: ['http', 'https', 'mailto', 'tel'],
                  allowRelative: true,
                }),
            }),
            defineField({
              name: 'blank',
              type: 'boolean',
              title: 'Відкривати у новій вкладці',
              initialValue: true,
            }),
          ],
        },
      ],
    },
  });

const calloutMember = defineArrayMember({
  name: 'callout',
  title: 'Важлива виноска / Порада',
  type: 'object',
  icon: BulbOutlineIcon,
  fields: [
    defineField({
      name: 'tone',
      title: 'Тип блоку',
      type: 'string',
      options: {
        list: [
          { title: '⚖️ Норма закону / Правовий акцент (Золотий)', value: 'law' },
          { title: '💡 Порада адвоката / Інформація (Синій)', value: 'info' },
          { title: '⚠️ Увага / Важливе застереження (Бурштиновий)', value: 'warning' },
          { title: '✅ Висновок / Перевага (Зелений)', value: 'success' },
        ],
        layout: 'radio',
      },
      initialValue: 'law',
    }),
    defineField({
      name: 'title',
      title: 'Заголовок виноски (опціонально)',
      type: 'string',
    }),
    defineField({
      name: 'text',
      title: 'Текст виноски',
      type: 'text',
      rows: 4,
      validation: (Rule) => Rule.required(),
    }),
  ],
  preview: {
    select: { title: 'title', text: 'text', tone: 'tone' },
    prepare({ title, text, tone }) {
      const icons: Record<string, string> = {
        law: '⚖️',
        info: '💡',
        warning: '⚠️',
        success: '✅',
      };
      return {
        title: `${icons[tone] || '📌'} ${title || 'Виноска у статті'}`,
        subtitle: text,
      };
    },
  },
});

const keyValueCardMember = defineArrayMember({
  name: 'keyValueCard',
  title: 'Картка даних / Реквізитів',
  type: 'object',
  icon: ThListIcon,
  fields: [
    defineField({
      name: 'title',
      title: 'Назва картки (напр. «Реєстраційні дані» або «Банківські реквізити»)',
      type: 'string',
    }),
    defineField({
      name: 'items',
      title: 'Рядки даних',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          fields: [
            defineField({
              name: 'label',
              title: 'Підпис (напр. KRS, NIP, IBAN, Строк дії)',
              type: 'string',
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: 'value',
              title: 'Основне значення / номер (напр. 0001281541 або PL60 1600...)',
              type: 'string',
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: 'note',
              title: 'Коротке пояснення під значенням (опціонально)',
              type: 'string',
            }),
            defineField({
              name: 'copyable',
              title: 'Додати кнопку «Копіювати» (копіює основне значення)',
              type: 'boolean',
              initialValue: false,
            }),
          ],
          preview: {
            select: { title: 'label', subtitle: 'value', copyable: 'copyable' },
            prepare({ title, subtitle, copyable }) {
              return {
                title: `${title}${copyable ? ' 📋' : ''}`,
                subtitle,
              };
            },
          },
        }),
      ],
      validation: (Rule) => Rule.min(1),
    }),
  ],
  preview: {
    select: { title: 'title', items: 'items' },
    prepare({ title, items }) {
      return {
        title: `📋 ${title || 'Картка даних / реквізитів'}`,
        subtitle: `${Array.isArray(items) ? items.length : 0} пунктів`,
      };
    },
  },
});

const htmlBlockMember = defineArrayMember({
  name: 'htmlBlock',
  title: 'HTML-код (вставка)',
  type: 'object',
  icon: CodeIcon,
  fields: [
    defineField({
      name: 'label',
      title: 'Внутрішня назва блоку (не показується на сайті)',
      type: 'string',
    }),
    defineField({
      name: 'code',
      title: 'HTML-код (iframe, віджет, форма, таблиця, власна верстка)',
      description:
        'Теги <script> та inline-обробники (onclick тощо) автоматично видаляються з міркувань безпеки. Дозволені iframe, style, div, table, img, a та інші.',
      type: 'text',
      rows: 12,
      validation: (Rule) => Rule.required(),
    }),
  ],
  preview: {
    select: { label: 'label', code: 'code' },
    prepare({ label, code }) {
      return {
        title: `🧩 ${label || 'HTML-код'}`,
        subtitle: String(code || '').slice(0, 80),
      };
    },
  },
});

const ctaBlockMember = defineArrayMember({
  name: 'ctaBlock',
  title: 'Кнопка дії / Банер у статті',
  type: 'object',
  icon: LaunchIcon,
  fields: [
    defineField({
      name: 'title',
      title: 'Заголовок заклику',
      type: 'string',
      initialValue: 'Потрібна індивідуальна правова оцінка ситуації?',
    }),
    defineField({
      name: 'text',
      title: 'Короткий підзаголовок (опціонально)',
      type: 'text',
      rows: 2,
    }),
    defineField({
      name: 'buttonLabel',
      title: 'Текст на кнопці',
      type: 'string',
      initialValue: 'Записатися на консультацію',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'href',
      title: 'Посилання (напр. #contact, /posluhy або зовнішній сайт https://...)',
      type: 'string',
      initialValue: '#contact',
      validation: (Rule) => Rule.required(),
    }),
  ],
  preview: {
    select: { title: 'title', btn: 'buttonLabel', href: 'href' },
    prepare({ title, btn, href }) {
      return {
        title: `🎯 ${title || btn}`,
        subtitle: `Кнопка: «${btn}» → ${href}`,
      };
    },
  },
});

const singleImageMember = defineArrayMember({
  type: 'image',
  title: 'Зображення у статті',
  options: { hotspot: true },
  fields: [
    defineField({
      name: 'alt',
      title: 'Опис зображення (Alt для SEO)',
      type: 'string',
    }),
    defineField({
      name: 'caption',
      title: 'Підпис під фото (опціонально)',
      type: 'string',
    }),
    defineField({
      name: 'size',
      title: 'Розмір зображення',
      type: 'string',
      options: {
        list: [
          { title: 'На всю ширину', value: 'full' },
          { title: 'Широке (≈ 820 px)', value: 'wide' },
          { title: 'Середнє (≈ 560 px)', value: 'medium' },
          { title: 'Мале (≈ 360 px)', value: 'small' },
          { title: 'Мініатюра (≈ 220 px — емблеми, лого)', value: 'tiny' },
        ],
        layout: 'radio',
      },
      initialValue: 'full',
    }),
    defineField({
      name: 'align',
      title: 'Вирівнювання',
      type: 'string',
      options: {
        list: [
          { title: '⬅️ По лівому краю', value: 'left' },
          { title: '⏺️ По центру', value: 'center' },
          { title: '➡️ По правому краю', value: 'right' },
        ],
        layout: 'radio',
        direction: 'horizontal',
      },
      initialValue: 'center',
    }),
    defineField({
      name: 'wrap',
      title: 'Обтікання текстом (на ПК текст обтікає зображення збоку; працює для розмірів менших за «Широке»)',
      type: 'boolean',
      initialValue: false,
    }),
    defineField({
      name: 'frame',
      title: 'Оформлення',
      type: 'string',
      options: {
        list: [
          { title: 'Скляна рамка', value: 'glass' },
          { title: 'Без рамки (прозорі PNG, лого)', value: 'none' },
          { title: 'Заокруглене фото', value: 'rounded' },
          { title: 'Коло (портрети)', value: 'circle' },
        ],
        layout: 'radio',
        direction: 'horizontal',
      },
      initialValue: 'glass',
    }),
    defineField({
      name: 'layout',
      title: '(застаріле) Режим — використовуйте поля вище',
      type: 'string',
      hidden: true,
    }),
  ],
});

const cardsGridMember = defineArrayMember({
  name: 'cardsGrid',
  title: 'Сітка карток (Bento 2–3 у ряд)',
  type: 'object',
  icon: ComponentIcon,
  fields: [
    defineField({
      name: 'title',
      title: 'Заголовок над картками (опціонально)',
      type: 'string',
    }),
    defineField({
      name: 'columns',
      title: 'Розташування карток на ПК',
      type: 'number',
      options: {
        list: [
          { title: '2 картки в ряд', value: 2 },
          { title: '3 картки в ряд', value: 3 },
          { title: '1 широка картка на рядок', value: 1 },
        ],
        layout: 'radio',
        direction: 'horizontal',
      },
      initialValue: 2,
    }),
    defineField({
      name: 'cards',
      title: 'Картки',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          fields: [
            defineField({
              name: 'badge',
              title: 'Емодзі або номер у плашці (напр. ⚖️, 👩‍⚖️, 01, 🇵🇱)',
              type: 'string',
            }),
            defineField({
              name: 'title',
              title: 'Заголовок картки',
              type: 'string',
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: 'subtitle',
              title: 'Підзаголовок / посада золотим кольором (опціонально)',
              type: 'string',
            }),
            defineField({
              name: 'text',
              title: 'Текст опису (опціонально)',
              type: 'text',
              rows: 3,
            }),
            defineField({
              name: 'linkLabel',
              title: 'Текст посилання (опціонально)',
              type: 'string',
            }),
            defineField({
              name: 'linkHref',
              title: 'URL посилання (опціонально)',
              type: 'string',
            }),
          ],
          preview: {
            select: { badge: 'badge', title: 'title', subtitle: 'subtitle', text: 'text' },
            prepare({ badge, title, subtitle, text }) {
              return {
                title: `${badge ? `${badge} ` : ''}${title}`,
                subtitle: subtitle || text,
              };
            },
          },
        }),
      ],
      validation: (Rule) => Rule.min(1),
    }),
  ],
  preview: {
    select: { title: 'title', cards: 'cards', columns: 'columns' },
    prepare({ title, cards, columns }) {
      return {
        title: `🗂️ ${title || 'Сітка карток'}`,
        subtitle: `${Array.isArray(cards) ? cards.length : 0} карток (${columns || 2} в ряд)`,
      };
    },
  },
});

const sectionCardMember = defineArrayMember({
  name: 'sectionCard',
  title: 'Розділ-картка (Блок-секція)',
  type: 'object',
  icon: CreditCardIcon,
  fields: [
    defineField({
      name: 'eyebrow',
      title: 'Малий верхній підпис золотим (опціонально, напр. «ОФІЦІЙНІ ДАНІ» або «РОЗДІЛ 01»)',
      type: 'string',
    }),
    defineField({
      name: 'badge',
      title: 'Іконка / емодзі біля заголовка (опціонально, напр. 🏛️, ⚖️, 👥, 📬)',
      type: 'string',
    }),
    defineField({
      name: 'title',
      title: 'Заголовок розділу-картки (H2 — автоматично додається у Зміст статті)',
      type: 'string',
    }),
    defineField({
      name: 'variant',
      title: 'Стиль скляної картки',
      type: 'string',
      options: {
        list: [
          { title: 'Темне скло (Класичний)', value: 'default' },
          { title: 'Золотий шампань-акцент (Теплий)', value: 'gold' },
          { title: 'Сапфірове скло (Холодний)', value: 'cool' },
        ],
        layout: 'radio',
        direction: 'horizontal',
      },
      initialValue: 'default',
    }),
    defineField({
      name: 'content',
      title: 'Вміст розділу-картки (текст, списки, реквізити, сітка карток, кнопки)',
      type: 'array',
      of: [
        createRichTextBlockMember(false),
        keyValueCardMember,
        cardsGridMember,
        calloutMember,
        ctaBlockMember,
        htmlBlockMember,
        singleImageMember,
      ],
      validation: (Rule) => Rule.required(),
    }),
  ],
  preview: {
    select: { badge: 'badge', title: 'title', eyebrow: 'eyebrow', variant: 'variant' },
    prepare({ badge, title, eyebrow, variant }) {
      const styleLabel =
        variant === 'gold'
          ? 'Золотий акцент'
          : variant === 'cool'
            ? 'Сапфірове скло'
            : 'Темне скло';
      return {
        title: `📦 ${badge ? `${badge} ` : ''}${title || eyebrow || 'Розділ-картка'}`,
        subtitle: `Розділ-картка • ${styleLabel}`,
      };
    },
  },
});

const portableTextBody = defineField({
  name: 'body',
  title: 'Конструктор та текст матеріалу / Treść',
  description:
    'Використовуйте панель інструментів для тексту або кнопку «+ Insert», щоб додати «Розділ-картку», «Сітку карток», реквізити, таблицю, галерею чи кнопку дії.',
  type: 'array',
  of: [
    createRichTextBlockMember(true),
    sectionCardMember,
    cardsGridMember,
    calloutMember,
    keyValueCardMember,
    htmlBlockMember,

    // 4. STEP-BY-STEP TIMELINE
    defineArrayMember({
      name: 'stepsBlock',
      title: 'Покрокова інструкція',
      type: 'object',
      icon: OlistIcon,
      fields: [
        defineField({
          name: 'title',
          title: 'Заголовок блоку кроків (опціонально)',
          type: 'string',
        }),
        defineField({
          name: 'steps',
          title: 'Кроки',
          type: 'array',
          of: [
            defineArrayMember({
              type: 'object',
              fields: [
                defineField({
                  name: 'title',
                  title: 'Назва кроку',
                  type: 'string',
                  validation: (Rule) => Rule.required(),
                }),
                defineField({
                  name: 'text',
                  title: 'Опис дій',
                  type: 'text',
                  rows: 3,
                  validation: (Rule) => Rule.required(),
                }),
              ],
            }),
          ],
          validation: (Rule) => Rule.min(1),
        }),
      ],
      preview: {
        select: { title: 'title', steps: 'steps' },
        prepare({ title, steps }) {
          return {
            title: `🔢 ${title || 'Покрокова інструкція'}`,
            subtitle: `${Array.isArray(steps) ? steps.length : 0} кроків`,
          };
        },
      },
    }),

    // 5. COMPARISON TABLE
    defineArrayMember({
      name: 'tableBlock',
      title: 'Таблиця',
      type: 'object',
      icon: ThLargeIcon,
      fields: [
        defineField({
          name: 'caption',
          title: 'Назва / підпис таблиці (опціонально)',
          type: 'string',
        }),
        defineField({
          name: 'headers',
          title: 'Заголовки стовпців',
          type: 'array',
          of: [{ type: 'string' }],
          validation: (Rule) => Rule.min(2),
        }),
        defineField({
          name: 'rows',
          title: 'Рядки таблиці',
          type: 'array',
          of: [
            defineArrayMember({
              name: 'tableRow',
              title: 'Рядок',
              type: 'object',
              fields: [
                defineField({
                  name: 'cells',
                  title: 'Комірки рядка (по порядку стовпців)',
                  type: 'array',
                  of: [{ type: 'string' }],
                }),
              ],
              preview: {
                select: { cells: 'cells' },
                prepare({ cells }) {
                  return {
                    title: Array.isArray(cells) ? cells.join('  |  ') : 'Рядок',
                  };
                },
              },
            }),
          ],
        }),
      ],
      preview: {
        select: { caption: 'caption', headers: 'headers', rows: 'rows' },
        prepare({ caption, headers, rows }) {
          return {
            title: `📊 ${caption || (Array.isArray(headers) ? headers.join(' / ') : 'Таблиця')}`,
            subtitle: `${Array.isArray(rows) ? rows.length : 0} рядків`,
          };
        },
      },
    }),

    ctaBlockMember,
    singleImageMember,

    // 8. PHOTO GALLERY (2–4 IMAGES)
    defineArrayMember({
      name: 'imageGallery',
      title: 'Галерея фото (2–4 зображення)',
      type: 'object',
      icon: ImagesIcon,
      fields: [
        defineField({
          name: 'caption',
          title: 'Спільний підпис під галереєю (опціонально)',
          type: 'string',
        }),
        defineField({
          name: 'columns',
          title: 'Кількість колонок на ПК',
          type: 'number',
          options: {
            list: [
              { title: '2 фото в ряд', value: 2 },
              { title: '3 фото в ряд', value: 3 },
            ],
            layout: 'radio',
            direction: 'horizontal',
          },
          initialValue: 2,
        }),
        defineField({
          name: 'images',
          title: 'Фотографії',
          type: 'array',
          of: [
            defineArrayMember({
              type: 'image',
              options: { hotspot: true },
              fields: [
                defineField({
                  name: 'alt',
                  title: 'Alt-опис',
                  type: 'string',
                }),
              ],
            }),
          ],
          validation: (Rule) => Rule.min(2).max(6),
        }),
      ],
      preview: {
        select: { caption: 'caption', images: 'images' },
        prepare({ caption, images }) {
          return {
            title: `🖼️ Галерея: ${caption || 'Фотографії'}`,
            subtitle: `${Array.isArray(images) ? images.length : 0} зображень`,
          };
        },
      },
    }),

    // 9. YOUTUBE VIDEO EMBED
    defineArrayMember({
      name: 'youtubeEmbed',
      title: 'Відео з YouTube',
      type: 'object',
      icon: PlayIcon,
      fields: [
        defineField({
          name: 'url',
          title: 'Посилання на YouTube-відео',
          type: 'url',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'caption',
          title: 'Підпис під відео (опціонально)',
          type: 'string',
        }),
      ],
      preview: {
        select: { url: 'url', caption: 'caption' },
        prepare({ url, caption }) {
          return {
            title: `🎥 ${caption || 'YouTube відео'}`,
            subtitle: url,
          };
        },
      },
    }),

    // 10. INLINE FAQ / ACCORDION IN ARTICLE
    defineArrayMember({
      name: 'inlineFaq',
      title: 'Розгортані питання ( Міні-FAQ у статті )',
      type: 'object',
      icon: HelpCircleIcon,
      fields: [
        defineField({
          name: 'title',
          title: 'Заголовок блоку питань (опціонально)',
          type: 'string',
        }),
        defineField({
          name: 'items',
          title: 'Питання та відповіді',
          type: 'array',
          of: [
            defineArrayMember({
              type: 'object',
              fields: [
                defineField({
                  name: 'question',
                  title: 'Запитання',
                  type: 'string',
                  validation: (Rule) => Rule.required(),
                }),
                defineField({
                  name: 'answer',
                  title: 'Відповідь',
                  type: 'text',
                  rows: 3,
                  validation: (Rule) => Rule.required(),
                }),
              ],
            }),
          ],
          validation: (Rule) => Rule.min(1),
        }),
      ],
      preview: {
        select: { title: 'title', items: 'items' },
        prepare({ title, items }) {
          return {
            title: `❓ ${title || 'Розгортані питання у статті'}`,
            subtitle: `${Array.isArray(items) ? items.length : 0} питань`,
          };
        },
      },
    }),

    // 11. SECTION DIVIDER
    defineArrayMember({
      name: 'divider',
      title: 'Розділювач розділів',
      type: 'object',
      icon: RemoveIcon,
      fields: [
        defineField({
          name: 'style',
          title: 'Стиль розділювача',
          type: 'string',
          options: {
            list: [
              { title: 'Тонка скляна лінія', value: 'line' },
              { title: 'Золотий акцент із терезами ⚖️', value: 'scales' },
              { title: 'Три крапки • • •', value: 'dots' },
            ],
            layout: 'radio',
          },
          initialValue: 'scales',
        }),
      ],
      preview: {
        select: { style: 'style' },
        prepare({ style }) {
          const map: Record<string, string> = {
            line: '─── Тонка лінія ───',
            scales: '─── ⚖️ Золотий розділювач ───',
            dots: '• • • Розділювач • • •',
          };
          return { title: map[style] || 'Розділювач' };
        },
      },
    }),
  ],
});

export const siteSettingsType = defineType({
  name: 'siteSettings',
  title: 'Контакти та налаштування сайту',
  type: 'document',
  fields: [
    defineField({
      name: 'lawyerNameUk',
      title: 'Ім’я адвоката (UA)',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'lawyerNamePl',
      title: 'Imię i nazwisko adwokata (PL)',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'certificateNumber',
      title: 'Номер свідоцтва адвоката (відображається у футері)',
      type: 'string',
      initialValue: '5139',
    }),
    defineField({
      name: 'experienceYears',
      title: 'Років юридичної практики',
      type: 'string',
      initialValue: '10+',
    }),
    defineField({
      name: 'phonePoland',
      title: 'Телефон у Польщі (+48...)',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'email',
      title: 'Email адвоката',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'addressPoland',
      title: 'Адреса офісу в Польщі (Катовіце)',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'workingHoursUk',
      title: 'Графік роботи (UA)',
      type: 'string',
    }),
    defineField({
      name: 'workingHoursPl',
      title: 'Godziny pracy (PL)',
      type: 'string',
    }),
    defineField({
      name: 'telegramUrl',
      title: 'Посилання на Telegram',
      type: 'string',
    }),
    defineField({
      name: 'whatsappUrl',
      title: 'Посилання на WhatsApp',
      type: 'string',
    }),
    defineField({
      name: 'viberUrl',
      title: 'Посилання на Viber',
      type: 'string',
    }),
  ],
  preview: {
    prepare() {
      return {
        title: 'Контакти та глобальні налаштування',
        subtitle: 'Катовіце • Телефон • Email • Месенджери',
      };
    },
  },
});

export const postType = defineType({
  name: 'post',
  title: 'Стаття блогу',
  type: 'document',
  fieldsets: [
    {
      name: 'coverSettings',
      title: '🖼️ Обкладинка статті / Zdjęcie główne (розмір, кадрування та центрування)',
      options: { collapsible: false },
    },
  ],
  fields: [
    defineField({
      name: 'language',
      title: 'Мова публікації / Język',
      type: 'string',
      options: {
        list: [
          { title: '🇺🇦 Українська (UA)', value: 'uk' },
          { title: '🇵🇱 Polska (PL)', value: 'pl' },
        ],
        layout: 'radio',
        direction: 'horizontal',
      },
      initialValue: 'uk',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'title',
      title: 'Заголовок статті / Tytuł artykułu',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'slug',
      title: 'URL-адреса статті (Slug)',
      type: 'slug',
      options: {
        source: 'title',
        maxLength: 96,
        isUnique: isUniquePerLanguage,
      },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'coverImage',
      title: 'Файл зображення обкладинки',
      fieldset: 'coverSettings',
      description:
        'Завантажте фото (можна також натиснути іконку кадрування на фото, щоб обрізати краї або пересунути кружечок фокусу Hotspot).',
      type: 'image',
      options: { hotspot: true },
      fields: [
        defineField({
          name: 'alt',
          type: 'string',
          title: 'Alt-опис обкладинки (для SEO)',
        }),
      ],
    }),
    defineField({
      name: 'coverFit',
      title: 'Режим кадрування обкладинки',
      fieldset: 'coverSettings',
      type: 'string',
      options: {
        list: [
          {
            title: '✨ Автоматично (широкі фото заповнюють блок, квадратні/вертикальні — без обрізання)',
            value: 'auto',
          },
          {
            title: '🖼️ Заповнити блок (Cover — обрізає зайве з вирівнюванням за центром фокусу)',
            value: 'cover',
          },
          {
            title: '📐 Показати повністю без обрізання (Contain — для афіш із текстом, логотипів, документів)',
            value: 'contain',
          },
        ],
        layout: 'radio',
      },
      initialValue: 'auto',
    }),
    defineField({
      name: 'coverPosition',
      title: 'Центрування / фокус обкладинки (для режиму «Заповнити блок»)',
      fieldset: 'coverSettings',
      type: 'string',
      options: {
        list: [
          { title: '🎯 За кружечком Hotspot', value: 'hotspot' },
          { title: '⏺️ По центру', value: 'center' },
          { title: '⬆️ Зверху', value: 'top' },
          { title: '⬇️ Знизу', value: 'bottom' },
          { title: '⬅️ Ліворуч', value: 'left' },
          { title: '➡️ Праворуч', value: 'right' },
        ],
        layout: 'radio',
        direction: 'horizontal',
      },
      initialValue: 'hotspot',
    }),
    defineField({
      name: 'coverPostSize',
      title: 'Розмір обкладинки всередині самої статті',
      fieldset: 'coverSettings',
      type: 'string',
      options: {
        list: [
          { title: 'На всю ширину статті (Стандартно)', value: 'full' },
          { title: 'Широка (≈ 760 px)', value: 'wide' },
          { title: 'Компактна (≈ 520 px — емблеми, квадратні постери)', value: 'medium' },
          { title: 'Мала (≈ 340 px)', value: 'small' },
          { title: 'Приховати всередині статті (показувати лише у картці блогу)', value: 'hide' },
        ],
        layout: 'radio',
      },
      initialValue: 'full',
    }),
    defineField({
      name: 'coverPostAlign',
      title: 'Вирівнювання блоку обкладинки всередині статті',
      fieldset: 'coverSettings',
      type: 'string',
      options: {
        list: [
          { title: '⬅️ Ліворуч', value: 'left' },
          { title: '⏺️ По центру', value: 'center' },
          { title: '➡️ Праворуч', value: 'right' },
        ],
        layout: 'radio',
        direction: 'horizontal',
      },
      initialValue: 'center',
    }),
    defineField({
      name: 'excerpt',
      title: 'Короткий анонс для картки / Zajawka',
      type: 'text',
      rows: 3,
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'category',
      title: 'Рубрика / Kategoria',
      type: 'string',
      options: {
        list: [
          { title: 'Легалізація в Польщі / Legalizacja', value: 'legalization' },
          { title: 'Сімейне право / Prawo rodzinne', value: 'family' },
          { title: 'Трудове право / Prawo pracy', value: 'labor' },
          { title: 'Спадщина та нерухомість / Spadki i nieruchomości', value: 'property' },
          { title: 'Судова практика / Praktyka sądowa', value: 'litigation' },
        ],
      },
      initialValue: 'legalization',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'publishedDate',
      title: 'Дата публікації / Data publikacji',
      type: 'date',
      initialValue: () => new Date().toISOString().slice(0, 10),
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'readingTime',
      title: 'Час читання (хв) / Czas czytania (min)',
      type: 'number',
      initialValue: 5,
    }),
    defineField({
      name: 'featured',
      title: 'Закріпити як головну статтю у блозі',
      type: 'boolean',
      initialValue: false,
    }),
    defineField({
      name: 'translationSlug',
      title: 'Slug перекладу іншою мовою (для перемикача UA ↔ PL)',
      type: 'string',
    }),
    defineField({
      name: 'layoutMode',
      title: 'Формат відображення розділів статті',
      description:
        'У режимі «Окремі картки по розділах» стаття автоматично розбивається на окремі скляні блоки-картки за кожним заголовком H2 або блоком «Розділ-картка» (як блоки на головній сторінці).',
      type: 'string',
      options: {
        list: [
          { title: 'Єдине полотно (Класична стаття)', value: 'single' },
          { title: 'Окремі картки по розділах (Кожен розділ — окрема картка)', value: 'cards' },
        ],
        layout: 'radio',
      },
      initialValue: 'single',
    }),
    portableTextBody,
    defineField({
      name: 'seoTitle',
      title: 'SEO Title (опціонально)',
      type: 'string',
    }),
    defineField({
      name: 'seoDescription',
      title: 'SEO Description (опціонально)',
      type: 'text',
      rows: 2,
    }),
  ],
  orderings: [
    {
      title: 'Спочатку нові',
      name: 'publishedDateDesc',
      by: [{ field: 'publishedDate', direction: 'desc' }],
    },
  ],
  preview: {
    select: {
      title: 'title',
      language: 'language',
      date: 'publishedDate',
      media: 'coverImage',
    },
    prepare({ title, language, date, media }) {
      const flag = language === 'pl' ? '🇵🇱 PL' : '🇺🇦 UA';
      return {
        title,
        subtitle: `${flag} • ${date || 'Без дати'}`,
        media,
      };
    },
  },
});

export const serviceType = defineType({
  name: 'service',
  title: 'Юридична послуга',
  type: 'document',
  fields: [
    defineField({
      name: 'language',
      title: 'Мова / Język',
      type: 'string',
      options: {
        list: [
          { title: '🇺🇦 Українська (UA)', value: 'uk' },
          { title: '🇵🇱 Polska (PL)', value: 'pl' },
        ],
        layout: 'radio',
        direction: 'horizontal',
      },
      initialValue: 'uk',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'title',
      title: 'Назва послуги / Tytuł usługi',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'slug',
      title: 'URL-адреса послуги (Slug)',
      type: 'slug',
      options: {
        source: 'title',
        maxLength: 96,
        isUnique: isUniquePerLanguage,
      },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'shortDescription',
      title: 'Короткий опис для картки / Krótki opis',
      type: 'text',
      rows: 3,
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'category',
      title: 'Категорія / Kategoria',
      type: 'string',
      options: {
        list: [
          { title: 'Легалізація в Польщі / Legalizacja w Polsce', value: 'poland' },
          { title: 'Приватним клієнтам / Klienci indywidualni', value: 'personal' },
          { title: 'Договори та фінанси / Umowy i finanse', value: 'business' },
        ],
      },
      initialValue: 'poland',
    }),
    defineField({
      name: 'icon',
      title: 'Іконка картки',
      type: 'string',
      options: {
        list: [
          { title: 'Терези правосуддя (scale)', value: 'scale' },
          { title: 'Документ / Карта побиту (file-check)', value: 'file-check' },
          { title: 'Сім’я та шлюб (users)', value: 'users' },
          { title: 'Нерухомість та житло (home)', value: 'home' },
          { title: 'Праця та бізнес (briefcase)', value: 'briefcase' },
          { title: 'Спадщина та майно (scroll)', value: 'scroll' },
          { title: 'Фінанси та банки (landmark)', value: 'landmark' },
          { title: 'Захист та суд (shield)', value: 'shield' },
        ],
      },
      initialValue: 'scale',
    }),
    defineField({
      name: 'order',
      title: 'Порядок сортування (1, 2, 3...)',
      type: 'number',
      initialValue: 10,
    }),
    defineField({
      name: 'featured',
      title: 'Показувати на головній сторінці',
      type: 'boolean',
      initialValue: true,
    }),
    defineField({
      name: 'highlights',
      title: 'Ключові пункти послуги (Що входить)',
      type: 'array',
      of: [{ type: 'string' }],
    }),
    defineField({
      name: 'translationSlug',
      title: 'Slug перекладу іншою мовою (UA ↔ PL)',
      type: 'string',
    }),
    portableTextBody,
    defineField({
      name: 'seoTitle',
      title: 'SEO Title (опціонально)',
      type: 'string',
    }),
    defineField({
      name: 'seoDescription',
      title: 'SEO Description (опціонально)',
      type: 'text',
      rows: 2,
    }),
  ],
  preview: {
    select: {
      title: 'title',
      language: 'language',
      order: 'order',
    },
    prepare({ title, language, order }) {
      const flag = language === 'pl' ? '🇵🇱 PL' : '🇺🇦 UA';
      return {
        title,
        subtitle: `${flag} • Порядок: ${order ?? 10}`,
      };
    },
  },
});

export const faqType = defineType({
  name: 'faq',
  title: 'Запитання та відповідь (FAQ)',
  type: 'document',
  fields: [
    defineField({
      name: 'language',
      title: 'Мова / Język',
      type: 'string',
      options: {
        list: [
          { title: '🇺🇦 Українська (UA)', value: 'uk' },
          { title: '🇵🇱 Polska (PL)', value: 'pl' },
        ],
        layout: 'radio',
        direction: 'horizontal',
      },
      initialValue: 'uk',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'question',
      title: 'Запитання / Pytanie',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'answer',
      title: 'Відповідь / Odpowiedź',
      type: 'text',
      rows: 4,
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'order',
      title: 'Порядок відображення (1, 2, 3...)',
      type: 'number',
      initialValue: 1,
    }),
  ],
  preview: {
    select: {
      title: 'question',
      language: 'language',
      order: 'order',
    },
    prepare({ title, language, order }) {
      const flag = language === 'pl' ? '🇵🇱 PL' : '🇺🇦 UA';
      return {
        title,
        subtitle: `${flag} • #${order ?? 1}`,
      };
    },
  },
});

export const schemaTypes = [siteSettingsType, postType, serviceType, faqType];
