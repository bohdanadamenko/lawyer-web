# Krainii Legal — Сайт українського адвоката в Польщі (Олександр Крайній)

Сучасний двомовний (`Українська` + `Polski`) сайт адвоката на базі **Astro 5 + Tailwind CSS v4 + Keystatic CMS + Vercel Serverless**.

## Стек та можливості

- **Astro 5 + Tailwind CSS v4**: миттєве завантаження (статична генерація сторінок + Serverless API на Vercel).
- **Двомовність (UK / PL)**: українська версія на кореневому домені (`/`), польська — на `/pl`, автоматичні теги `hreflang`, канонічні URL та `sitemap-index.xml`.
- **Локальне SEO та RODO**: вбудована мікророзмітка `Schema.org` (`LegalService`, `Attorney`, `FAQPage`, `Article`) з прив’язкою до офісу в м. Катовіце (`ul. Przemysłowa 10/406`), банер cookies та сторінки політики RODO.
- **Візуальна адмінка Keystatic (`/keystatic`)**: редагування послуг, статей блогу, FAQ та контактів прямо у браузері без сторонніх платних сервісів.
- **Миттєва доставка заявок (`/api/contact`)**: відправка звернень одночасно у **Telegram-бот адвоката** та на **Email** (через Resend API) із захистом від спаму (honeypot).

## Локальний запуск

```bash
npm install
npm run dev
```

- Сайт (UK): `http://localhost:4321/`
- Сайт (PL): `http://localhost:4321/pl`
- Адмінка Keystatic: `http://localhost:4321/keystatic`

## Налаштування на Vercel

Скопіюйте змінні з `.env.example` у **Vercel → Project Settings → Environment Variables**:

1. **Для отримання заявок у Telegram**:
   - `TELEGRAM_BOT_TOKEN` — токен бота від `@BotFather`
   - `TELEGRAM_CHAT_ID` — ваш особистий `chat_id` (можна дізнатися через `@userinfobot`)
2. **Для дублювання заявок на Email (`lawyer@krainii.com.ua`)**:
   - `RESEND_API_KEY` — безкоштовний API-ключ із [resend.com](https://resend.com)
   - `CONTACT_EMAIL_TO=lawyer@krainii.com.ua`
   - `CONTACT_EMAIL_FROM=Krainii Legal <noreply@krainii.com.ua>` (після підключення домену у Resend)
3. **Для роботи `/keystatic` онлайн на Vercel (опціонально)**:
   - Якщо ви редагуєте контент локально через `npm run dev` і пушите в Git — ніяких ключів не потрібно.
   - Якщо хочете редагувати статті прямо на бойовому домені `/keystatic`, підключіть GitHub App у Keystatic і заповніть `PUBLIC_KEYSTATIC_REPO_OWNER`, `PUBLIC_KEYSTATIC_REPO_NAME`, `KEYSTATIC_GITHUB_CLIENT_ID`, `KEYSTATIC_GITHUB_CLIENT_SECRET`, `KEYSTATIC_SECRET`.
