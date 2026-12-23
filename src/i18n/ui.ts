export type Locale = 'uk' | 'pl';

export const locales: Locale[] = ['uk', 'pl'];
export const defaultLocale: Locale = 'uk';

export function getLocaleFromUrl(url: URL): Locale {
  const [, firstSegment] = url.pathname.split('/');
  if (firstSegment === 'pl') return 'pl';
  return 'uk';
}

export function localizedPath(locale: Locale, path: string = '/'): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  if (locale === 'uk') {
    return clean;
  }
  return clean === '/' ? '/pl' : `/pl${clean}`;
}

const MONTHS_GENITIVE: Record<Locale, string[]> = {
  uk: [
    'січня',
    'лютого',
    'березня',
    'квітня',
    'травня',
    'червня',
    'липня',
    'серпня',
    'вересня',
    'жовтня',
    'листопада',
    'грудня',
  ],
  pl: [
    'stycznia',
    'lutego',
    'marca',
    'kwietnia',
    'maja',
    'czerwca',
    'lipca',
    'sierpnia',
    'września',
    'października',
    'listopada',
    'grudnia',
  ],
};

/** Formats ISO YYYY-MM-DD as "01 грудня 2026" (uk) or "01 grudnia 2026" (pl) */
export function formatPublishedDate(dateStr: string, locale: Locale): string {
  const m = String(dateStr || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return dateStr;
  const [, year, monthStr, dayStr] = m;
  const monthIdx = Number(monthStr) - 1;
  const months = MONTHS_GENITIVE[locale] || MONTHS_GENITIVE.uk;
  const monthName = months[monthIdx];
  if (!monthName) return dateStr;
  return `${dayStr} ${monthName} ${year}`;
}

export const ui = {
  uk: {
    meta: {
      siteTitle: 'Адвокат у Польщі Олександр Крайній | Катовіце — Легалізація та Правова Допомога',
      siteDescription:
        'Український адвокат у Польщі (м. Катовіце та онлайн) Олександр Крайній. Карта побиту, карта CUKR, сімейне, трудове, спадкове право, договори та судовий захист в Україні й Польщі.',
    },
    nav: {
      home: 'Головна',
      services: 'Послуги',
      about: 'Про адвоката',
      blog: 'Блог',
      faq: 'Запитання',
      contact: 'Контакти',
      cta: 'Консультація',
      officeBadge: 'Офіс у Катовіце та онлайн по всій Польщі',
    },
    hero: {
      eyebrow: 'Український адвокат у Польщі • Катовіце та Онлайн',
      title: 'Професійний правовий захист українців та бізнесу в Польщі й Україні',
      subtitle:
        'Особистий прийом у м. Катовіце та дистанційний супровід по всій Польщі. Легалізація перебування (Карта побиту, CUKR), сімейні, трудові, спадкові та майнові справи без необхідності виїзду в Україну.',
      primaryCta: 'Отримати консультацію',
      secondaryCta: 'Усі напрями практики',
      trust1Label: 'Юридичної практики',
      trust1Value: '10+ років',
      trust2Label: 'Локація офісу',
      trust2Value: 'Катовіце, Польща',
      trust3Label: 'Формат роботи',
      trust3Value: 'Офлайн та Онлайн',
    },
    categories: {
      poland: 'Легалізація в Польщі',
      personal: 'Приватним клієнтам',
      business: 'Договори та фінанси',
      legalization: 'Легалізація в Польщі',
      family: 'Сімейне право',
      labor: 'Трудове право',
      property: 'Спадщина та нерухомість',
      litigation: 'Судова практика',
    },
    sections: {
      servicesEyebrow: 'Сфери практики',
      servicesTitle: 'Комплексна юридична допомога у Польщі\u00A0🇵🇱 та Україні\u00A0🇺🇦',
      servicesSubtitle:
        'Ретельне вивчення обставин справи та документів із використанням усіх законних механізмів захисту інтересів клієнта.',
      allServices: 'Переглянути всі послуги',
      readMore: 'Детальніше',
      whyEyebrow: 'Підхід до справи',
      whyTitle: 'Чому клієнти довіряють вирішення складних справ саме\u00A0мені',
      whyItems: [
        {
          title: 'Транскордонна експертиза (Польща — Україна)',
          text: 'Ведення судових, сімейних і спадкових справ в Україні дистанційно, без потреби вашої особистої присутності, паралельно з легалізацією в Польщі.',
        },
        {
          title: 'Адвокатська таємниця та офіційний статус',
          text: 'Повна конфіденційність, право направлення офіційних адвокатських запитів та представництво інтересів у судах усіх інстанцій.',
        },
        {
          title: 'Прозорі перспективи ще на першій консультації',
          text: 'Чесна оцінка правових ризиків, чіткий покроковий план дій та фіксація умов співпраці у договорі про надання правової допомоги.',
        },
        {
          title: 'Офіс у центрі Катовіце та зв’язок у месенджерах',
          text: 'Можливість особистої зустрічі за адресою ul. Wodzisławska 173, 44-218 Rybnik або швидкої онлайн-консультації через Telegram, WhatsApp чи Viber.',
        },
      ],
      processEyebrow: 'Як ми працюємо',
      processTitle: 'Зрозумілий процес від першого звернення до результату',
      processSteps: [
        {
          step: '01',
          title: 'Первинний аналіз ситуації',
          text: 'Ви залишаєте заявку або пишете у месенджер. Узгоджуємо зручний час зустрічі в Катовіце або онлайн-дзвінка.',
        },
        {
          step: '02',
          title: 'Правова експертиза документів',
          text: 'Детально вивчаю матеріали справи, судову практику та вимоги польських чи українських органів.',
        },
        {
          step: '03',
          title: 'Стратегія та договір',
          text: 'Формуємо правову позицію, погоджуємо обсяг робіт, строки та укладаємо офіційний договір.',
        },
        {
          step: '04',
          title: 'Реалізація та супровід',
          text: 'Готую процесуальні документи, подаю заяви до уженду чи суду та інформую вас на кожному етапі.',
        },
      ],
      aboutEyebrow: 'Про адвоката',
      aboutTitle: 'Олександр Крайній — адвокат із багаторічним практичним досвідом',
      aboutLead:
        'Моя головна мета — ретельне вивчення обставин справи та документів з урахуванням актуальних правових позицій для максимально вигідного та результативного захисту прав клієнта.',
      aboutBody:
        'Працюючи з громадянами України, які проживають у Польщі, я допомагаю вирішувати одразу два блоки питань: легалізацію перебування та захист прав на території Республіки Польща (карти побиту, карта CUKR, трудові й орендні договори), а також повноцінне ведення сімейних, спадкових, житлових і фінансових справ в українських судах та установах без необхідності поїздки до України.',
      blogEyebrow: 'Правовий блог та роз’яснення',
      blogTitle: 'Актуальні зміни законодавства для українців у Польщі',
      allPosts: 'Усі публікації',
      minRead: 'хв читання',
      faqEyebrow: 'Часті запитання',
      faqTitle: 'Відповіді на поширені запитання клієнтів',
      contactEyebrow: 'Зв’язок з адвокатом',
      contactTitle: 'Запишіться на консультацію у Катовіце або онлайн',
      contactSubtitle:
        'Опишіть коротко ваше питання — я зв’яжуся з вами найближчим часом у зручному месенджері або за телефоном.',
    },
    form: {
      nameLabel: 'Ваше ім’я',
      namePlaceholder: 'Олена Коваленко',
      contactLabel: 'Телефон або месенджер',
      contactPlaceholder: '+48 ___ ___ ___ або @username',
      topicLabel: 'Напрям питання',
      topics: [
        'Легалізація в Польщі / Карта побиту / CUKR',
        'Сімейне право (розлучення, аліменти, майно)',
        'Спадкові або житлові справи',
        'Трудове право / Складання та аналіз договорів',
        'Спори з банками та фінансовими установами',
        'Інше',
      ],
      messengerLabel: 'Бажаний спосіб зв’язку',
      messengers: ['Telegram', 'WhatsApp', 'Viber', 'Телефонний дзвінок'],
      messageLabel: 'Короткий опис ситуації',
      messagePlaceholder: 'Опишіть суть питання, щоб я підготувався до розмови...',
      rodoConsent:
        'Погоджуюся на обробку персональних даних згідно з Політикою конфіденційності (RODO / GDPR) з метою надання юридичної консультації.',
      submit: 'Надіслати запит адвокату',
      submitting: 'Надсилання...',
      successTitle: 'Дякую! Ваше звернення отримано.',
      successText: 'Я зв’яжуся з вами найближчим часом обраним способом зв’язку.',
      errorText: 'Не вдалося надіслати форму. Будь ласка, напишіть напряму у Telegram, WhatsApp або зателефонуйте.',
    },
    footer: {
      description:
        'Правова допомога громадянам України та бізнесу на всій території Польщі (офіс у м. Катовіце та онлайн). Конфіденційність гарантована адвокатською таємницею.',
      polandOffice: 'Офіс у Польщі (Катовіце)',
      quickLinks: 'Навігація',
      privacy: 'Політика конфіденційності та RODO',
      rights: 'Усі права захищено. Інформація на сайті не є публічною офертою.',
    },
    cookie: {
      text: 'Цей сайт використовує необхідні технічні файли cookies відповідно до вимог RODO (GDPR) для коректної роботи мовної версії та форми зворотного зв’язку.',
      accept: 'Прийняти',
      more: 'Політика RODO',
    },
  },
  pl: {
    meta: {
      siteTitle: 'Ukraiński Adwokat w Polsce Oleksandr Krainii | Katowice — Pomoc Prawna',
      siteDescription:
        'Ukraiński adwokat w Polsce (Katowice oraz online) Oleksandr Krainii. Legalizacja pobytu (Karta pobytu, CUKR), prawo rodzinne, spadkowe, pracy, umowy i sprawy transgraniczne Polska–Ukraina.',
    },
    nav: {
      home: 'Strona główna',
      services: 'Usługi',
      about: 'O adwokacie',
      blog: 'Blog',
      faq: 'FAQ',
      contact: 'Kontakt',
      cta: 'Konsultacja',
      officeBadge: 'Biuro w Katowicach oraz konsultacje online w całej Polsce',
    },
    hero: {
      eyebrow: 'Ukraiński Adwokat w Polsce • Katowice i Online',
      title: 'Profesjonalna pomoc prawna dla obywateli Ukrainy i biznesu w Polsce',
      subtitle:
        'Spotkania stacjonarne w Katowicach oraz obsługa zdalna w całej Polsce. Legalizacja pobytu (Karta pobytu, karta CUKR), prawo rodzinne, spadkowe, pracy, analiza umów oraz prowadzenie spraw w Ukrainie bez konieczności wyjazdu.',
      primaryCta: 'Umów konsultację',
      secondaryCta: 'Zakres praktyki',
      trust1Label: 'Praktyki prawniczej',
      trust1Value: '10+ lat',
      trust2Label: 'Siedziba biura',
      trust2Value: 'Katowice, Polska',
      trust3Label: 'Forma współpracy',
      trust3Value: 'Stacjonarnie i Online',
    },
    categories: {
      poland: 'Legalizacja w Polsce',
      personal: 'Klienci indywidualni',
      business: 'Umowy i finanse',
      legalization: 'Legalizacja w Polsce',
      family: 'Prawo rodzinne',
      labor: 'Prawo pracy',
      property: 'Spadki i nieruchomości',
      litigation: 'Praktyka sądowa',
    },
    sections: {
      servicesEyebrow: 'Obszary praktyki',
      servicesTitle: 'Kompleksowe wsparcie prawne w Polsce\u00A0🇵🇱 i w Ukrainie\u00A0🇺🇦',
      servicesSubtitle:
        'Szczegółowa analiza stanu faktycznego i dokumentów z wykorzystaniem wszystkich dostępnych instrumentów prawnych dla skutecznej ochrony interesów klienta.',
      allServices: 'Zobacz wszystkie usługi',
      readMore: 'Szczegóły usługi',
      whyEyebrow: 'Standardy pracy',
      whyTitle: 'Dlaczego klienci powierzają prowadzenie skomplikowanych spraw właśnie\u00A0mnie',
      whyItems: [
        {
          title: 'Praktyka transgraniczna (Polska — Ukraina)',
          text: 'Reprezentacja w sprawach rodzinnych, majątkowych i spadkowych przed sądami w Ukrainie na podstawie pełnomocnictwa, równolegle ze wsparciem legalizacyjnym w Polsce.',
        },
        {
          title: 'Tajemnica adwokacka i rzetelność procesowa',
          text: 'Pełna poufność powierzonych informacji oraz wieloletnie doświadczenie w prowadzeniu skomplikowanych sporów cywilnych i administracyjnych.',
        },
        {
          title: 'Jasna ocena szans i przejrzyste warunki',
          text: 'Uczciwa analiza ryzyk prawnych już podczas pierwszej rozmowy, konkretny plan działania oraz pisemna umowa określająca zakres współpracy.',
        },
        {
          title: 'Biuro w Katowicach i szybki kontakt',
          text: 'Możliwość osobistego spotkania przy ul. Wodzisławska 173, 44-218 Rybnik lub konsultacji online przez Telegram, WhatsApp oraz Viber.',
        },
      ],
      processEyebrow: 'Etapy współpracy',
      processTitle: 'Przejrzysty proces od pierwszego kontaktu do rozwiązania sprawy',
      processSteps: [
        {
          step: '01',
          title: 'Kontakt i wstępna rozmowa',
          text: 'Wysyłasz formularz lub wiadomość na komunikatorze. Ustalamy dogodny termin spotkania w Katowicach lub rozmowy online.',
        },
        {
          step: '02',
          title: 'Analiza dokumentów',
          text: 'Badam dokumentację, przepisy oraz aktualne orzecznictwo właściwe dla Twojej sytuacji w Polsce lub w Ukrainie.',
        },
        {
          step: '03',
          title: 'Strategia i umowa',
          text: 'Przedstawiam rekomendowane rozwiązanie, harmonogram kroków oraz zawieramy przejrzystą umowę.',
        },
        {
          step: '04',
          title: 'Realizacja i reprezentacja',
          text: 'Przygotowuję wnioski, umowy lub pisma procesowe i na bieżąco informuję o postępach w sprawie.',
        },
      ],
      aboutEyebrow: 'O adwokacie',
      aboutTitle: 'Oleksandr Krainii — ukraiński adwokat z wieloletnim doświadczeniem',
      aboutLead:
        'Moim priorytetem jest wnikliwa analiza okoliczności każdej sprawy oraz dokumentów, tak aby w pełni wykorzystać wszystkie legalne możliwości ochrony praw i interesów klienta.',
      aboutBody:
        'Wspieram obywateli Ukrainy mieszkających i pracujących w Polsce oraz polskich pracodawców i partnerów biznesowych. Pomagam zarówno w sprawach związanych z legalizacją pobytu w Polsce (karty pobytu, karta CUKR, umowy najmu i pracy), jak i w prowadzeniu spraw sądowych, rodzinnych, spadkowych oraz finansowych w Ukrainie bez konieczności osobistego wyjazdu klienta.',
      blogEyebrow: 'Blog prawny i analizy',
      blogTitle: 'Aktualne przepisy i praktyczne wskazówki prawne',
      allPosts: 'Wszystkie artykuły',
      minRead: 'min czytania',
      faqEyebrow: 'Częste pytania (FAQ)',
      faqTitle: 'Odpowiedzi na najczęściej zadawane pytania',
      contactEyebrow: 'Kontakt z kancelarią',
      contactTitle: 'Umów konsultację w Katowicach lub online',
      contactSubtitle:
        'Opisz krótko swoją sprawę — skontaktuję się z Tobą w najbliższym czasie wybranym kanałem komunikacji.',
    },
    form: {
      nameLabel: 'Imię i nazwisko',
      namePlaceholder: 'Jan Kowalski / Olena Kovalenko',
      contactLabel: 'Telefon lub komunikator',
      contactPlaceholder: '+48 ___ ___ ___ lub @username',
      topicLabel: 'Temat sprawy',
      topics: [
        'Legalizacja pobytu w Polsce / Karta pobytu / CUKR',
        'Prawo rodzinne (rozwód, alimenty, podział majątku)',
        'Sprawy spadkowe lub mieszkaniowe',
        'Prawo pracy / Sporządzanie i analiza umów',
        'Spory z bankami i instytucjami finansowymi',
        'Inne',
      ],
      messengerLabel: 'Preferowana forma kontaktu',
      messengers: ['Telegram', 'WhatsApp', 'Viber', 'Rozmowa telefoniczna'],
      messageLabel: 'Krótki opis sytuacji',
      messagePlaceholder: 'Opisz krótko swoją sprawę, abym mógł przygotować się do rozmowy...',
      rodoConsent:
        'Wyrażam zgodę na przetwarzanie moich danych osobowych zgodnie z Polityką Prywatności (RODO) w celu udzielenia porady prawnej i kontaktu zwrotnego.',
      submit: 'Wyślij zapytanie',
      submitting: 'Wysyłanie...',
      successTitle: 'Dziękuję! Zgłoszenie zostało wysłane.',
      successText: 'Skontaktuję się z Tobą wkrótce za pośrednictwem wybranego kanału.',
      errorText: 'Nie udało się wysłać formularza. Napisz bezpośrednio na Telegram, WhatsApp lub zadzwoń.',
    },
    footer: {
      description:
        'Pomoc prawna dla obywateli Ukrainy oraz firm na terenie całej Polski (biuro w Katowicach oraz online). Poufność chroniona tajemnicą adwokacką.',
      polandOffice: 'Biuro w Polsce (Katowice)',
      quickLinks: 'Nawigacja',
      privacy: 'Polityka prywatności i RODO',
      rights: 'Wszelkie prawa zastrzeżone. Treści na stronie mają charakter informacyjny.',
    },
    cookie: {
      text: 'Strona wykorzystuje niezbędne techniczne pliki cookies zgodnie z RODO (GDPR) w celu prawidłowego działania wersji językowej i formularza kontaktowego.',
      accept: 'Akceptuję',
      more: 'Polityka RODO',
    },
  },
} as const;
