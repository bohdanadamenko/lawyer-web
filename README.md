# Krainii Legal — Сайт українського адвоката в Польщі (Олександр Крайній)

Сучасний двомовний (`Українська` + `Polski`) сайт адвоката на базі **Astro 5 + Tailwind CSS v4 + Sanity CMS + Vercel**.

## Стек та можливості

- **Astro 5 + Tailwind CSS v4 + Vercel CDN**: миттєве завантаження з Edge-кешуванням (`stale-while-revalidate`), завдяки чому нові статті з Sanity з’являються на сайті автоматично без перезбірки проєкту.
- **Sanity Studio (`/studio`)**: повноцінна хмарна адмін-панель прямо на домені сайту (вхід за Email / Google без потреби у GitHub). Керування статтями блогу (з обкладинками та зображеннями), послугами, FAQ та контактами українською й польською мовами.
- **Прокачаний правовий блог**: обкладинки статей, живий пошук, фільтрація за рубриками, інтерактивний зміст (Table of Contents), індикатор прогресу читання, кнопки шерингу (Telegram, WhatsApp, Facebook, копіювання посилання) та блок «Читайте також».
- **Двомовність (UK / PL) та SEO**: українська версія на `/`, польська — на `/pl`, динамічний `sitemap.xml` з `hreflang`, мікророзмітка `Schema.org` (`LegalService`, `Attorney`, `FAQPage`, `Article`) та відповідність RODO/GDPR.
- **Миттєва доставка заявок (`/api/contact`)**: відправка звернень одночасно у **Telegram-бот адвоката** та на **Email** (через Resend API) із захистом від спаму.

## Локальний запуск

```bash
npm install
npm run dev
```

- Сайт (UA): `http://localhost:4321/`
- Сайт (PL): `http://localhost:4321/pl`
- Адмінка Sanity Studio: `http://localhost:4321/studio`

## Підключення Sanity CMS та авто-імпорт матеріалів (1 хвилина)

1. Створіть безкоштовний проєкт на [sanity.io/manage](https://www.sanity.io/manage) (dataset: `production`).
2. У розділі **API → CORS origins** додайте `http://localhost:4321` та `https://www.krainii.com.ua` з увімкненим прапорцем **Allow credentials**.
3. У розділі **API → Tokens** створіть токен із правами **Editor**.
4. Створіть файл `.env` (за прикладом `.env.example`):
   ```env
   PUBLIC_SANITY_PROJECT_ID=ваш_project_id
   PUBLIC_SANITY_DATASET=production
   SANITY_API_WRITE_TOKEN=ваш_токен_editor
   ```
5. Запустіть одноразовий імпорт усіх поточних статей, послуг, FAQ та контактів у Sanity:
   ```bash
   npm run sanity:seed
   ```
6. Додайте `PUBLIC_SANITY_PROJECT_ID` та `PUBLIC_SANITY_DATASET=production` у **Vercel → Project Settings → Environment Variables**.
