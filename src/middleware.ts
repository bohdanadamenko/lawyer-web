import { defineMiddleware } from 'astro:middleware';
import { isSanityConfigured } from './lib/sanity';

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;

  // Helpful dark-glass setup guide at /studio before PUBLIC_SANITY_PROJECT_ID is configured
  if (
    (pathname === '/studio' || pathname.startsWith('/studio/')) &&
    !isSanityConfigured()
  ) {
    const html = `<!doctype html>
<html lang="uk">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Sanity Studio — Підключення проєкту</title>
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 24px;
      background: radial-gradient(circle at 20% 10%, #172A50 0%, #0B1324 70%);
      color: #F8FAFC;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    .card {
      max-width: 580px;
      width: 100%;
      border-radius: 28px;
      padding: 36px;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(240, 206, 126, 0.35);
      box-shadow: 0 24px 64px -16px rgba(0, 0, 0, 0.65);
      backdrop-filter: blur(24px);
    }
    .badge {
      display: inline-block;
      font-size: 11px;
      letter-spacing: 0.18em;
      text-transform: uppercase;
      color: #F0CE7E;
      font-weight: 700;
      margin-bottom: 12px;
    }
    h1 { margin: 0 0 12px; font-size: 26px; line-height: 1.2; }
    p { color: #CBD5E1; line-height: 1.6; font-size: 15px; margin: 0 0 16px; }
    pre {
      background: rgba(7, 13, 26, 0.85);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 14px;
      padding: 14px 16px;
      color: #F7DFA3;
      font-size: 13px;
      overflow-x: auto;
    }
    a { color: #F0CE7E; text-decoration: none; font-weight: 600; }
  </style>
</head>
<body>
  <div class="card">
    <span class="badge">SANITY STUDIO // НАЛАШТУВАННЯ</span>
    <h1>Залишилося додати Project ID у .env</h1>
    <p>Адмін-панель Sanity Studio готова до запуску. Вкажіть <code>PUBLIC_SANITY_PROJECT_ID</code> у файлі <code>.env</code> (або в змінних середовища Vercel) і перезапустіть сервер:</p>
    <pre>PUBLIC_SANITY_PROJECT_ID=ваш_project_id
PUBLIC_SANITY_DATASET=production
SANITY_API_WRITE_TOKEN=ваш_токен_для_імпорту</pre>
    <p>Після цього запустіть <code>npm run sanity:seed</code>, щоб автоматично перенести всі поточні статті, послуги, FAQ та контакти у Sanity.</p>
    <a href="/">← Повернутися на сайт</a>
  </div>
</body>
</html>`;
    return new Response(html, {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  }

  const response = await next();

  // Edge CDN caching in PROD (max-age=0 prevents browser staleness); no-store in DEV for instant preview
  if (
    context.request.method === 'GET' &&
    response.status === 200 &&
    !pathname.startsWith('/api/') &&
    !pathname.startsWith('/studio')
  ) {
    if (!response.headers.has('Cache-Control')) {
      response.headers.set(
        'Cache-Control',
        import.meta.env.PROD
          ? 'public, max-age=0, s-maxage=30, stale-while-revalidate=86400'
          : 'no-store'
      );
    }
  }

  return response;
});
