import { config, fields, collection, singleton } from '@keystatic/core';

const repoOwner = import.meta.env.PUBLIC_KEYSTATIC_REPO_OWNER;
const repoName = import.meta.env.PUBLIC_KEYSTATIC_REPO_NAME;

const storage =
  import.meta.env.PROD && repoOwner && repoName
    ? ({
        kind: 'github',
        repo: `${repoOwner}/${repoName}`,
      } as const)
    : ({
        kind: 'local',
      } as const);

const serviceFields = {
  title: fields.slug({
    name: {
      label: 'Назва послуги / Tytuł usługi',
      validation: { isRequired: true },
    },
  }),
  shortDescription: fields.text({
    label: 'Короткий опис для картки / Krótki opis',
    multiline: true,
    validation: { isRequired: true },
  }),
  category: fields.select({
    label: 'Категорія / Kategoria',
    defaultValue: 'poland',
    options: [
      { label: 'Легалізація та допомога в Польщі / Legalizacja w Polsce', value: 'poland' },
      { label: 'Приватним клієнтам / Klienci indywidualni', value: 'personal' },
      { label: 'Договори та фінанси / Umowy i finanse', value: 'business' },
    ],
  }),
  icon: fields.select({
    label: 'Іконка / Ikona',
    defaultValue: 'scale',
    options: [
      { label: 'Терези правосуддя (Scale)', value: 'scale' },
      { label: 'Документ / Карта побиту (FileCheck)', value: 'file-check' },
      { label: 'Сім’я та шлюб (Users)', value: 'users' },
      { label: 'Нерухомість та житло (Home)', value: 'home' },
      { label: 'Праця та бізнес (Briefcase)', value: 'briefcase' },
      { label: 'Спадщина та майно (ScrollText)', value: 'scroll' },
      { label: 'Фінанси та банки (Landmark)', value: 'landmark' },
      { label: 'Захист та суд (ShieldCheck)', value: 'shield' },
    ],
  }),
  order: fields.integer({
    label: 'Порядок сортування / Kolejność (1, 2, 3...)',
    defaultValue: 10,
  }),
  featured: fields.checkbox({
    label: 'Показувати у головному блоці / Wyróżniona usługa',
    defaultValue: true,
  }),
  highlights: fields.array(
    fields.text({ label: 'Ключовий пункт послуги / Punkt zakresu' }),
    {
      label: 'Що входить у послугу / Zakres pomocy',
      itemLabel: (props) => props.value || 'Пункт',
    }
  ),
  translationSlug: fields.text({
    label: 'Slug відповідної сторінки іншою мовою (для перемикача UK ↔ PL)',
  }),
  seoTitle: fields.text({
    label: 'SEO Title (опціонально)',
  }),
  seoDescription: fields.text({
    label: 'SEO Description (опціонально)',
    multiline: true,
  }),
  content: fields.markdoc({
    label: 'Детальний опис послуги / Szczegółowy opis',
  }),
};

const postFields = {
  title: fields.slug({
    name: {
      label: 'Заголовок статті / Tytuł artykułu',
      validation: { isRequired: true },
    },
  }),
  excerpt: fields.text({
    label: 'Короткий анонс / Zajawka artykułu',
    multiline: true,
    validation: { isRequired: true },
  }),
  publishedDate: fields.date({
    label: 'Дата публікації / Data publikacji',
    validation: { isRequired: true },
  }),
  category: fields.select({
    label: 'Тема / Kategoria',
    defaultValue: 'legalization',
    options: [
      { label: 'Легалізація в Польщі / Legalizacja', value: 'legalization' },
      { label: 'Сімейне право / Prawo rodzinne', value: 'family' },
      { label: 'Трудове право / Prawo pracy', value: 'labor' },
      { label: 'Спадщина та нерухомість / Spadki i nieruchomości', value: 'property' },
      { label: 'Судова практика / Praktyka sądowa', value: 'litigation' },
    ],
  }),
  readingTime: fields.integer({
    label: 'Час читання (хв) / Czas czytania (min)',
    defaultValue: 5,
  }),
  translationSlug: fields.text({
    label: 'Slug перекладу іншою мовою (UK ↔ PL)',
  }),
  seoTitle: fields.text({
    label: 'SEO Title (опціонально)',
  }),
  seoDescription: fields.text({
    label: 'SEO Description (опціонально)',
    multiline: true,
  }),
  content: fields.markdoc({
    label: 'Текст статті / Treść artykułu',
  }),
};

export default config({
  storage,
  ui: {
    brand: {
      name: 'Krainii Legal — Адмінка',
    },
    navigation: {
      'Контент (Українська)': ['servicesUk', 'postsUk', 'faqUk'],
      'Treść (Polski)': ['servicesPl', 'postsPl', 'faqPl'],
      'Налаштування сайту': ['siteSettings'],
    },
  },
  singletons: {
    siteSettings: singleton({
      label: 'Контакти та реквізити адвоката',
      path: 'src/data/settings/site',
      format: { data: 'json' },
      schema: {
        lawyerNameUk: fields.text({
          label: 'Ім’я та прізвище (UK)',
          defaultValue: 'Олександр Крайній',
        }),
        lawyerNamePl: fields.text({
          label: 'Imię i nazwisko (PL)',
          defaultValue: 'Oleksandr Krainii',
        }),
        certificateNumber: fields.text({
          label: 'Номер свідоцтва адвоката',
          defaultValue: '5139',
        }),
        experienceYears: fields.text({
          label: 'Років практики (для бейджа)',
          defaultValue: '10+',
        }),
        phonePoland: fields.text({
          label: 'Телефон у Польщі (+48...)',
          defaultValue: '+48 888 852 714',
        }),
        email: fields.text({
          label: 'Email',
          defaultValue: 'lawyer@krainii.com.ua',
        }),
        addressPoland: fields.text({
          label: 'Адреса офісу в Польщі',
          defaultValue: 'ul. Przemysłowa 10/406, 40-020 Katowice, Polska',
        }),
        telegramUrl: fields.text({
          label: 'Посилання на Telegram',
          defaultValue: 'https://t.me/+48888852714',
        }),
        whatsappUrl: fields.text({
          label: 'Посилання на WhatsApp',
          defaultValue: 'https://wa.me/48888852714',
        }),
        viberUrl: fields.text({
          label: 'Посилання на Viber',
          defaultValue: 'viber://chat?number=%2B48888852714',
        }),
        workingHoursUk: fields.text({
          label: 'Графік роботи (UK)',
          defaultValue: 'Пн–Пт: 09:00 – 18:00 (Сб — за попереднім записом)',
        }),
        workingHoursPl: fields.text({
          label: 'Godziny pracy (PL)',
          defaultValue: 'Pon–Pt: 09:00 – 18:00 (Sob — po wcześniejszym umówieniu)',
        }),
      },
    }),
    faqUk: singleton({
      label: 'Часті запитання (FAQ — UK)',
      path: 'src/data/faq/uk',
      format: { data: 'json' },
      schema: {
        items: fields.array(
          fields.object({
            question: fields.text({ label: 'Запитання' }),
            answer: fields.text({ label: 'Відповідь', multiline: true }),
          }),
          {
            label: 'Список запитань та відповідей',
            itemLabel: (props) => props.fields.question.value || 'Запитання',
          }
        ),
      },
    }),
    faqPl: singleton({
      label: 'Częste pytania (FAQ — PL)',
      path: 'src/data/faq/pl',
      format: { data: 'json' },
      schema: {
        items: fields.array(
          fields.object({
            question: fields.text({ label: 'Pytanie' }),
            answer: fields.text({ label: 'Odpowiedź', multiline: true }),
          }),
          {
            label: 'Lista pytań i odpowiedzi',
            itemLabel: (props) => props.fields.question.value || 'Pytanie',
          }
        ),
      },
    }),
  },
  collections: {
    servicesUk: collection({
      label: 'Послуги (UK)',
      slugField: 'title',
      path: 'src/data/services-uk/*',
      format: { contentField: 'content' },
      schema: serviceFields,
    }),
    servicesPl: collection({
      label: 'Usługi (PL)',
      slugField: 'title',
      path: 'src/data/services-pl/*',
      format: { contentField: 'content' },
      schema: serviceFields,
    }),
    postsUk: collection({
      label: 'Блог та аналітика (UK)',
      slugField: 'title',
      path: 'src/data/posts-uk/*',
      format: { contentField: 'content' },
      schema: postFields,
    }),
    postsPl: collection({
      label: 'Blog i artykuły (PL)',
      slugField: 'title',
      path: 'src/data/posts-pl/*',
      format: { contentField: 'content' },
      schema: postFields,
    }),
  },
});
