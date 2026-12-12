import type { APIRoute } from 'astro';

export const prerender = false;

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return new Response(
        JSON.stringify({ ok: false, error: 'Invalid request payload' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const locale = body.locale === 'pl' ? 'pl' : 'uk';

    // Honeypot anti-spam check
    if (body.website_hp && String(body.website_hp).trim().length > 0) {
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const name = String(body.name ?? '').trim().slice(0, 120);
    const contact = String(body.contact ?? '').trim().slice(0, 120);
    const topic = String(body.topic ?? '').trim().slice(0, 200);
    const preferredChannel = String(body.preferredChannel ?? '').trim().slice(0, 80);
    const message = String(body.message ?? '').trim().slice(0, 3000);
    const pageUrl = String(body.pageUrl ?? '/').trim().slice(0, 200);

    if (name.length < 2 || contact.length < 5 || message.length < 5) {
      const validationMsg =
        locale === 'pl'
          ? 'Proszę poprawnie wypełnić imię, dane kontaktowe oraz opis sprawy.'
          : 'Будь ласка, заповніть ім’я, контакт для зв’язку та короткий опис питання.';
      return new Response(
        JSON.stringify({ ok: false, error: validationMsg }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const telegramToken =
      import.meta.env.TELEGRAM_BOT_TOKEN || process.env.TELEGRAM_BOT_TOKEN;
    const telegramChatId =
      import.meta.env.TELEGRAM_CHAT_ID || process.env.TELEGRAM_CHAT_ID;
    const resendApiKey =
      import.meta.env.RESEND_API_KEY || process.env.RESEND_API_KEY;
    const emailTo =
      import.meta.env.CONTACT_EMAIL_TO ||
      process.env.CONTACT_EMAIL_TO ||
      'lawyer@krainii.com.ua';
    const emailFrom =
      import.meta.env.CONTACT_EMAIL_FROM ||
      process.env.CONTACT_EMAIL_FROM ||
      'Krainii Legal <onboarding@resend.dev>';

    const deliveries: Promise<boolean>[] = [];

    // 1. Telegram Bot Delivery
    if (telegramToken && telegramChatId) {
      const tgText = [
        `<b>⚖️ Нова заявка з сайту Krainii Legal (${locale.toUpperCase()})</b>`,
        ``,
        `<b>👤 Клієнт:</b> ${escapeHtml(name)}`,
        `<b>📞 Контакт:</b> ${escapeHtml(contact)}`,
        `<b>💬 Канал зв’язку:</b> ${escapeHtml(preferredChannel || '—')}`,
        `<b>📂 Тема:</b> ${escapeHtml(topic || '—')}`,
        `<b>🌐 Сторінка:</b> ${escapeHtml(pageUrl)}`,
        ``,
        `<b>📝 Повідомлення:</b>`,
        escapeHtml(message),
      ].join('\n');

      deliveries.push(
        fetch(`https://api.telegram.org/bot${telegramToken}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: telegramChatId,
            text: tgText,
            parse_mode: 'HTML',
            disable_web_page_preview: true,
          }),
        }).then((r) => r.ok)
      );
    }

    // 2. Email Delivery via Resend
    if (resendApiKey) {
      const htmlEmail = `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 600px; color: #0F172A;">
          <h2 style="color: #0F2342; border-bottom: 2px solid #C68B2C; padding-bottom: 8px;">
            Нова заявка з сайту Krainii Legal (${escapeHtml(locale.toUpperCase())})
          </h2>
          <p><strong>Ім’я клієнта:</strong> ${escapeHtml(name)}</p>
          <p><strong>Контакт:</strong> ${escapeHtml(contact)}</p>
          <p><strong>Бажаний спосіб зв’язку:</strong> ${escapeHtml(preferredChannel || '—')}</p>
          <p><strong>Напрям питання:</strong> ${escapeHtml(topic || '—')}</p>
          <p><strong>Сторінка відправки:</strong> ${escapeHtml(pageUrl)}</p>
          <hr style="border: none; border-top: 1px solid #CBD5E1; margin: 16px 0;" />
          <p><strong>Опис ситуації:</strong></p>
          <p style="white-space: pre-wrap; background: #F8FAFC; padding: 14px; border-radius: 8px; border: 1px solid #E2E8F0;">${escapeHtml(message)}</p>
        </div>
      `;

      deliveries.push(
        fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: emailFrom,
            to: [emailTo],
            subject: `[Krainii Legal] Заявка від ${name} (${topic || locale.toUpperCase()})`,
            html: htmlEmail,
          }),
        }).then((r) => r.ok)
      );
    }

    // Local development preview fallback if keys are not configured yet
    if (deliveries.length === 0) {
      if (import.meta.env.DEV) {
        console.info('[Krainii Legal DEV Lead]', {
          locale,
          name,
          contact,
          preferredChannel,
          topic,
          message,
          pageUrl,
        });
        return new Response(
          JSON.stringify({ ok: true, mode: 'dev-console' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      const configMsg =
        locale === 'pl'
          ? 'Formularz jest tymczasowo niedostępny. Prosimy o bezpośredni kontakt przez Telegram, WhatsApp lub telefon +48 888 852 714.'
          : 'Форма тимчасово не налаштована. Будь ласка, напишіть напряму у Telegram, WhatsApp або зателефонуйте +48 888 852 714.';
      return new Response(
        JSON.stringify({ ok: false, error: configMsg }),
        { status: 503, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const results = await Promise.allSettled(deliveries);
    const anySucceeded = results.some(
      (r) => r.status === 'fulfilled' && r.value === true
    );

    if (!anySucceeded) {
      const sendErr =
        locale === 'pl'
          ? 'Błąd podczas wysyłania zgłoszenia. Prosimy o kontakt na Telegram / WhatsApp (+48 888 852 714).'
          : 'Помилка відправки повідомлення. Будь ласка, напишіть у Telegram / WhatsApp (+48 888 852 714).';
      return new Response(
        JSON.stringify({ ok: false, error: sendErr }),
        { status: 502, headers: { 'Content-Type': 'application/json' } }
      );
    }

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch {
    return new Response(
      JSON.stringify({ ok: false, error: 'Server error' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
