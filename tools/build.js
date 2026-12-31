/* ==========================================================================
   МРУМ — генератор статических страниц.
   Запуск:  node tools/build.js     (из папки site/)
   Читает data/catalog.js и пишет готовые html-файлы в корень site/.
   ========================================================================== */

const fs = require('fs');
const path = require('path');
const { COLLECTIONS, CATEGORIES, PRODUCTS: BASE_PRODUCTS } = require('../data/catalog.js');
const BERGEN_PRODUCTS = require('../data/bergen-products.js');
const BERGEN_LINEUP = require('../data/bergen-lineup.js');
const BERGEN_DESC = require('../data/bergen-desc.js');
const BERGEN_FINISHES = require('../data/bergen-finishes.js');
const SYLVIA_PRODUCTS = require('../data/sylvia-products.js');
const SYLVIA_FINISHES = require('../data/sylvia-finishes.js');
const COSMO_PRODUCTS = require('../data/cosmo-products.js');
const FLORENCE_PRODUCTS = require('../data/florence-products.js');
const EXTRAS = require('../data/extra-products.js');
const EXTRA_FINISHES = require('../data/extra-finishes.js');
const FLORENCE_FINISHES = require('../data/florence-finishes.js');

const PRODUCTS = [...BERGEN_PRODUCTS, ...SYLVIA_PRODUCTS, ...COSMO_PRODUCTS, ...FLORENCE_PRODUCTS, ...EXTRAS, ...BASE_PRODUCTS];

/* Линейка «Берген» (карточки 800×800) — есть только для коллекции bergen. */
const lineupOf = (key) => (key === 'bergen' ? BERGEN_LINEUP : null);

const ROOT = path.join(__dirname, '..');

/* Версия изображений — менять при обновлении картинок в assets/img,
   чтобы браузеры не показывали старые версии из кэша. */
const IMG_V = '20261231ze';
const bustImg = (html) =>
  html.replace(/(assets\/img\/[A-Za-z0-9_\-/]+\.(?:jpe?g|png|webp|svg))(?![?\w])/g, (m) => `${m}?v=${IMG_V}`);
const write = (file, html) => {
  const p = path.join(ROOT, file);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, bustImg(html).replace(/\r?\n/g, '\r\n'), 'utf8');
  console.log('  +', file);
};

/* ------------------------------------------------------------------ салон */
const SITE = {
  name: 'МРУМ',
  tagline: 'Больше, чем мебель',
  slogan: 'Больше, чем мебель для вашего дома',
  phone: '8 981 052-68-93',
  phoneHref: '+79810526893',
  email: 'info@mrympf.ru',
  address: 'Санкт-Петербург, Комендантский проспект, 4к2, ТЦ «Круиз», 2 этаж, секция 212',
  addressShort: 'СПб, Комендантский пр., 4к2, ТЦ «Круиз», 2 этаж, секция 212',
  hours: 'Ежедневно с 11:00 до 19:00',
  hoursOnline: 'Интернет-магазин — ежедневно с 11:00 до 19:00',
  metro: 'м. «Комендантский проспект»',
  legal: 'МРУМ (Мебельрум) · ТЦ «Круиз», 2 этаж, секция 212',
  coords: '60.002103, 30.2661',
  mapUrl: 'https://yandex.ru/maps/org/228909629615',
  reviewsUrl: 'https://yandex.ru/maps/org/228909629615/reviews/',
  warranty: '18 месяцев'
};

/* Домен сайта — для sitemap.xml и robots.txt. */
const SITE_URL = 'https://mrympf.ru';

/* ---------------------------------------------------- рождественская акция */
/* Скидка на всю мебель. Чтобы выключить акцию — поставьте enabled: false,
   пересоберите сайт (node tools/build.js) и опубликуйте. */
const PROMO = {
  enabled: true,
  percent: 10,
  title: 'Рождественские скидки'
};
const promoOn = () => PROMO.enabled && PROMO.percent > 0;
/* Цена со скидкой: −percent%, округление до 10 ₽. */
const promoPrice = (n) =>
  promoOn() && n ? Math.round((n * (100 - PROMO.percent)) / 100 / 10) * 10 : n;
/* Цена «сейчас» и «было» (для зачёркнутой) с учётом акции. */
const priceOf = (p) => {
  if (promoOn() && p.price) return { now: promoPrice(p.price), was: p.price, off: PROMO.percent };
  return {
    now: p.price,
    was: p.oldPrice || null,
    off: p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0
  };
};

const money = (n) => n.toLocaleString('ru-RU') + ' ₽';
const plural = (n, one, few, many) => {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
};
const countItems = (n) => `${n} ${plural(n, 'предмет', 'предмета', 'предметов')}`;
/* Отделки (варианты цвета) для товара — из data/bergen-finishes.js и data/sylvia-finishes.js. */
const finishesOf = (p) => EXTRA_FINISHES[p.id] || BERGEN_FINISHES[p.id] || SYLVIA_FINISHES[p.id] || FLORENCE_FINISHES[p.id] || null;
const FIN_DOT = {
  beliy: '#ece3d3', latte: '#d8c39f', medoviy: '#c8944a', temniy: '#4c3a2b',
  bianco: '#e7dcc8', milano: '#a9743f', noche: '#3f2c21', ciliegio: '#7b3a22',
};
const finishCountLabel = (n) => (n > 1 ? `${n} ${plural(n, 'отделка', 'отделки', 'отделок')}` : '');
/* Коллекции фабрики: на сайте показываем все, страницы делаем для тех, что без soon. */
const LIVE_COLLECTIONS = Object.values(COLLECTIONS).filter((c) => !c.soon);
const SOON_COLLECTIONS = Object.values(COLLECTIONS).filter((c) => c.soon);
const hasProducts = (key) => PRODUCTS.some((p) => p.collection === key);
const url = (p) => p;
const productUrl = (p) => `tovar-${p.slug}.html`;
const productById = (id) => PRODUCTS.find((p) => p.id === id);
const collectionOf = (p) => COLLECTIONS[p.collection];

/* -------------------------------------------------------------- иконки SVG */
const ICONS = {
  cart: '<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4.4h2.2l2.3 10.6h10.3l2-8.1H6.1"/><circle cx="9.4" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/></g>',
  phone: '<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6.2 3.4h3l1.6 4-2 1.3a11 11 0 0 0 5.5 5.5l1.3-2 4 1.6v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.2 5.6a2 2 0 0 1 2-2.2z"/></g>',
  clock: '<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="8.4"/><path d="M12 7.4V12l3.2 2"/></g>',
  pin: '<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21c0 0 6.6-6 6.6-11A6.6 6.6 0 0 0 5.4 10c0 5 6.6 11 6.6 11z"/><circle cx="12" cy="10" r="2.4"/></g>',
  mail: '<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5.4" width="18" height="13.2" rx="2.4"/><path d="M3.8 7.2 12 13l8.2-5.8"/></g>',
  truck: '<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2.8 6.6h10.4v9.8H2.8z"/><path d="M13.2 9.8h4l3 3v3.6h-7z"/><circle cx="7" cy="18.4" r="1.6"/><circle cx="16.6" cy="18.4" r="1.6"/></g>',
  tools: '<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M14.2 6.2a3.6 3.6 0 0 1 4.9-3.3l-2.6 2.6 1.3 1.3 2.6-2.6a3.6 3.6 0 0 1-4.6 4.9L5.4 19.5a1.6 1.6 0 0 1-2.3-2.3z"/></g>',
  shield: '<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.2l7.2 2.9v6c0 4.3-2.9 7.7-7.2 9.2-4.3-1.5-7.2-4.9-7.2-9.2v-6z"/><path d="M9 12.4l2.3 2.3 4-4.3"/></g>',
  ruler: '<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3.2 14.8h17.6V9.2H3.2z"/><path d="M7 9.2v2.3M11 9.2v3.4M15 9.2v2.3M19 9.2v3.4"/></g>',
  drawer: '<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="2.6" y="3.4" width="18.8" height="7.6" rx="2.2"/><rect x="2.6" y="13" width="18.8" height="7.6" rx="2.2"/><path d="M8.8 7.2h6.4M8.8 16.8h6.4"/></g>',
  plank: '<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M3 6.5h18M3 12h18M3 17.5h18"/><path d="M7.5 4.2v4.6M15 9.7v4.6M10 15.2v4.6"/></g>',
  mass: '<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3.2" y="6" width="17.6" height="12" rx="2"/><path d="M8.6 7.6v8.8M15.4 7.6v8.8"/></g>',
  drop: '<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.4c0 0 6 6.5 6 10.3a6 6 0 0 1-12 0c0-3.8 6-10.3 6-10.3z"/><path d="M5.6 19.6 18.4 8.4"/></g>',
  sun: '<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.2v2.4M12 19.4v2.4M2.2 12h2.4M19.4 12h2.4M4.9 4.9l1.7 1.7M17.4 17.4l1.7 1.7M19.1 4.9l-1.7 1.7M6.6 17.4l-1.7 1.7"/></g>',
  check: '<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.6"/><path d="M8.2 12.4l2.6 2.6 5-5.4"/></g>',
  box: '<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M3.4 7.6 12 3.4l8.6 4.2v8.8L12 20.6l-8.6-4.2z"/><path d="M3.4 7.6 12 11.8l8.6-4.2M12 11.8v8.8"/></g>',
  bed: '<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2.8 18.6V8.4"/><path d="M2.8 12.6h16.4a2 2 0 0 1 2 2v4"/><path d="M2.8 18.6h18.4"/><path d="M6.6 12.6v-1.8a1.6 1.6 0 0 1 1.6-1.6h3.4a1.6 1.6 0 0 1 1.6 1.6v1.8"/></g>',
  sofa: '<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4.6 11.4V8.8a2 2 0 0 1 2-2h10.8a2 2 0 0 1 2 2v2.6"/><rect x="2.6" y="11.4" width="18.8" height="5.2" rx="2"/><path d="M5.4 16.6v1.8M18.6 16.6v1.8"/></g>',
  desk: '<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2.6 9h18.8M4.4 9v10.4M19.6 9v10.4"/><rect x="10.4" y="9" width="5.2" height="4.4" rx="1.2"/></g>',
  corner: '<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4.4 20V6.2l15.2 4.6V20"/><path d="M4.4 13.2h15.2M4.4 6.2l3.2 3"/></g>',
  star: '<path d="M12 3.4l2.5 5.4 5.9.7-4.4 4 1.2 5.8L12 16.5l-5.2 2.8 1.2-5.8-4.4-4 5.9-.7z" fill="currentColor" stroke="none"/>',
  plus: '<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5.4v13.2M5.4 12h13.2"/></g>',
  arrow: '<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4.4 12h14.4M13.4 6.6 18.8 12l-5.4 5.4"/></g>',
  close: '<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6.4 6.4l11.2 11.2M17.6 6.4 6.4 17.6"/></g>',
  menu: '<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></g>',
  gift: '<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3.4" y="9.6" width="17.2" height="10.8" rx="2"/><path d="M3.4 13.6h17.2M12 9.6v10.8"/><path d="M12 9.6S10.6 4 8.2 4a2.1 2.1 0 0 0 0 5.6zM12 9.6S13.4 4 15.8 4a2.1 2.1 0 0 1 0 5.6z"/></g>',
  spark: '<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.4l1.8 5.2 5.2 1.8-5.2 1.8L12 17.4l-1.8-5.2L5 10.4l5.2-1.8z"/><path d="M18.4 16.4l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/></g>',
  image: '<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3.2" y="4.6" width="17.6" height="14.8" rx="2.4"/><path d="M3.6 16.2 9 11.4l4 3.4 3-2.6 4.4 4"/><circle cx="8.6" cy="9" r="1.4"/></g>',
  leaf: '<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4.6 19.4c0-7 4.8-12 14.8-12 0 9-5 13.4-11.6 13.4a5.4 5.4 0 0 1-3.2-1.4z"/><path d="M8.4 15.6 15 9"/></g>',
  quote: '<path d="M9.4 5.6C6.2 7 4.4 9.6 4.4 13.2c0 3 1.6 5.2 4 5.2 1.9 0 3.3-1.4 3.3-3.3 0-1.8-1.3-3.1-3-3.1-.3 0-.6 0-.8.1.3-1.9 1.5-3.4 3.4-4.4zM19.4 5.6c-3.2 1.4-5 4-5 7.6 0 3 1.6 5.2 4 5.2 1.9 0 3.3-1.4 3.3-3.3 0-1.8-1.3-3.1-3-3.1-.3 0-.6 0-.8.1.3-1.9 1.5-3.4 3.4-4.4z" fill="currentColor" stroke="none"/>'
};

const sprite = () =>
  '<svg class="sprite" aria-hidden="true" style="display:none" xmlns="http://www.w3.org/2000/svg">' +
  Object.entries(ICONS)
    .map(([id, body]) => `<symbol id="i-${id}" viewBox="0 0 24 24">${body}</symbol>`)
    .join('') +
  '</svg>';

const icon = (name, cls = 'ic') => `<svg class="${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`;

/* ------------------------------------------------------------- каркас html */
const NAV = [
  ['catalog.html', 'Каталог', 'catalog'],
  ...Object.values(COLLECTIONS).map((c) => [c.slug, `«${c.name}»`, c.key]),
  ['shkafy-kupe.html', 'Шкафы-купе', 'kupe'],
  ['uglovaya-mebel.html', 'Угловая мебель', 'ugol'],
  ['delivery.html', 'Доставка', 'delivery'],
  ['stati.html', 'Статьи', 'articles'],
  ['about.html', 'О салоне', 'about'],
  ['contacts.html', 'Контакты', 'contacts']
];

/* ------------------------------------------------------------------- SEO */
/* Экранирование текста для атрибутов и JSON-LD. */
const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/* Абсолютный адрес картинки для превью в соцсетях. */
const absUrl = (u) => (/^https?:/.test(u) ? u : `${SITE_URL}/${String(u).replace(/^\//, '').split('?')[0]}`);
const OG_DEFAULT = `${SITE_URL}/assets/img/og-default.jpg`;
const ogImage = (img) => (img ? absUrl(img) : OG_DEFAULT);
const canonicalUrl = (p = '') => `${SITE_URL}/${p}`;
/* Обёртка микроразметки Schema.org. */
const ld = (...objs) =>
  objs.filter(Boolean).map((o) => `<script type="application/ld+json">${JSON.stringify(o)}</script>`).join('\n');

/* Отзывы покупателей — бегут строкой на главной и питают рейтинг магазина. */
const HOME_REVIEWS = [
  ['Анна К.', 'Санкт-Петербург, Приморский район', 'Брали стол и витрину «Берген». Дерево живое, шпон настоящий — на фото в интернете выглядит хуже, чем вживую. Собрали за час и забрали всю упаковку.', 'А'],
  ['Дмитрий и Ольга', 'Ленинградская область, Всеволожск', 'Спальня целиком из «Сильвии»: кровать, комод, две тумбы. Подъёмный механизм тихий, ящики закрываются сами. Цвет молочный дуб — как в каталоге.', 'Д'],
  ['Марина В.', 'Санкт-Петербург, Комендантский', 'Консультант подобрал шкаф под нишу 180 см, хотя я была уверена, что ничего не влезет. Доставили в срок, нареканий ноль.', 'М'],
  ['Игорь С.', 'Санкт-Петербург, Выборгский район', 'Заказывали шкаф-витрину «Флоренция» в белом ясне. Лепнина, латунные ручки, стекло с фаской — вживую дороже, чем на картинке. Сборщики выровняли двери идеально.', 'И'],
  ['Елена и Сергей', 'Ленинградская область, Мурино', 'Кровать «Флоренция» с двумя прикроватными тумбами в вишне. Дерево тёплое, без «пластика», оттенок совпал с образцом. Привезли на пятый этаж и собрали за полтора часа.', 'Е'],
  ['Ольга П.', 'Санкт-Петербург, Приморский район', 'Взяли комод «Космо» — матовый, без единой щели, ящики с доводчиками. В маленькую спальню встал как влитой, никто не верит, что это не на заказ.', 'О'],
  ['Наталья Д.', 'Санкт-Петербург, Невский район', 'Библиотека и письменный стол «Флоренция» в кабинет. Полки глубокие, всё по размерам. Помогли с расстановкой по плану комнаты, ошибиться с габаритами не дали.', 'Н'],
  ['Павел и Мария', 'Санкт-Петербург, Московский район', 'Гостиная из «Бергена» в отделке латте: стенка, витрина, журнальный стол. Цвет тёплый, не рыжий, под наш паркет подошёл. Доставка в день, как и обещали.', 'П'],
  ['Ирина Ж.', 'Ленинградская область, Кудрово', 'Трюмо-зеркало «Сильвия» — рама латунная, стекло чистое, ничего не искажает. Мелочь, а спальню сразу собрала. В шоуруме дали сравнить оттенки, спасибо за терпение.', 'И'],
  ['Виктор А.', 'Санкт-Петербург, Калининский район', 'Витрина «Космо» в гостиную: стеклянные двери, подсветка, аккуратные стыки. Посуда и бокалы наконец на виду, а не по шкафам. Собрали быстро, мусор увезли.', 'В'],
  ['Светлана и Андрей', 'Санкт-Петербург, Петроградский район', 'Спальня целиком «Флоренция»: кровать, два комода, зеркало. Парадно и при этом не тяжело. Консультант заранее сверил все габариты, чтобы ничего не упиралось в откос.', 'С'],
  ['Роман Т.', 'Санкт-Петербург, Красносельский район', 'Прикроватные тумбы «Сильвия» в орехе Милано — точёные ножки, мягко закрываются. Взяли две, потом докупили третью к кровати. Цена как на фабрике, без накрутки.', 'Р'],
  ['Юлия Б.', 'Ленинградская область, Всеволожский район', 'Гардеробный шкаф «Берген» на всю стену. Внутри всё продумано: штанги, полки, ящики под мелочь. Замерщик приехал сам, ошибиться с размером не дал.', 'Ю']
];

/* Карточка организации (магазин мебели) + сайт — на всех страницах. */
const siteLd = () => ({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': ['FurnitureStore', 'LocalBusiness'],
      '@id': `${SITE_URL}/#store`,
      name: 'МРУМ — мебельный салон',
      legalName: 'ООО «МЕБЕЛЬРУМ»',
      alternateName: 'МРУМ',
      description:
        'Мебельный салон МРУМ в Санкт-Петербурге — официальный представитель мебельной фабрики «Свобода»: ' +
        'мебель из массива и шпона коллекций «Берген», «Сильвия», «Флоренция» и «Космо». Доставка, сборка, гарантия 18 месяцев.',
      url: `${SITE_URL}/`,
      telephone: SITE.phoneHref,
      email: SITE.email,
      image: OG_DEFAULT,
      logo: `${SITE_URL}/assets/img/logo-mark.png`,
      priceRange: '₽₽',
      currenciesAccepted: 'RUB',
      paymentAccepted: 'Наличные, банковская карта, безналичный расчёт',
      hasMap: SITE.mapUrl,
      sameAs: [SITE.mapUrl],
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: '5',
        bestRating: '5',
        worstRating: '1',
        reviewCount: HOME_REVIEWS.length
      },
      review: HOME_REVIEWS.slice(0, 5).map(([name, city, text]) => ({
        '@type': 'Review',
        author: { '@type': 'Person', name },
        reviewRating: { '@type': 'Rating', ratingValue: '5', bestRating: '5' },
        reviewBody: text
      })),
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Комендантский проспект, д. 4, корп. 2, ТЦ «Круиз», 2 этаж, секция 212',
        addressLocality: 'Санкт-Петербург',
        addressRegion: 'Санкт-Петербург',
        addressCountry: 'RU'
      },
      geo: { '@type': 'GeoCoordinates', latitude: 60.002103, longitude: 30.2661 },
      openingHoursSpecification: [{
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
        opens: '11:00',
        closes: '19:00'
      }],
      contactPoint: {
        '@type': 'ContactPoint',
        telephone: SITE.phoneHref,
        email: SITE.email,
        contactType: 'customer service',
        availableLanguage: ['ru-RU'],
        areaServed: 'RU'
      },
      areaServed: ['Санкт-Петербург', 'Ленинградская область']
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      url: `${SITE_URL}/`,
      name: 'МРУМ — мебель из массива и шпона',
      inLanguage: 'ru-RU',
      publisher: { '@id': `${SITE_URL}/#store` }
    }
  ]
});

/* Хлебные крошки для поисковика (совпадают с visable-навигацией). */
const crumbLd = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([href, label], i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: label,
    item: href === 'index.html' ? `${SITE_URL}/` : `${SITE_URL}/${href}`
  }))
});

/* Яндекс.Метрика — счётчик сайта mrympf.ru (id 116450620). */
const METRIKA_ID = '116450620';
const metrika = () => `<!-- Yandex.Metrika counter -->
<script type="text/javascript">
(function(m,e,t,r,i,k,a){m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};m[i].l=1*new Date();for(var j=0;j<document.scripts.length;j++){if(document.scripts[j].src===r){return;}}k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)})(window,document,'script','https://mc.yandex.ru/metrika/tag.js?id=${METRIKA_ID}','ym');
ym(${METRIKA_ID},'init',{ssr:true,webvisor:true,clickmap:true,ecommerce:"dataLayer",referrer:document.referrer,url:location.href,accurateTrackBounce:true,trackLinks:true});
</script>
<noscript><div><img src="https://mc.yandex.ru/watch/${METRIKA_ID}" style="position:absolute; left:-9999px;" alt=""></div></noscript>
<!-- /Yandex.Metrika counter -->`;

const head = ({ title, description, path: pg = '', ogType = 'website', image, jsonld, robots }) => `<!doctype html>
<html lang="ru" class="no-js">
<head>
<meta charset="utf-8">
<script>document.documentElement.className=document.documentElement.className.replace('no-js','js')</script>
${metrika()}
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonicalUrl(pg)}">
<meta name="robots" content="${robots || 'index,follow'}">
<meta name="theme-color" content="#171411">
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="МРУМ">
<meta property="og:locale" content="ru_RU">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${canonicalUrl(pg)}">
<meta property="og:image" content="${ogImage(image)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${ogImage(image)}">
<link rel="stylesheet" href="assets/css/fonts.css">
<link rel="stylesheet" href="assets/css/style.css?v=20261231k">
<link rel="icon" type="image/x-icon" href="favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="assets/img/favicon-32x32.png">
<link rel="icon" type="image/png" sizes="192x192" href="assets/img/favicon-192x192.png">
<link rel="apple-touch-icon" sizes="180x180" href="assets/img/apple-touch-icon.png">
<link rel="manifest" href="site.webmanifest">
<meta name="theme-color" content="#7a5c3e">
${ld(siteLd())}
${jsonld || ''}`;

const topbar = () => `<div class="topbar">
  <div class="wrap topbar__in">
    <ul class="topbar__list">
      <li>${icon('truck')}Доставка по Санкт-Петербургу и области</li>
      <li>${icon('tools')}Сборка мебели — в день доставки</li>
      <li>${icon('shield')}Гарантия ${SITE.warranty} и сервис салона</li>
    </ul>
    <div class="topbar__contacts">
      <a class="topbar__mail" href="mailto:${SITE.email}">${icon('mail')}${SITE.email}</a>
      <a href="tel:${SITE.phoneHref}">${SITE.phone}</a>
    </div>
  </div>
</div>`;

/* Праздничная полоса-анонс акции в самом верху сайта. */
const promoBar = () => !promoOn() ? '' : `<div class="promo" role="region" aria-label="Акция: ${PROMO.title}">
  <div class="wrap promo__in">
    <p class="promo__text">${PROMO.title} <b>−${PROMO.percent}%</b> на всю мебель в каталоге</p>
    <a class="promo__cta" href="catalog.html">Смотреть каталог ${icon('arrow')}</a>
  </div>
</div>`;

const header = (current) => `<header class="header">
  <div class="wrap header__in">
    <a class="logo" href="index.html" aria-label="${SITE.name} — на главную">
      <img class="logo__img" src="assets/img/logo-mark.png" alt="" width="48" height="48">
      <span class="logo__text">
        <span class="logo__name">МРУМ</span>
        <span class="logo__tag">${SITE.tagline}</span>
      </span>
    </a>
    <nav class="nav" id="nav" aria-label="Разделы сайта">
      ${NAV.map(([href, label, key]) =>
        `<a href="${href}"${key === current ? ' aria-current="page"' : ''}>${label}</a>`).join('\n      ')}
    </nav>
    <div class="header__actions">
      <div class="header__contacts">
        <a class="header__phone" href="tel:${SITE.phoneHref}">${SITE.phone}<span>${SITE.hours}</span></a>
        <a class="header__email" href="mailto:${SITE.email}">${SITE.email}</a>
        <span class="header__addr">${SITE.addressShort}</span>
      </div>
      <button class="cart-btn" id="cartBtn" type="button" aria-label="Корзина">
        ${icon('cart')}<span class="cart-btn__label">Корзина</span>
        <span class="cart-btn__count" id="cartCount">0</span>
      </button>
      <button class="burger" id="burger" type="button" aria-label="Меню" aria-expanded="false">${icon('menu')}</button>
    </div>
  </div>
</header>`;

const footer = () => `<footer class="footer">
  <div class="wrap">
    <div class="footer__grid">
      <div>
        <div class="logo">
          <img class="logo__img" src="assets/img/logo-mark.png" alt="" width="52" height="52">
          <span class="logo__text">
            <span class="logo__name">МРУМ</span>
            <span class="logo__tag">${SITE.tagline}</span>
          </span>
        </div>
        <p>Мебельный салон в Санкт-Петербурге: мебель из массива и шпона <a href="https://svobodarybinsk.ru/" target="_blank" rel="noopener">фабрики «Свобода»</a> (Рыбинск, с 1910 года). МРУМ — официальный представитель фабрики. Спальни, гостиные, шкафы и прихожие показываем в шоуруме, привозим и собираем сами.</p>
      </div>
      <div>
        <h4>Каталог</h4>
        <ul>
          <li><a href="catalog.html">Вся мебель</a></li>
          ${Object.entries(CATEGORIES).map(([k, v]) => `<li><a href="catalog.html?cat=${k}">${v}</a></li>`).join('\n          ')}
        </ul>
      </div>
      <div>
        <h4>Салон</h4>
        <ul>
          ${Object.values(COLLECTIONS).map((c) => `<li><a href="${c.slug}">Коллекция «${c.name}»</a></li>`).join('\n          ')}
          <li><a href="shkafy-kupe.html">Шкафы-купе «Сильвия»</a></li>
          <li><a href="uglovaya-mebel.html">Угловая мебель</a></li>
          <li><a href="delivery.html">Доставка и сборка</a></li>
          <li><a href="stati.html">Статьи о мебели</a></li>
          <li><a href="about.html#factory">О фабрике «Свобода»</a></li>
          <li><a href="https://svobodarybinsk.ru/" target="_blank" rel="noopener">Сайт фабрики «Свобода»</a></li>
          <li><a href="about.html">О салоне</a></li>
          <li><a href="contacts.html">Контакты и шоурум</a></li>
        </ul>
      </div>
      <div>
        <h4>Контакты</h4>
        <ul class="footer__contacts">
          <li>${icon('phone')}<a href="tel:${SITE.phoneHref}">${SITE.phone}</a></li>
          <li>${icon('mail')}<a href="mailto:${SITE.email}">${SITE.email}</a></li>
          <li>${icon('pin')}<span>${SITE.address}</span></li>
          <li>${icon('clock')}<span>${SITE.hours}</span></li>
        </ul>
      </div>
    </div>
    <div class="footer__bottom">
      <span>© ${new Date().getFullYear()} ${SITE.legal}. Официальный представитель мебельной фабрики «Свобода» (Рыбинск, с 1910 года). Цены на сайте не являются публичной офертой.</span>
      <span>Фото мебели — визуализация коллекций. Реальные оттенки дерева могут отличаться.</span>
    </div>
  </div>
</footer>`;

const cartDrawer = () => `<div class="cart-overlay" id="cartOverlay"></div>
<aside class="cart" id="cart" aria-label="Корзина" aria-hidden="true">
  <div class="cart__head">
    <h2>Корзина</h2>
    <button class="cart__close" id="cartClose" type="button" aria-label="Закрыть корзину">${icon('close')}</button>
  </div>
  <div class="cart__body" id="cartBody"></div>
  <div class="cart__foot" id="cartFoot" hidden></div>
</aside>
<div class="toast" id="toast" role="status" aria-live="polite">${icon('check')}<span id="toastText"></span></div>`;

const scripts = () => `<script src="assets/js/products.js?v=20261231f"></script>
<script src="assets/js/site.js?v=20261231g"></script>`;

const page = ({ title, description, current, body, path: pg, ogType, image, jsonld, robots }) => `${head({ title, description, path: pg, ogType, image, jsonld, robots })}
<body>
${sprite()}
<canvas class="snow" id="snow" aria-hidden="true"></canvas>
<a class="skip-link" href="#main">Перейти к содержанию</a>
${promoBar()}
${topbar()}
${header(current)}
<main id="main">
${body}
</main>
${footer()}
${cartDrawer()}
${scripts()}
</body>
</html>
`;

/* ------------------------------------------------------------ карточка товара */
const productCard = (p, plain) => {
  const c = collectionOf(p);
  const pr = priceOf(p);
  const fin = finishesOf(p);
  return `<article class="p-card${plain ? '' : ' reveal'}" data-collection="${p.collection}" data-category="${p.category}" data-price="${pr.now}">
  <a class="p-card__media" href="${productUrl(p)}">
    <img src="${p.images[0].src}" alt="${p.images[0].alt}" loading="lazy">
    ${p.badge ? `<span class="p-tag">${p.badge}</span>` : ''}
    ${pr.off ? `<span class="p-tag p-tag--soft" style="left:auto;right:14px">−${pr.off}%</span>` : ''}
  </a>
  <div class="p-card__body">
    <div class="p-card__coll">Коллекция ${c.name}</div>
    <h3 class="p-card__title"><a href="${productUrl(p)}">${p.title}</a></h3>
    <div class="p-card__specs">
      <span class="p-chip">${p.color}</span>
      ${/\d/.test(p.dims) ? `<span class="p-chip">${p.dims.split(' мм')[0]} мм</span>` : ''}
      <span class="p-chip">Арт. ${p.art}</span>
      ${fin && fin.list.length > 1 ? `<span class="p-chip p-chip--fin">${icon('spark')}${finishCountLabel(fin.list.length)}</span>` : ''}
    </div>
    <div class="p-card__foot">
      <div class="price">
        <b>${money(pr.now)}</b>
        ${pr.was ? `<s>${money(pr.was)}</s>` : '<span>Цена фабрики</span>'}
      </div>
      <button class="btn btn--brass btn--sm add-to-cart" type="button" data-id="${p.id}">В корзину</button>
    </div>
  </div>
</article>`;
};

/* --------------------------------------------------- бегущая строка (главная) */
/* Карточка для «полоски»: без анимации появления и без задержек. */
const marqueeCard = (p) => productCard(p, true);

/* Собирает бегущую строку из всех товаров каталога в двух копиях:
   вторая копия — невидимая для поисковиков и скринридеров, нужна для
   бесшовного цикла (CSS-анимация сдвигает строку на -50%). */
const showcaseMarquee = () => {
  const group = (hidden) =>
    `<div class="marquee__group"${hidden ? ' aria-hidden="true"' : ''}>${PRODUCTS.map(marqueeCard).join('\n          ')}</div>`;
  return `<div class="marquee" data-marquee data-marquee-speed="35" role="region" aria-label="Витрина каталога — мебель всех коллекций">
      <div class="marquee__track" data-marquee-track>
        ${group(false)}
        ${group(true)}
      </div>
    </div>`;
};

/* Фото героя: плавно меняются по коллекциям, интервал задаёт site.js. */
const HERO_ORDER = ['sylvia', 'bergen', 'cosmo', 'florence'];
const heroSlides = () =>
  HERO_ORDER.map((key, i) => {
    const c = COLLECTIONS[key];
    if (!c) return '';
    return `<img class="hero__slide${i === 0 ? ' is-on' : ''}" src="${c.hero}" alt="${c.heroAlt}">`;
  }).filter(Boolean).join('\n    ');

const crumbs = (items) => `<nav class="crumbs" aria-label="Хлебные крошки">
  ${items.map((it, i) => (i === items.length - 1
    ? `<b>${it[1]}</b>`
    : `<a href="${it[0]}">${it[1]}</a><span>/</span>`)).join('\n  ')}
</nav>`;

const consultForm = (heading = 'Подберём мебель под ваш интерьер') => `<section class="section">
  <div class="wrap">
    <div class="consult reveal">
      <div>
        <span class="kicker">Консультация дизайнера</span>
        <h2 style="margin-top:16px">${heading}</h2>
        <p class="lead" style="margin-top:14px">Ответим на вопросы, посчитаем стоимость с доставкой и сборкой, подскажем, что встанет в вашу комнату. Консультация бесплатная, без навязывания.</p>
        <ul class="pdp__ticks" style="margin-top:26px">
          <li>${icon('check')}<span>Расскажем, чем отличаются коллекции «Берген», «Сильвия», «Флоренция» и «Космо»</span></li>
          <li>${icon('check')}<span>Поможем с размерами и сочетанием предметов</span></li>
          <li>${icon('check')}<span>Забронируем мебель в шоуруме до вашего визита</span></li>
        </ul>
      </div>
      <form class="form js-form" novalidate>
        <div class="field">
          <label for="cf-name">Как к вам обращаться</label>
          <input class="input" id="cf-name" name="name" type="text" placeholder="Например, Анна" required>
          <span class="form__err">Укажите имя — так удобнее в разговоре</span>
        </div>
        <div class="field">
          <label for="cf-phone">Телефон</label>
          <input class="input" id="cf-phone" name="phone" type="tel" placeholder="+7 (___) ___-__-__" required>
          <span class="form__err">Нужен телефон, чтобы перезвонить</span>
        </div>
        <div class="field">
          <label for="cf-msg">Что вас интересует</label>
          <textarea class="input" id="cf-msg" name="message" placeholder="Например: нужен комод и тумбы в спальню 14 м²"></textarea>
        </div>
        <label class="check"><input type="checkbox" checked> <span>Согласен на обработку персональных данных</span></label>
        <button class="btn btn--brass btn--wide" type="submit">Записаться на консультацию</button>
        <div class="form__ok">Спасибо! Мы позвоним в течение рабочего дня. Если нужно быстрее — ${SITE.phone}.</div>
      </form>
    </div>
  </div>
</section>`;

/* ------------------------------------------------------- карточки коллекций */
const collCard = (c) => {
  const items = PRODUCTS.filter((p) => p.collection === c.key);
  const lineup = lineupOf(c.key);
  const count = lineup ? lineup.length : items.length;
  const from = lineup ? Math.min(...lineup.map((p) => p.price)) : Math.min(...items.map((p) => p.price));
  return `<a class="coll reveal" href="${c.slug}">
    <img src="${c.hero}" alt="${c.heroAlt}">
    <span class="coll__veil"></span>
    <div class="coll__body">
      <div class="coll__style">${c.style}</div>
      <h3>Коллекция «${c.name}»</h3>
      <p>${c.lead}</p>
      <div class="coll__meta">
        <span>${countItems(count)} в каталоге</span>
        <span>Материалы: <b>${c.tags.slice(0, 3).join(', ')}</b></span>
      </div>
      <div class="coll__meta"><span>Цены — от <b>${money(promoPrice(from))}</b>${promoOn() ? ' со скидкой' : ''}</span></div>
      <span class="btn btn--light btn--sm">Смотреть коллекцию ${icon('arrow')}</span>
    </div>
  </a>`;
};

const collCardSoon = (c) => `<a class="coll coll--soon reveal" href="${c.slug}">
    <img src="${c.hero}" alt="${c.heroAlt}">
    <span class="coll__veil"></span>
    <span class="coll__badge">Под заказ</span>
    <div class="coll__body">
      <div class="coll__style">${c.style}</div>
      <h3>Коллекция «${c.name}»</h3>
      <p>${c.lead}</p>
      <div class="coll__meta">
        <span>Материалы: <b>${c.tags.slice(0, 3).join(', ')}</b></span>
      </div>
      <div class="coll__meta"><span>Фото и цены — по запросу</span></div>
      <span class="btn btn--light btn--sm">Заказать и узнать цены ${icon('arrow')}</span>
    </div>
  </a>`;

/* ------------------------------------------------------- галерея коллекции */
const collGallery = (c) => {
  if (!c.gallery || !c.gallery.length) return '';
  return `
  <div class="section-head" style="margin-top:8px">
    <div>
      <span class="kicker">В интерьере</span>
      <h2 style="margin-top:16px">Фотографии коллекции «${c.name}»</h2>
    </div>
  </div>
  <div class="coll-gallery reveal" style="margin-bottom:56px">
    ${c.gallery.map((g) => `<figure${g.wide ? ' class="coll-gallery__wide"' : ''}>
      <img src="${g.src}" alt="${g.alt}" loading="lazy">
      <figcaption>${g.cap}</figcaption>
    </figure>`).join('\n    ')}
  </div>`;
};

/* ------------------------------------------------- линейка (карточки 800×800) */
const lineupGrid = (lineup) => `
  <div class="lineup reveal">
    ${lineup.map((l) => `<a class="lineup__item" href="${l.href}" aria-label="${l.alt}">
      <img src="${l.img}" alt="${l.alt}" loading="lazy">
      <span class="lineup__cta">Смотреть товар</span>
    </a>`).join('\n    ')}
  </div>`;

/* -------------------------------------------------------------------- главная */
const homePage = () => {
  const feature = (ic, title, text) => `<div class="feature reveal">
    ${icon(ic)}
    <h3>${title}</h3>
    <p>${text}</p>
  </div>`;

  const step = (title, text) => `<div class="step reveal">
    <h3>${title}</h3>
    <p>${text}</p>
  </div>`;

  const review = (name, city, text, initial, plain) => `<div class="review${plain ? '' : ' reveal'}">
    <div class="review__stars">${icon('star')}${icon('star')}${icon('star')}${icon('star')}${icon('star')}</div>
    <p>«${text}»</p>
    <div class="review__who">
      <span class="review__ava">${initial}</span>
      <span><b>${name}</b><span>${city}</span></span>
    </div>
  </div>`;

  /* Отзывы покупателей — см. HOME_REVIEWS на уровне модуля. */

  return page({
    title: 'МРУМ — мебель из массива и шпона: четыре коллекции фабрики',
    description:
      'Мебельный салон МРУМ в Санкт-Петербурге — официальный представитель фабрики «Свобода»: мебель из массива и шпона четырёх коллекций — «Берген», «Сильвия», «Флоренция» и «Космо». Столы, шкафы-витрины, комоды, кровати и тумбы. Доставка, сборка и гарантия 18 месяцев.',
    current: 'home',
    path: '',
    jsonld: ld(faqLd(HOME_FAQ)),
    body: `
<section class="hero" data-hero data-hero-interval="60000">
  <div class="hero__media">
    ${heroSlides()}
  </div>
  <div class="wrap hero__in">
    <span class="kicker">Мебельный салон в Санкт-Петербурге · ТЦ «Круиз»</span>
    <h1>Мебель премиум-класса <em>из массива и шпона</em></h1>
    <p class="lead">Четыре коллекции фабрики: тёплый американский «Берген» и светлая «Сильвия» представлены в зале, современный «Космо» и итальянскую «Флоренцию» привозим под заказ. Показываем мебель вживую в шоуруме, привозим и собираем в день доставки.</p>
    <div class="hero__actions">
      <a class="btn btn--brass" href="catalog.html">Смотреть каталог ${icon('arrow')}</a>
      <a class="btn btn--light" href="collection-sylvia.html">Коллекция «Сильвия»</a>
    </div>
    <div class="hero__stats">
      <div class="hero__stat"><b>4</b><span>коллекции фабрики — в зале и под заказ</span></div>
      <div class="hero__stat"><b>${PRODUCTS.length}</b><span>моделей в каталоге</span></div>
      <div class="hero__stat"><b>18</b><span>месяцев гарантии на мебель</span></div>
    </div>
  </div>
</section>

<section class="section" id="collections">
  <div class="wrap">
    <div class="section-head">
      <div>
        <span class="kicker">Коллекции</span>
        <h2 style="margin-top:16px">Коллекции — одна планка качества</h2>
        <p class="lead">Мебель фабрики «Свобода» в четырёх коллекциях: американский «Берген» и неоклассика «Сильвия» стоят в зале, современный «Космо» и итальянская «Флоренция» — под заказ. Работаем только с натуральным деревом и премиальной фурнитурой — остальное подскажем.</p>
      </div>
      <a class="link-more" href="catalog.html">Все предметы каталога ${icon('arrow')}</a>
    </div>
    <div class="collections">
      ${Object.values(COLLECTIONS).map((c) => (c.soon ? collCardSoon(c) : collCard(c))).join('\n      ')}
    </div>
  </div>
</section>

<section class="section section--ink section--photo" id="factory" style="background:linear-gradient(180deg,rgba(20,17,14,.82),rgba(20,17,14,.64)),url('assets/img/coll/bergen-living-latte.jpg') center/cover no-repeat">
  <div class="wrap">
    <div class="section-head">
      <div>
        <span class="kicker">Официальный представитель</span>
        <h2 style="margin-top:16px">МРУМ представляет фабрику «Свобода»</h2>
        <p class="lead">Мы не перекупщики и не посредники между вами и производством: МРУМ — официальный представитель мебельной фабрики «Свобода» из Рыбинска. Поэтому вся мебель у нас по цене фабрики, а за качество и сервис отвечаем напрямую.</p>
      </div>
      <a class="btn btn--light" href="about.html#factory">О фабрике ${icon('arrow')}</a>
    </div>
    <div class="features">
      ${feature('star', 'С 1910 года', 'Мебельная фабрика «Свобода» выпускает интерьерную мебель в Рыбинске больше века — это одна из старейших мебельных фабрик России.')}
      ${feature('box', 'Более 800 предметов', 'В ассортименте фабрики — мебель, межкомнатные двери и готовые интерьерные решения для спален, гостиных, прихожих и кабинетов.')}
      ${feature('leaf', 'Дуб, ясень, вишня', 'Мебель делают из ценных пород древесины: шпон и массив вместо плёнки и ДСП «под дерево».')}
      ${feature('spark', 'Европейские стандарты', 'Производство по итальянским стандартам на оборудовании ведущих европейских брендов, включая Holzma и Giardina.')}
    </div>
  </div>
</section>

<section class="section section--cream">
  <div class="wrap">
    <div class="section-head">
      <div>
        <span class="kicker">Каталог</span>
        <h2 style="margin-top:16px">Что стоит посмотреть в шоуруме</h2>
        <p class="lead">Живая витрина: предметы коллекций «Берген», «Сильвия», «Флоренция» и «Космо» — в одном потоке. Наведите, чтобы остановить, и откройте карточку.</p>
      </div>
      <a class="link-more" href="catalog.html">Весь каталог ${icon('arrow')}</a>
    </div>
    ${showcaseMarquee()}
  </div>
</section>

<section class="section">
  <div class="wrap">
    <div class="section-head">
      <div>
        <span class="kicker">Почему МРУМ</span>
        <h2 style="margin-top:16px">Мебель, которую не придётся менять</h2>
        <p class="lead">Мы продаём то, что стоит в наших собственных домах: дерево вместо плёнки, доводчики вместо стука и сервис вместо переписки с фабрикой.</p>
      </div>
    </div>
    <div class="features">
      ${feature('plank', 'Натуральный шпон и массив', 'Корпуса — щит со шпоном ясеня или дуба, ножки и каркасы — массив. Никакого «пластика под дерево».')}
      ${feature('shield', 'Премиальная фурнитура', 'Скрытые направляющие и петли с доводчиками, латунные ручки и крепёж, который не расшатывается.')}
      ${feature('truck', 'Доставка и сборка', 'Свои грузчики и сборщики: поднимаем на этаж, собираем и убираем упаковку в день доставки.')}
      ${feature('spark', 'Сервис и гарантия', `Гарантия ${SITE.warranty}, срок службы — от 10 до 20 лет, и уход за деревом по запросу.`)}
    </div>
  </div>
</section>

<section class="section section--tight">
  <div class="wrap">
    <div class="banner reveal">
      <span class="banner__veil"></span>
      <div>
        <span class="kicker">Шоурум МРУМ</span>
        <h2 style="margin-top:16px">Приходите посмотреть мебель вживую</h2>
        <p class="lead">В зале стоят стол и шкаф-витрина «Берген», комод, кровать, шкаф и тумба «Сильвия». Можно открыть ящики, потрогать шпон и сравнить оттенки дерева.</p>
        <ul class="banner__list">
          <li>${icon('pin')}<span>${SITE.address}</span></li>
          <li>${icon('clock')}<span>${SITE.hours} — без выходных</span></li>
          <li>${icon('gift')}<span>Скидка 5% при заказе в день визита</span></li>
        </ul>
      </div>
      <div class="banner__card">
        <h3>Записаться в шоурум</h3>
        <p>Забронируем удобное время, встретим кофе и подготовим образцы отделки.</p>
        <div class="row">${icon('phone')}<a href="tel:${SITE.phoneHref}">${SITE.phone}</a></div>
        <div class="row">${icon('mail')}<a href="mailto:${SITE.email}">${SITE.email}</a></div>
        <a class="btn btn--brass btn--wide" style="margin-top:22px" href="contacts.html">Выбрать время визита</a>
      </div>
    </div>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <div class="section-head">
      <div>
        <span class="kicker">Фото салона</span>
        <h2 style="margin-top:16px">Настоящий зал, а не картинки из каталога</h2>
        <p class="lead">Так выглядит салон МРУМ в ТЦ «Круиз»: мебель можно открыть, потрогать шпон и сравнить оттенки дерева рядом.</p>
      </div>
      <a class="link-more" href="about.html">Больше фото салона ${icon('arrow')}</a>
    </div>
    <div class="gallery-real">
      <figure class="gallery-real__wide reveal"><img src="assets/img/gallery/01-salon.jpg" alt="Салон МРУМ в ТЦ «Круиз»" loading="lazy"><figcaption>Салон МРУМ, ТЦ «Круиз», 2 этаж</figcaption></figure>
      <figure class="reveal"><img src="assets/img/gallery/04-gostinaya.jpg" alt="Гостиная из массива в салоне" loading="lazy"><figcaption>Гостиная</figcaption></figure>
      <figure class="reveal"><img src="assets/img/gallery/03-spalnya.jpg" alt="Спальня из массива в салоне" loading="lazy"><figcaption>Спальня</figcaption></figure>
      <figure class="gallery-real__wide reveal"><img src="assets/img/gallery/10-zal.jpg" alt="Общий вид торгового зала МРУМ" loading="lazy"><figcaption>Общий вид зала</figcaption></figure>
      <figure class="gallery-real__wide reveal"><img src="assets/img/gallery/12-vhod-svet.jpg" alt="Вход в салон МРУМ" loading="lazy"><figcaption>Вход в салон</figcaption></figure>
      <figure class="reveal"><img src="assets/img/gallery/02-salon-vitrina.jpg" alt="Витрины и шкафы в зале салона" loading="lazy"><figcaption>Витрины и шкафы</figcaption></figure>
      <figure class="reveal"><img src="assets/img/gallery/06-vitrina.jpg" alt="Шкаф-витрина из массива" loading="lazy"><figcaption>Витрина</figcaption></figure>
      <figure class="reveal"><img src="assets/img/gallery/22-spalnya-krovat.jpg" alt="Кровать с тумбами в салоне" loading="lazy"><figcaption>Спальня — кровать и тумбы</figcaption></figure>
      <figure class="reveal"><img src="assets/img/gallery/19-komod.jpg" alt="Комод с ящиками в салоне" loading="lazy"><figcaption>Комод</figcaption></figure>
      <figure class="reveal"><img src="assets/img/gallery/24-kuhnya-temnaya.jpg" alt="Кухонный гарнитур в салоне" loading="lazy"><figcaption>Кухня</figcaption></figure>
      <figure class="reveal"><img src="assets/img/gallery/20-tryumo.jpg" alt="Трюмо с зеркалом в салоне" loading="lazy"><figcaption>Трюмо с зеркалом</figcaption></figure>
      <figure class="reveal"><img src="assets/img/gallery/15-vitrina-uglovaya.jpg" alt="Угловая витрина-горка" loading="lazy"><figcaption>Угловая витрина</figcaption></figure>
      <figure class="reveal"><img src="assets/img/gallery/21-shkafy-vitriny.jpg" alt="Шкафы-витрины в салоне" loading="lazy"><figcaption>Шкафы-витрины</figcaption></figure>
    </div>
  </div>
</section>

<section class="section section--cream">
  <div class="wrap">
    <div class="section-head">
      <div>
        <span class="kicker">Как проходит покупка</span>
        <h2 style="margin-top:16px">Четыре шага от выбора до собранной мебели</h2>
      </div>
    </div>
    <div class="steps">
      ${step('Подбор', 'Приходите в шоурум или пишете нам: подбираем предметы под размеры комнаты и стиль.')}
      ${step('Расчёт', 'Считаем стоимость мебели с доставкой и сборкой, фиксируем цену и срок.')}
      ${step('Доставка', 'Своя машина и грузчики: поднимаем на этаж, заносим и распаковываем.')}
      ${step('Сборка', 'Собираем в день доставки, выравниваем, убираем упаковку и показываем уход за деревом.')}
    </div>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <div class="section-head">
      <div>
        <span class="kicker">Отзывы</span>
        <h2 style="margin-top:16px">Что говорят покупатели</h2>
        <p class="lead">Собрали отзывы клиентов из Санкт-Петербурга и области. Наведите курсор, чтобы остановить строку</p>
      </div>
    </div>
    <div class="marquee reviews-marquee" data-marquee data-marquee-speed="24" role="region" aria-label="Отзывы покупателей о мебели МРУМ">
      <div class="marquee__track" data-marquee-track>
        ${[false, true].map((hidden) => `<div class="marquee__group"${hidden ? ' aria-hidden="true"' : ''}>${HOME_REVIEWS.map((r) => review(r[0], r[1], r[2], r[3], true)).join('\n          ')}</div>`).join('\n        ')}
      </div>
    </div>
    <div class="reviews-cta reveal">
      <p>Если у вас уже стоит мебель из нашего салона — расскажите о ней на Яндекс.Картах. Спасибо, что выбираете МРУМ!</p>
      <a class="btn btn--brass" href="${SITE.reviewsUrl}" target="_blank" rel="noopener">${icon('star')}Оставить отзыв на Яндекс.Картах</a>
    </div>
  </div>
</section>

<section class="section section--tight" style="padding-top:0">
  <div class="wrap">
    <div class="section-head">
      <div>
        <span class="kicker">Полезное</span>
        <h2 style="margin-top:16px">Статьи о мебели из массива</h2>
        <p class="lead">Пишем по делу и из своего опыта работы с фабрикой «Свобода»: как выбрать шкаф, чем массив отличается от шпона, как собрать и ухаживать.</p>
      </div>
      <a class="link-more" href="stati.html">Все статьи ${icon('arrow')}</a>
    </div>
    <div class="marquee articles-marquee" data-marquee data-marquee-order="keep" data-marquee-speed="22" role="region" aria-label="Статьи о мебели из массива и шпона">
      <div class="marquee__track" data-marquee-track>
        ${[false, true].map((hidden) => `<div class="marquee__group"${hidden ? ' aria-hidden="true"' : ''}>${ARTICLES.slice(-12).reverse().map((a) => articleCard(a, true)).join('\n          ')}</div>`).join('\n        ')}
      </div>
    </div>
  </div>
</section>

${faqBlock(HOME_FAQ, 'Частые вопросы о покупке мебели')}

${consultForm()}
`
  });
};

/* -------------------------------------------------------------------- каталог */
const catalogPage = () => {
  const chips = (group, items) =>
    `<span class="filters__label">${group}</span>` +
    items.map(([val, label, active]) =>
      `<button class="chip${active ? ' is-active' : ''}" type="button" data-filter="${val}">${label}</button>`).join('\n    ');

  return page({
    title: 'Каталог мебели МРУМ — «Берген», «Сильвия», «Флоренция» и «Космо»',
    description:
      'Каталог премиальной мебели МРУМ: модели коллекции «Берген» в четырёх отделках — белый ясень, латте, медовый и тёмный, неоклассика «Сильвия», итальянская классика «Флоренция» и современный «Космо». Витрины, комоды, шкафы, шкафы-купе, кровати, столы, тумбы, полки и комплектующие к кровати. Цены, размеры и материалы от фабрики «Свобода».',
    current: 'catalog',
    path: 'catalog.html',
    jsonld: ld(crumbLd([['index.html', 'Главная'], ['catalog.html', 'Каталог']])),
    body: `
<div class="wrap">
  ${crumbs([['index.html', 'Главная'], ['catalog.html', 'Каталог']])}
  <div class="page-head">
    <span class="kicker">Каталог</span>
    <h1>Мебель МРУМ: каталог коллекций</h1>
    <p class="lead">${countItems(PRODUCTS.length)} из коллекций «Берген», «Сильвия», «Флоренция» и «Космо» — включая шкафы-купе, комплектующие к кроватям, полки и надстройки. Часть линеек стоит в зале салона — её можно посмотреть и потрогать, остальное привезём под заказ: выберите предмет, а размеры и отделку подберём под вашу комнату.</p>
    <div class="tags" style="margin-top:22px">
      ${promoOn() ? `<span class="tag tag--promo">${icon('gift')}Рождественская скидка −${PROMO.percent}%</span>` : ''}
      <span class="tag">Шпон ясеня и дуба</span>
      <span class="tag">Массив дерева</span>
      <span class="tag">Доводчики</span>
      <span class="tag">Акриловые ЛКМ</span>
      <span class="tag">Сборка в день доставки</span>
    </div>
  </div>
  <div class="filters">
    <div class="filters__group">
      <span class="filters__label">Коллекция</span>
      <button class="chip is-active" type="button" data-collection="all">Все</button>
      ${LIVE_COLLECTIONS.filter((c) => hasProducts(c.key)).map((c) =>
        `<button class="chip" type="button" data-collection="${c.key}">${c.name}</button>`).join('\n      ')}
    </div>
    <div class="filters__group">
      <span class="filters__label">Категория</span>
      <button class="chip is-active" type="button" data-category="all">Все</button>
      ${Object.entries(CATEGORIES).map(([k, v]) =>
        `<button class="chip" type="button" data-category="${k}">${v}</button>`).join('\n      ')}
    </div>
    <div class="filters__group">
      <label class="filters__label" for="sort">Сортировка</label>
      <select class="chip" id="sort" style="padding-right:34px">
        <option value="default">По порядку</option>
        <option value="asc">Сначала дешевле</option>
        <option value="desc">Сначала дороже</option>
      </select>
    </div>
  </div>
  <div class="count-note" id="countNote">Показано ${PRODUCTS.length} из ${PRODUCTS.length}</div>
  <div class="products" id="catalogGrid">
    ${PRODUCTS.map((p) => productCard(p)).join('\n    ')}
  </div>
  <div class="empty" id="empty">По этим фильтрам ничего не нашлось. <a class="link-more" href="contacts.html">Напишите нам</a> — поищем вместе.</div>
</div>

<section class="section section--tight" style="padding-top:0">
  <div class="wrap">
    <div class="section-head">
      <div>
        <span class="kicker">Разделы каталога</span>
        <h2 style="margin-top:16px">Шкафы-купе, угловая мебель и наполнение</h2>
        <p class="lead">К привычным категориям добавили то, что чаще всего докупают к гарнитуру: шкафы-купе «Сильвия», угловые шкафы, тумбы и витрины, витрины с подсветкой, полки, надстройки и наполнение шкафов.</p>
      </div>
      <a class="link-more" href="shkafy-kupe.html">Шкафы-купе ${icon('arrow')}</a>
    </div>
    <div class="district-links">
      <a class="district-link" href="shkafy-kupe.html">${icon('plank')}<span>Шкафы-купе «Сильвия» — 20 моделей</span>${icon('arrow')}</a>
      <a class="district-link" href="uglovaya-mebel.html">${icon('corner')}<span>Угловая мебель: шкафы, тумбы, витрины</span>${icon('arrow')}</a>
      <a class="district-link" href="catalog.html?cat=komplektuyushchie">${icon('bed')}<span>Комплектующие к кровати: рамы и контейнеры</span>${icon('arrow')}</a>
      <a class="district-link" href="catalog.html?cat=polki">${icon('drawer')}<span>Полки, надстройки и завершающие секции</span>${icon('arrow')}</a>
      <a class="district-link" href="catalog.html?cat=napolnenie">${icon('drawer')}<span>Наполнение шкафов: блоки ящиков, кассетницы</span>${icon('arrow')}</a>
    </div>
  </div>
</section>

${SOON_COLLECTIONS.length ? `<section class="section section--tight" style="padding-top:0">
  <div class="wrap">
    <div class="section-head">
      <div>
        <span class="kicker">Под заказ</span>
        <h2 style="margin-top:16px">Ещё коллекции фабрики</h2>
        <p class="lead">Эти коллекции привозим под заказ: состав, размеры и отделки подберём под вашу комнату.</p>
      </div>
    </div>
    <div class="collections">
      ${SOON_COLLECTIONS.map(collCardSoon).join('\n      ')}
    </div>
  </div>
</section>` : ''}

<section class="section section--tight" style="padding-top:0">
  <div class="wrap">
    <div class="section-head">
      <div>
        <span class="kicker">Полезно знать</span>
        <h2 style="margin-top:16px">Перед покупкой — почитайте</h2>
        <p class="lead">Короткие разборы из нашего опыта: как выбрать шкаф под свою стену, чем массив отличается от шпона и как ухаживать за деревом.</p>
      </div>
      <a class="link-more" href="stati.html">Все статьи ${icon('arrow')}</a>
    </div>
    <div class="posts">
      ${ARTICLES.slice(0, 3).map(articleCard).join('\n      ')}
    </div>
  </div>
</section>

${consultForm('Поможем собрать комплект из нескольких предметов')}
`
  });
};

/* ------------------------------------------------------------------ коллекция */
const collectionPage = (c) => {
  const items = PRODUCTS.filter((p) => p.collection === c.key);
  const lineup = lineupOf(c.key);
  const count = lineup ? lineup.length : items.length;
  const from = lineup ? Math.min(...lineup.map((p) => p.price)) : Math.min(...items.map((p) => p.price));
  const cards = [
    ['plank', 'Материалы', `${c.style}. Натуральные материалы: шпон и массив дерева, без плёночных «имитаций».`],
    ['tools', 'Фурнитура', 'Доводчики на ящиках и дверях, латунные ручки, надёжный крепёж и регулируемые опоры.'],
    ['drop', 'Уход', 'Достаточно сухой или слегка влажной ткани. Акриловое покрытие защищает дерево от воды, солнца и истирания.']
  ];

  /* «Характер коллекции» — свой текст для каждой коллекции. */
  const CHARACTER = {
    bergen: 'Спокойный американский стиль: тёплый медовый оттенок дерева, сдержанные фасады с филёнкой, чёрные металлические и латунные детали. Такая мебель хорошо живёт в интерьерах с историей и в обычных квартирах — она не спорит с ремонтом, а дополняет его.',
    sylvia: 'Стройная неоклассика: филёнчатые фасады, латунные ручки и наконечники ножек. Дерево — светлый ясень, орех Милано или тёмный орех на выбор. Коллекция закрывает всю квартиру: шкафы и витрины, комоды, кровати с прикроватными тумбами, обеденные и журнальные столы, зеркала и винотеку — предметы говорят на одном языке и легко дополняют друг друга.',
    cosmo: 'Современный минимализм: гладкие матовые фасады спокойного светло-серого оттенка, ровные линии и тёплое дерево в ножках и ручках. Коллекция закрывает спальню и гостиную: шкафы и витрины со стеклянными дверями, комоды, тумбы ТВ и прикроватные, кровати с мягким изголовьем, консольный стол, пуфы и круглое зеркало — предметы собраны в едином характере и легко дополняют друг друга.',
    florence: 'Итальянская классика: тёплый белый ясень или вишня, резные филёнчатые фасады, точёные карнизы и латунная фурнитура. Коллекция закрывает всю квартиру: шкафы и витрины с подсветкой, библиотеки и комоды, кровати с прикроватными тумбами, письменные столы, зеркала, консоль и тумбы для прихожей — предметы держат единый парадный характер и легко дополняют друг друга.',
  };
  const charText = CHARACTER[c.key] || CHARACTER.sylvia;

  /* SEO-текст под поисковые запросы — свой для каждой коллекции. */
  const SEOTEXT = {
    bergen: {
      h2: 'Мебель «Берген» из массива — купить в Санкт-Петербурге',
      html: `<p>Если вы ищете <strong>мебель из массива под заказ в СПб</strong> в спокойном американском стиле, «Берген» — один из самых востребованных вариантов. В коллекции есть всё для спальни и гостиной: кровати 160 и 180 см, шкафы и витрины, комоды, прикроватные и ТВ-тумбы, туалетные столы. Мебель делают на фабрике «Свобода» из шпона и массива дерева — никаких плёночных «имитаций» под дерево.</p><p>Купить предметы из «Бергена» можно прямо в шоуруме МРУМ в ТЦ «Круиз» на Комендантском проспекте: готовые позиции со склада привозим за 2–4 дня, нестандартные размеры изготавливаем под ваш проём и потолок от 3 недель. Мы продаём по цене фабрики, без наценки посредников, и даём гарантию 18 месяцев. Как выбрать шкаф под свою стену — в <a href="statya-kak-vybrat-shkaf-iz-massiva.html">нашей статье</a>.</p>`
    },
    sylvia: {
      h2: 'Мебель «Сильвия» из массива и шпона — купить в СПб',
      html: `<p>«Сильвия» — стройная неоклассика для тех, кто выбирает <strong>мебель из массива и шпона в Санкт-Петербурге</strong>: филёнчатые фасады, латунные ручки и наконечники ножек, отделка светлым ясенем, орехом Милано или тёмным орехом. Коллекция закрывает всю квартиру — шкафы и витрины, комоды, кровати с прикроватными тумбами, обеденные и журнальные столы, зеркала и винотеку.</p><p>Предметы одной линейки легко дополняют друг друга, поэтому спальню, гостиную и столовую можно собрать в едином характере. В шоуруме МРУМ можно открыть дверцы, потрогать шпон и сравнить оттенки при дневном свете. Доставка по Санкт-Петербургу — 2 500 ₽, привозим и собираем своими мастерами. Чем массив отличается от шпона — разбираем в <a href="statya-massiv-ili-shpon.html">отдельной статье</a>.</p>`
    },
    florence: {
      h2: 'Мебель «Флоренция» — итальянская классика на заказ в СПб',
      html: `<p>«Флоренция» — итальянская классика в тёплом белом ясене или вишне: резные филёнчатые фасады, точёные карнизы и латунная фурнитура. Это <strong>корпусная мебель на заказ в Санкт-Петербурге</strong> для тех, кто хочет парадную гостиную и библиотеку с подсветкой. В коллекции — шкафы и витрины, библиотеки, комоды, кровати с тумбами, письменные столы, зеркала, консоль и тумбы для прихожей.</p><p>Мебель делают на фабрике «Свобода» из массива и шпона, поэтому её можно подогнать под нестандартную стену или высоту потолка. Посмотреть отделки вживую стоит в шоуруме: цвет дерева на экране всегда выглядит иначе, чем в реальности. Как подготовиться к визиту — в статье <a href="statya-gde-posmotret-mebel-v-pitere.html">«Где посмотреть мебель вживую в Петербурге»</a>.</p>`
    },
    cosmo: {
      h2: 'Мебель «Космо» из массива — современный минимализм, СПб',
      html: `<p>«Космо» — современный минимализм: гладкие матовые фасады спокойного светло-серого оттенка, ровные линии и тёплое дерево в ножках и ручках. Это <strong>мебель из массива для спальни и гостиной в Санкт-Петербурге</strong> для интерьеров без лишнего декора. В коллекции — шкафы и витрины со стеклянными дверями, комоды, тумбы ТВ и прикроватные, кровати с мягким изголовьем, консольный стол, пуфы и круглое зеркало.</p><p>Коллекция составлена так, что предметы собраны в едином характере и легко дополняют друг друга. Собираете спальню целиком — посмотрите разбор в статье <a href="statya-mebel-dlya-spalni-iz-massiva.html">«Как собрать спальню из массива»</a>, а правила ухода за деревом — в статье <a href="statya-uhod-za-mebelyu-iz-massiva.html">об уходе за массивом</a>.</p>`
    }
  };
  const seo = SEOTEXT[c.key] || SEOTEXT.bergen;
  const collFaq = COLL_FAQ[c.key] || [];

  return page({
    title: `Коллекция «${c.name}» — мебель МРУМ`,
    description: `${c.style}: мебель коллекции «${c.name}» от МРУМ. ${countItems(count)}, цены от ${money(promoPrice(from))}. Материалы, размеры и характеристики.`,
    current: c.key,
    path: c.slug,
    image: c.hero,
    jsonld: ld(
      crumbLd([['index.html', 'Главная'], ['catalog.html', 'Каталог'], [c.slug, `Коллекция «${c.name}»`]]),
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: `Коллекция «${c.name}»`,
        description: c.lead,
        url: `${SITE_URL}/${c.slug}`
      },
      {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: `Коллекция «${c.name}» — модели`,
        numberOfItems: items.length,
        itemListElement: items.map((p, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: p.title,
          url: `${SITE_URL}/${productUrl(p)}`
        }))
      },
      collFaq.length ? faqLd(collFaq) : null
    ),
    body: `
<div class="wrap">
  ${crumbs([['index.html', 'Главная'], ['catalog.html', 'Каталог'], [c.slug, `Коллекция «${c.name}»`]])}
  <div class="page-head">
    <span class="kicker">${c.style}${c.factory ? ' · ' + c.factory : ''}</span>
    <h1>Коллекция «${c.name}»</h1>
    <p class="lead">${c.lead}</p>
    <div class="tags" style="margin-top:22px">
      ${c.tags.map((t) => `<span class="tag">${t}</span>`).join('\n      ')}
    </div>
    ${c.finishes && c.finishes.length ? `<div class="tags" style="margin-top:14px;align-items:center">
      <span class="filters__label">Варианты отделки:</span>
      ${c.finishes.map((f) => `<span class="tag">${f}</span>`).join('\n      ')}
    </div>` : ''}
    <div style="display:flex;gap:14px;flex-wrap:wrap;margin-top:26px">
      <a class="btn btn--brass" href="#items">Смотреть ${countItems(count)} ${icon('arrow')}</a>
      <a class="btn btn--ghost" href="contacts.html">Записаться в шоурум</a>
      ${c.pdf ? `<a class="btn btn--ghost" href="${c.pdf.file}" download>${icon('box')}Презентация фабрики (PDF, ${c.pdf.mb})</a>` : ''}
    </div>
  </div>
  <div class="split" style="margin-bottom:56px">
    <div class="split__media reveal"><img src="${c.hero}" alt="${c.heroAlt}" loading="lazy"></div>
    <div>
      <h2>Характер коллекции</h2>
      <p class="lead" style="margin-top:16px">${charText}</p>
      <div class="stats" style="margin-top:34px">
        <div class="stat"><b>${count}</b><span>${plural(count, 'предмет', 'предмета', 'предметов')} в коллекции</span></div>
        <div class="stat"><b>${money(promoPrice(from))}</b><span>цена «от»${promoOn() ? ' со скидкой' : ''}</span></div>
        <div class="stat"><b>18</b><span>месяцев гарантии</span></div>
      </div>
      <div class="tags" style="margin-top:30px">
        ${Object.entries(CATEGORIES)
          .filter(([k]) => items.some((p) => p.category === k))
          .map(([k, v]) => `<a class="tag" href="catalog.html?cat=${k}">${v}</a>`).join('\n        ')}
      </div>
    </div>
  </div>
${collGallery(c)}
  <div class="section-head" id="items">
    <div>
      <span class="kicker">${lineup ? 'Вся коллекция' : 'Предметы коллекции'}</span>
      <h2 style="margin-top:16px">${lineup ? `Вся линейка «${c.name}» — ${countItems(lineup.length)}` : `${items.length} модели «${c.name}»`}</h2>
      ${lineup ? `<p class="lead" style="margin-top:14px">${countItems(count)} фабрики «Свобода» — почти каждая модель в нескольких оттенках дерева на выбор. На карточке — название и габариты, а на странице товара можно переключить отделку и увидеть цену для неё.</p>` : ''}
    </div>
  </div>
  ${lineup ? lineupGrid(lineup) : `<div class="products" style="margin-bottom:34px">
    ${items.map((p) => productCard(p)).join('\n    ')}
  </div>`}
</div>

<section class="section section--cream">
  <div class="wrap">
    <div class="section-head">
      <div>
        <span class="kicker">О коллекции</span>
        <h2 style="margin-top:16px">Из чего сделана мебель «${c.name}»</h2>
      </div>
    </div>
    <div class="info-grid">
      ${cards.map(([ic, t, txt]) => `<div class="info-card reveal">
        ${icon(ic)}
        <h3>${t}</h3>
        <p>${txt}</p>
      </div>`).join('\n      ')}
    </div>
  </div>
</section>

<section class="section section--tight">
  <div class="wrap">
    <div class="prose" style="max-width:900px">
      <h2>${seo.h2}</h2>
      ${seo.html}
    </div>
  </div>
</section>

<section class="section section--tight" style="padding-top:0">
  <div class="wrap">
    <div class="section-head">
      <div>
        <span class="kicker">Полезное</span>
        <h2 style="margin-top:16px">Статьи о мебели из массива</h2>
      </div>
      <a class="link-more" href="stati.html">Все статьи ${icon('arrow')}</a>
    </div>
    <div class="district-links">
      <a class="district-link" href="statya-massiv-ili-shpon.html">${icon('leaf')}<span>Массив или шпон: в чём разница</span>${icon('arrow')}</a>
      <a class="district-link" href="statya-kak-vybrat-shkaf-iz-massiva.html">${icon('plank')}<span>Как выбрать шкаф из массива</span>${icon('arrow')}</a>
      <a class="district-link" href="statya-uhod-za-mebelyu-iz-massiva.html">${icon('drop')}<span>Уход за мебелью из массива</span>${icon('arrow')}</a>
    </div>
  </div>
</section>

${faqBlock(collFaq, `Частые вопросы о коллекции «${c.name}»`)}

<section class="section section--tight">
  <div class="wrap">
    <div class="banner reveal">
      <span class="banner__veil"></span>
      <div>
        <span class="kicker">Соберём комплект</span>
        <h2 style="margin-top:16px">Комната целиком из «${c.name}»</h2>
        <p class="lead">Посчитаем стоимость комплекта, подберём размеры под ваши стены и предложим скидку при заказе нескольких предметов.</p>
      </div>
      <div class="banner__card">
        <h3>Расчёт комплекта</h3>
        <p>Пришлите план комнаты или просто её размеры — вернёмся с расчётом и вариантами расстановки.</p>
        <div class="row">${icon('phone')}<a href="tel:${SITE.phoneHref}">${SITE.phone}</a></div>
        <div class="row">${icon('mail')}<a href="mailto:${SITE.email}">${SITE.email}</a></div>
        <a class="btn btn--brass btn--wide" style="margin-top:22px" href="contacts.html">Оставить заявку</a>
      </div>
    </div>
  </div>
</section>
`
  });
};

/* --------------------------------------------- страница коллекции «под заказ» */
const collectionPageSoon = (c) => {
  const cards = [
    ['plank', 'Материалы', `${c.style}. Натуральные материалы: шпон и массив дерева, без плёночных «имитаций».`],
    ['tools', 'Фурнитура', 'Доводчики на ящиках и дверях, латунные ручки, надёжный крепёж и регулируемые опоры.'],
    ['drop', 'Уход', 'Достаточно сухой или слегка влажной ткани. Акриловое покрытие защищает дерево от воды, солнца и истирания.']
  ];

  return page({
    title: `Коллекция «${c.name}» — мебель МРУМ под заказ`,
    description: `${c.style}: мебель коллекции «${c.name}» от фабрики «Свобода». Привозим под заказ — фото, размеры и цены по запросу. Салон МРУМ в Санкт-Петербурге.`,
    current: c.key,
    path: c.slug,
    image: c.hero,
    jsonld: ld(
      crumbLd([['index.html', 'Главная'], ['catalog.html', 'Каталог'], [c.slug, `Коллекция «${c.name}»`]]),
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: `Коллекция «${c.name}»`,
        description: c.lead,
        url: `${SITE_URL}/${c.slug}`
      }
    ),
    body: `
<div class="wrap">
  ${crumbs([['index.html', 'Главная'], ['catalog.html', 'Каталог'], [c.slug, `Коллекция «${c.name}»`]])}
  <div class="page-head">
    <span class="kicker">${c.style}${c.factory ? ' · ' + c.factory : ''}</span>
    <h1>Коллекция «${c.name}»</h1>
    <p class="lead">${c.lead}</p>
    <div class="tags" style="margin-top:22px">
      ${c.tags.map((t) => `<span class="tag">${t}</span>`).join('\n      ')}
    </div>
    ${c.finishes && c.finishes.length ? `<div class="tags" style="margin-top:14px;align-items:center">
      <span class="filters__label">Варианты отделки:</span>
      ${c.finishes.map((f) => `<span class="tag">${f}</span>`).join('\n      ')}
    </div>` : ''}
    <div style="display:flex;gap:14px;flex-wrap:wrap;margin-top:26px">
      <a class="btn btn--brass" href="contacts.html">Запросить фото и цены ${icon('arrow')}</a>
      <a class="btn btn--ghost" href="catalog.html">В каталог коллекций</a>
    </div>
  </div>
  <div class="split" style="margin-bottom:56px">
    <div class="split__media reveal"><img src="${c.hero}" alt="${c.heroAlt}" loading="lazy"></div>
    <div>
      <h2>Характер коллекции</h2>
      <p class="lead" style="margin-top:16px">${c.character}</p>
      <div class="info-card reveal" style="margin-top:28px">
        ${icon('truck')}
        <h3>Привозим под заказ</h3>
        <p>Эту коллекцию фабрика делает под заказ: предметы, размеры и отделки собираем по вашему запросу. Напишите — пришлём фото, состав коллекции и цены, поможем подобрать под вашу комнату.</p>
      </div>
    </div>
  </div>
${collGallery(c)}
</div>

<section class="section section--cream">
  <div class="wrap">
    <div class="section-head">
      <div>
        <span class="kicker">О коллекции</span>
        <h2 style="margin-top:16px">Из чего сделана мебель «${c.name}»</h2>
      </div>
    </div>
    <div class="info-grid">
      ${cards.map(([ic, t, txt]) => `<div class="info-card reveal">
        ${icon(ic)}
        <h3>${t}</h3>
        <p>${txt}</p>
      </div>`).join('\n      ')}
    </div>
  </div>
</section>

<section class="section section--tight">
  <div class="wrap">
    <div class="banner reveal">
      <span class="banner__veil"></span>
      <div>
        <span class="kicker">Под заказ</span>
        <h2 style="margin-top:16px">Комната целиком из «${c.name}»</h2>
        <p class="lead">Пришлите план или размеры комнаты — вернёмся с подборкой предметов, отделками и расчётом комплекта.</p>
      </div>
      <div class="banner__card">
        <h3>Запрос по коллекции</h3>
        <p>Ответим в течение дня, покажем фото и цены, подскажем сроки.</p>
        <div class="row">${icon('phone')}<a href="tel:${SITE.phoneHref}">${SITE.phone}</a></div>
        <div class="row">${icon('mail')}<a href="mailto:${SITE.email}">${SITE.email}</a></div>
        <a class="btn btn--brass btn--wide" style="margin-top:22px" href="contacts.html">Оставить заявку</a>
      </div>
    </div>
  </div>
</section>
`
  });
};

/* ------------------------------------------------- страница «Шкафы-купе» */
/* Отдельный раздел: 20 моделей шкафов-купе «Сильвия» (2 ширины × 5 вариантов
   фасада × 2 отделки) — товары категории kupe из data/extra-products.js. */
const KUPE_FAQ = [
  { q: 'Какие размеры шкафов-купе есть в наличии?', a: 'В каталоге две ширины — 1400 и 1800 мм, высота 2350 мм, глубина 653 мм. Внутри две раздвижные двери и две секции с полками. Шкаф можно собрать в другой конфигурации: фабрика «Свобода» делает мебель по размерам, поэтому под вашу стену рассчитаем индивидуально.' },
  { q: 'Шкаф-купе идёт в двух цветах?', a: 'Да: «белый ясень» и «ноче национале» (тёмный орех). Оттенок шпона можно сравнить по образцам в шоуруме — на фото дерево выглядит иначе, чем вживую.' },
  { q: 'Сколько стоит шкаф-купе в МРУМ?', a: 'Цена — как на фабрике, без наценки салона. С действующей скидкой −10 % шкаф шириной 1400 мм стоит от 119 480 ₽, шириной 1800 мм — от 137 400 ₽. Доставка по Санкт-Петербургу — 2 500 ₽, сборка — 5 % от стоимости мебели.' },
  { q: 'Шкаф-купе можно посмотреть вживую?', a: 'Да, приезжайте в шоурум МРУМ: Санкт-Петербург, Комендантский проспект, 4к2, ТЦ «Круиз», 2 этаж, секция 212. Работаем ежедневно с 11:00 до 19:00. Часть моделей стоит в зале, остальные покажем по каталогу и образцам отделок.' },
  { q: 'Есть ли гарантия и доставка?', a: 'Гарантия — 18 месяцев на корпус и фурнитуру, срок службы 10–20 лет. Доставка по Санкт-Петербургу — 2 500 ₽, подъём на этаж: вручную 7 ₽/кг за этаж, грузовым лифтом 14 ₽/кг. Сборка — 5 % от стоимости мебели, в день доставки.' }
];

const kupePage = () => {
  const items = PRODUCTS.filter((p) => p.category === 'kupe');
  const prices = items.map((p) => p.price).filter(Boolean);
  const from = prices.length ? Math.min(...prices) : 0;
  const hero = items[0] ? items[0].images[0].src : COLLECTIONS.sylvia.hero;
  const cards = [
    ['plank', 'Материал', 'Фасад и корпус — натуральный шпон ясеня и массив дерева, без плёночных «имитаций». Покрытие — акриловые ЛКМ: устойчивы к воде, солнцу и истиранию.'],
    ['drawer', 'Наполнение', 'Две внутренние секции с полками и штангой под одежду. Высота 2350 мм работает до потолка — используем место, которое обычно теряется.'],
    ['tools', 'Фурнитура', 'Раздвижные двери на надёжном механизме — без скрипа и перекосов. Регулируемые опоры выравнивают шкаф даже на неровном полу.'],
    ['ruler', 'По вашим размерам', 'Любую модель фабрика делает под заказ: изменим ширину, глубину и наполнение под вашу стену и нишу. Замер и расчёт — бесплатно.']
  ];
  return page({
    title: 'Шкафы-купе на заказ от фабрики «Свобода» — купить в СПб, салон МРУМ',
    description:
      'Шкафы-купе «Сильвия» от фабрики «Свобода»: 20 моделей — ширина 1400 и 1800 мм, две раздвижные двери, две секции с полками. В отделках «белый ясень» и «ноче национале». Цены от 119 480 ₽, доставка по Санкт-Петербургу — 2 500 ₽. Салон МРУМ.',
    current: 'kupe',
    path: 'shkafy-kupe.html',
    image: hero,
    jsonld: ld(
      crumbLd([['index.html', 'Главная'], ['catalog.html', 'Каталог'], ['shkafy-kupe.html', 'Шкафы-купе']]),
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'Шкафы-купе «Сильвия»',
        description: 'Шкафы-купе от фабрики «Свобода»: ширина 1400 и 1800 мм, две раздвижные двери, две секции с полками.',
        url: `${SITE_URL}/shkafy-kupe.html`
      },
      {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'Шкафы-купе «Сильвия» — модели',
        numberOfItems: items.length,
        itemListElement: items.map((p, i) => ({
          '@type': 'ListItem', position: i + 1, name: p.title, url: `${SITE_URL}/${productUrl(p)}`
        }))
      },
      faqLd(KUPE_FAQ)
    ),
    body: `
<div class="wrap">
  ${crumbs([['index.html', 'Главная'], ['catalog.html', 'Каталог'], ['shkafy-kupe.html', 'Шкафы-купе']])}
  <div class="page-head">
    <span class="kicker">Спальня и гардеробная · ${COLLECTIONS.sylvia.style}</span>
    <h1>Шкафы-купе «Сильвия»</h1>
    <p class="lead">Раздвижные двери, две внутренние секции с полками и высота 2350 мм — почти до потолка. Две ширины, 1400 и 1800 мм, и пять вариантов фасада в отделках «белый ясень» и «ноче национале». Цена — как на фабрике, без наценки салона.</p>
    <div class="tags" style="margin-top:22px">
      ${promoOn() ? `<span class="tag tag--promo">${icon('gift')}Скидка −${PROMO.percent}%</span>` : ''}
      <span class="tag">Раздвижные двери</span>
      <span class="tag">Высота 2350 мм</span>
      <span class="tag">Шпон ясеня и массив</span>
      <span class="tag">По вашим размерам</span>
    </div>
    <div style="display:flex;gap:14px;flex-wrap:wrap;margin-top:26px">
      <a class="btn btn--brass" href="#items">Смотреть ${countItems(items.length)} ${icon('arrow')}</a>
      <a class="btn btn--ghost" href="contacts.html">Записаться на замер</a>
      ${COLLECTIONS.sylvia.pdf ? `<a class="btn btn--ghost" href="${COLLECTIONS.sylvia.pdf.file}" download>${icon('box')}Презентация «Сильвия» (PDF, ${COLLECTIONS.sylvia.pdf.mb})</a>` : ''}
    </div>
  </div>
  <div class="split" style="margin-bottom:56px">
    <div class="split__media reveal"><img src="${hero}" alt="Шкаф-купе «Сильвия» — фото фабрики «Свобода»" loading="lazy"></div>
    <div>
      <h2>Почему шкаф-купе удобен</h2>
      <p class="lead" style="margin-top:16px">Раздвижные двери не требуют свободного места перед шкафом — его можно ставить вплотную к кровати или комоду и занимать всю стену до потолка. Внутри — полки и штанга: часть вещей складывается, часть вешается. Внешне шкаф повторяет стиль коллекции «Сильвия»: филёнчатые фасады и латунные ручки, поэтому он не спорит с остальной мебелью, а завершает спальню.</p>
      <div class="stats" style="margin-top:34px">
        <div class="stat"><b>${items.length}</b><span>${plural(items.length, 'модель', 'модели', 'моделей')} в каталоге</span></div>
        <div class="stat"><b>${money(promoPrice(from))}</b><span>цена «от»${promoOn() ? ' со скидкой' : ''}</span></div>
        <div class="stat"><b>18</b><span>месяцев гарантии</span></div>
      </div>
      <div class="tags" style="margin-top:30px">
        <a class="tag" href="catalog.html?cat=kupe">Все шкафы-купе</a>
        <a class="tag" href="catalog.html?cat=krovati">Кровати «Сильвия»</a>
        <a class="tag" href="catalog.html?cat=polki">Полки и надстройки</a>
      </div>
    </div>
  </div>

  <div class="section-head" id="items">
    <div>
      <span class="kicker">Модели и цены</span>
      <h2 style="margin-top:16px">${items.length} шкафов-купе «Сильвия»</h2>
      <p class="lead" style="margin-top:14px">Ширина 1400 и 1800 мм, пять вариантов фасада, две отделки. На странице товара — характеристики, габариты и добавление в корзину.</p>
    </div>
  </div>
  <div class="products" style="margin-bottom:34px">
    ${items.map((p) => productCard(p)).join('\n    ')}
  </div>
</div>

<section class="section section--cream">
  <div class="wrap">
    <div class="section-head">
      <div>
        <span class="kicker">Что внутри</span>
        <h2 style="margin-top:16px">Из чего сделан шкаф-купе «Сильвия»</h2>
      </div>
    </div>
    <div class="info-grid">
      ${cards.map(([ic, t, txt]) => `<div class="info-card reveal">
        ${icon(ic)}
        <h3>${t}</h3>
        <p>${txt}</p>
      </div>`).join('\n      ')}
    </div>
  </div>
</section>

${faqBlock(KUPE_FAQ, 'Частые вопросы о шкафах-купе')}

<section class="section section--tight">
  <div class="wrap">
    <div class="district-links">
      <a class="district-link" href="statya-kak-vybrat-shkaf-iz-massiva.html">${icon('plank')}<span>Как выбрать шкаф из массива</span>${icon('arrow')}</a>
      <a class="district-link" href="statya-massiv-ili-shpon.html">${icon('leaf')}<span>Массив или шпон: в чём разница</span>${icon('arrow')}</a>
      <a class="district-link" href="catalog.html?cat=komplektuyushchie">${icon('bed')}<span>Комплектующие к кровати</span>${icon('arrow')}</a>
      <a class="district-link" href="uglovaya-mebel.html">${icon('corner')}<span>Угловая мебель: шкафы, тумбы, витрины</span>${icon('arrow')}</a>
    </div>
  </div>
</section>

<section class="section section--tight">
  <div class="wrap">
    <div class="banner reveal">
      <span class="banner__veil"></span>
      <div>
        <span class="kicker">Расчёт по вашим размерам</span>
        <h2 style="margin-top:16px">Шкаф-купе под вашу стену</h2>
        <p class="lead">Пришлите размеры стены или ниши — посчитаем стоимость шкафа в нужной ширине и наполнении, подберём отделку под остальную мебель в комнате.</p>
      </div>
      <div class="banner__card">
        <h3>Замер и расчёт</h3>
        <p>Ответим в течение рабочего дня. Замер по Санкт-Петербургу — бесплатно.</p>
        <div class="row">${icon('phone')}<a href="tel:${SITE.phoneHref}">${SITE.phone}</a></div>
        <div class="row">${icon('mail')}<a href="mailto:${SITE.email}">${SITE.email}</a></div>
        <a class="btn btn--brass btn--wide" style="margin-top:22px" href="contacts.html">Оставить заявку</a>
      </div>
    </div>
  </div>
</section>
`
  });
};

/* ------------------------------------------------- страница «Угловая мебель» */
/* Отдельный раздел: угловые шкафы, тумбы и витрина «Сильвия» (категории shkafy,
   tumby + надстройка на угловую тумбу) — товары со slug «uglov» из extra-products.js. */
const UGOL_FAQ = () => {
  const ug = PRODUCTS.filter((p) => /uglov/.test(p.slug));
  const minOf = (re) => {
    const arr = ug.filter((p) => re.test(p.slug)).map((p) => p.price).filter(Boolean);
    return arr.length ? Math.min(...arr) : 0;
  };
  const shkaf = minOf(/^shkaf-uglovoj/);
  const tumba = minOf(/^tumba-uglovaya/);
  const vitrina = minOf(/^vitrina-uglovaya/);
  return [
    { q: 'Какая угловая мебель есть в МРУМ?', a: 'В коллекции «Сильвия» четыре угловых предмета: угловой шкаф с одной дверью (ручка слева, справа или зеркальная дверь), угловая тумба с глухими дверями, угловая тумба со стеклянными дверями и высокая угловая витрина с зеркальными элементами. Все они занимают угол комнаты, который обычно простаивает.' },
    { q: 'Чем угловая мебель лучше обычной?', a: 'Угол — самое неудобное место в комнате: туда не поставить обычный шкаф или комод без зазора. Угловые модели заполняют его полностью, дают дополнительное хранение и при этом не «съедают» проходы. Угловая витрина превращает угол в витрину для посуды и коллекций.' },
    { q: 'Какие размеры у угловых моделей?', a: 'Угловой шкаф — 908 × 941 × 2289 мм (глубина по стене 941 мм), угловая тумба — 495 × 495 × 890 мм, угловая витрина — 432 × 432 × 2320 мм, надстройка на угловую тумбу — 501 × 501 × 1460 мм. Габариты можно изменить: фабрика «Свобода» делает мебель по размерам.' },
    { q: 'Сколько стоит угловая мебель?', a: `Цена — как на фабрике, без наценки салона. С действующей скидкой −10 % угловой шкаф стоит от ${money(promoPrice(shkaf))} ₽, угловая тумба — от ${money(promoPrice(tumba))} ₽, угловая витрина — от ${money(promoPrice(vitrina))} ₽. Доставка по Санкт-Петербургу — 2 500 ₽, сборка — 5 % от стоимости мебели.` },
    { q: 'Угол можно посмотреть в шоуруме?', a: 'Да. В зале МРУМ стоит угловая витрина «Сильвия», остальные угловые модели покажем по каталогу и образцам отделок: Санкт-Петербург, Комендантский проспект, 4к2, ТЦ «Круиз», 2 этаж, секция 212. Ежедневно с 11:00 до 19:00. Гарантия — 18 месяцев, срок службы 10–20 лет.' }
  ];
};

const ugolPage = () => {
  const PRIO = (s) => (/^shkaf-uglovoj/.test(s) ? 0 : /^tumba-uglovaya/.test(s) ? 1 : /^vitrina-uglovaya/.test(s) ? 2 : 3);
  const items = PRODUCTS.filter((p) => /uglov/.test(p.slug))
    .slice()
    .sort((a, b) => PRIO(a.slug) - PRIO(b.slug) || a.price - b.price);
  const prices = items.map((p) => p.price).filter(Boolean);
  const from = prices.length ? Math.min(...prices) : 0;
  const hero = 'assets/img/gallery/15-vitrina-uglovaya.jpg';
  const faq = UGOL_FAQ();
  const cards = [
    ['corner', 'Задействует угол', 'Угол комнаты — место, которое обычно теряется. Угловые шкафы, тумбы и витрины «Сильвии» заполняют его полностью, поэтому освобождают стену под кровать или комод.'],
    ['plank', 'Материал', 'Корпус и фасады — натуральный шпон ясеня и массив дерева, без плёночных «имитаций». Покрытие — акриловые ЛКМ: устойчивы к воде, солнцу и истиранию.'],
    ['drawer', 'Наполнение', 'В угловом шкафу — глубокие полки и гардеробный сектор со штангой, в тумбе — полка и дверцы, в витрине — полки за стеклом. Зеркальные элементы визуально расширяют комнату.'],
    ['ruler', 'По вашим размерам', 'Угловые модели фабрика делает под заказ: изменим ширину, глубину и наполнение под вашу стену и нишу. Замер и расчёт по Санкт-Петербургу — бесплатно.']
  ];
  return page({
    title: 'Угловая мебель «Сильвия» от фабрики «Свобода» — купить в СПб, салон МРУМ',
    description:
      'Угловая мебель «Сильвия» от фабрики «Свобода»: угловые шкафы с зеркалом, угловые тумбы и угловая витрина из массива и шпона. Цены от ' + money(promoPrice(from)).replace(/\u00A0/g, ' ') + ' ₽, доставка по Санкт-Петербургу — 2 500 ₽. Салон МРУМ.',
    current: 'ugol',
    path: 'uglovaya-mebel.html',
    image: hero,
    jsonld: ld(
      crumbLd([['index.html', 'Главная'], ['catalog.html', 'Каталог'], ['uglovaya-mebel.html', 'Угловая мебель']]),
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'Угловая мебель «Сильвия»',
        description: 'Угловые шкафы, тумбы и витрина «Сильвия» от фабрики «Свобода» — из массива и шпона ясеня.',
        url: `${SITE_URL}/uglovaya-mebel.html`
      },
      {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'Угловая мебель «Сильвия» — модели',
        numberOfItems: items.length,
        itemListElement: items.map((p, i) => ({
          '@type': 'ListItem', position: i + 1, name: p.title, url: `${SITE_URL}/${productUrl(p)}`
        }))
      },
      faqLd(faq)
    ),
    body: `
<div class="wrap">
  ${crumbs([['index.html', 'Главная'], ['catalog.html', 'Каталог'], ['uglovaya-mebel.html', 'Угловая мебель']])}
  <div class="page-head">
    <span class="kicker">Спальня, гостиная и прихожая · ${COLLECTIONS.sylvia.style}</span>
    <h1>Угловая мебель «Сильвия»</h1>
    <p class="lead">Угловые шкафы, тумбы и витрина из массива и шпона ясеня: занимают угол комнаты без потерь места. Угловой шкаф — с полками и штангой, тумбы — с глухими или стеклянными дверями, витрина — с зеркальными элементами и полками. Цена — как на фабрике, без наценки салона.</p>
    <div class="tags" style="margin-top:22px">
      ${promoOn() ? `<span class="tag tag--promo">${icon('gift')}Скидка −${PROMO.percent}%</span>` : ''}
      <span class="tag">Угловые шкафы</span>
      <span class="tag">Угловые тумбы</span>
      <span class="tag">Угловая витрина</span>
      <span class="tag">По вашим размерам</span>
    </div>
    <div style="display:flex;gap:14px;flex-wrap:wrap;margin-top:26px">
      <a class="btn btn--brass" href="#items">Смотреть ${countItems(items.length)} ${icon('arrow')}</a>
      <a class="btn btn--ghost" href="contacts.html">Записаться на замер</a>
      ${COLLECTIONS.sylvia.pdf ? `<a class="btn btn--ghost" href="${COLLECTIONS.sylvia.pdf.file}" download>${icon('box')}Презентация «Сильвия» (PDF, ${COLLECTIONS.sylvia.pdf.mb})</a>` : ''}
    </div>
  </div>
  <div class="split" style="margin-bottom:56px">
    <div class="split__media reveal"><img src="${hero}" alt="Угловая витрина «Сильвия» в зале салона МРУМ" loading="lazy"></div>
    <div>
      <h2>Зачем ставить мебель в угол</h2>
      <p class="lead" style="margin-top:16px">Угол — самое неудобное место в комнате: обычный шкаф или комод оставляет зазор и не использует глубину. Угловые модели «Сильвии» встают в угол без щелей: шкаф даёт глубокие полки и штангу под одежду, тумба — закрытое хранение, высокая витрина — полки за стеклом для посуды и коллекций. Внешне угловая мебель повторяет стиль коллекции: филёнчатые фасады и латунные ручки, поэтому она не спорит с остальным гарнитуром, а завершает комнату.</p>
      <div class="stats" style="margin-top:34px">
        <div class="stat"><b>${items.length}</b><span>${plural(items.length, 'угловая модель', 'угловые модели', 'угловых моделей')}</span></div>
        <div class="stat"><b>${money(promoPrice(from))}</b><span>цена «от»${promoOn() ? ' со скидкой' : ''}</span></div>
        <div class="stat"><b>18</b><span>месяцев гарантии</span></div>
      </div>
      <div class="tags" style="margin-top:30px">
        <a class="tag" href="catalog.html?cat=shkafy">Шкафы и витрины</a>
        <a class="tag" href="catalog.html?cat=tumby">Тумбы</a>
        <a class="tag" href="shkafy-kupe.html">Шкафы-купе «Сильвия»</a>
      </div>
    </div>
  </div>

  <div class="section-head" id="items">
    <div>
      <span class="kicker">Модели и цены</span>
      <h2 style="margin-top:16px">${items.length} угловых ${plural(items.length, 'модель', 'модели', 'моделей')} «Сильвии»</h2>
      <p class="lead" style="margin-top:14px">Угловой шкаф — ручка слева, справа или зеркальная дверь; угловые тумбы — с глухими и стеклянными дверями; угловая витрина и надстройка на угловую тумбу. На странице товара — характеристики, габариты и добавление в корзину.</p>
    </div>
  </div>
  <div class="products" style="margin-bottom:34px">
    ${items.map((p) => productCard(p)).join('\n    ')}
  </div>
</div>

<section class="section section--cream">
  <div class="wrap">
    <div class="section-head">
      <div>
        <span class="kicker">Что внутри</span>
        <h2 style="margin-top:16px">Из чего сделана угловая мебель «Сильвия»</h2>
      </div>
    </div>
    <div class="info-grid">
      ${cards.map(([ic, t, txt]) => `<div class="info-card reveal">
        ${icon(ic)}
        <h3>${t}</h3>
        <p>${txt}</p>
      </div>`).join('\n      ')}
    </div>
  </div>
</section>

${faqBlock(faq, 'Частые вопросы об угловой мебели')}

<section class="section section--tight">
  <div class="wrap">
    <div class="district-links">
      <a class="district-link" href="shkafy-kupe.html">${icon('plank')}<span>Шкафы-купе «Сильвия» — 20 моделей</span>${icon('arrow')}</a>
      <a class="district-link" href="catalog.html?cat=komody">${icon('drawer')}<span>Комоды: малые и полукруглые</span>${icon('arrow')}</a>
      <a class="district-link" href="statya-kak-vybrat-shkaf-iz-massiva.html">${icon('plank')}<span>Как выбрать шкаф из массива</span>${icon('arrow')}</a>
    </div>
  </div>
</section>

<section class="section section--tight">
  <div class="wrap">
    <div class="banner reveal">
      <span class="banner__veil"></span>
      <div>
        <span class="kicker">Расчёт по вашим размерам</span>
        <h2 style="margin-top:16px">Угловая мебель под вашу комнату</h2>
        <p class="lead">Пришлите размеры угла и стен — посчитаем стоимость шкафа, тумбы или витрины в нужных габаритах и подберём отделку под остальную мебель в комнате.</p>
      </div>
      <div class="banner__card">
        <h3>Замер и расчёт</h3>
        <p>Ответим в течение рабочего дня. Замер по Санкт-Петербургу — бесплатно.</p>
        <div class="row">${icon('phone')}<a href="tel:${SITE.phoneHref}">${SITE.phone}</a></div>
        <div class="row">${icon('mail')}<a href="mailto:${SITE.email}">${SITE.email}</a></div>
        <a class="btn btn--brass btn--wide" style="margin-top:22px" href="contacts.html">Оставить заявку</a>
      </div>
    </div>
  </div>
</section>
`
  });
};

/* --------------------------------------------------------------- карточка тов. */
const DESC_CHAR_ORDER = ['Отделка', 'Остекление', 'Система хранения', 'Спальное место', 'Полки', 'Ящики', 'Выдвижные ящики', 'Фасады', 'Ножки', 'Изголовье', 'Царги', 'Материал', 'Покрытие', 'Фурнитура'];

/* Список «Характеристики:» для подробного описания — из specs товара. */
const descChars = (p) => {
  const find = (label) => (p.specs.find((s) => s[0] === label) || [])[1];
  const rows = [
    ['Производитель', 'фабрика «Свобода» (г. Рыбинск)'],
    ['Коллекция', 'Берген'],
    ['Артикул', p.art],
    ['Цвет', p.color],
    ['Габариты (Ш × Г × В)', p.dims],
  ];
  for (const lbl of DESC_CHAR_ORDER) {
    const v = find(lbl);
    if (v && !rows.some((r) => r[0] === lbl)) rows.push([lbl, v]);
  }
  return rows;
};

/* Подробное описание — своё для каждого товара (data/bergen-desc.js). */
const descBlock = (p) => {
  const d = BERGEN_DESC[p.id];
  if (!d) return '';
  const chars = descChars(p);
  return `
<section class="section">
  <div class="wrap">
    <div class="pdesc reveal">
      <h2 class="pdesc__title">${p.title} (арт. ${p.art}) | Фабрика «Свобода»</h2>
      ${d.lead.map((t) => `<p class="pdesc__p">${t}</p>`).join('\n      ')}
      <h3 class="pdesc__sub">Почему ${d.whyOn} станет украшением интерьера:</h3>
      <ul class="pdesc__list">
        ${d.why.map((w) => `<li><b>${w.t}:</b> ${w.d}</li>`).join('\n        ')}
      </ul>
      <h3 class="pdesc__sub">Характеристики:</h3>
      <ul class="pdesc__list pdesc__list--chars">
        ${chars.map(([k, v]) => `<li><b>${k}:</b> ${v}</li>`).join('\n        ')}
      </ul>
    </div>
  </div>
</section>`;
};

/* Блок «Рама и подъёмное основание» на страницах кроватей.
   У «Сильвии» и «Флоренции» есть кроватные рамы и контейнеры — показываем их
   подходящего размера. У «Бергена» и «Космо» таких позиций фабрика не делает —
   даём пояснение со ссылками. */
const BED_BASES = (p) => {
  if (!/^Кровать/.test(p.title)) return '';
  const items = PRODUCTS.filter((x) => x.category === 'komplektuyushchie' && x.collection === p.collection);
  const size = (p.title.match(/(\d{3})\s*[×x]\s*200/) || [])[1] || '';
  if (!items.length) {
    return `
<section class="section section--tight" style="padding-top:0">
  <div class="wrap">
    <div class="info-card reveal" style="max-width:820px">
      ${icon('bed')}
      <h3>Основание для этой кровати</h3>
      <p>У коллекции «${collectionOf(p).name}» фабрика «Свобода» не выпускает кроватных рам и контейнеров с подъёмным основанием — кровати этой линии идут без ящика под бельём. Такие комплектующие есть у «Сильвии» и «Флоренции»: если нужна кровать с подъёмным основанием, посмотрите их.</p>
      <div class="tags" style="margin-top:16px">
        <a class="tag" href="catalog.html?cat=komplektuyushchie">Рамы и контейнеры кроватей</a>
        <a class="tag" href="collection-sylvia.html">Коллекция «Сильвия»</a>
        <a class="tag" href="collection-florence.html">Коллекция «Флоренция»</a>
      </div>
    </div>
  </div>
</section>`;
  }
  const bySize = (arr) => arr.slice().sort((a, b) => (a.title.includes(size) ? 0 : 1) - (b.title.includes(size) ? 0 : 1));
  const list = [...bySize(items.filter((x) => /Контейнер/i.test(x.title))), ...bySize(items.filter((x) => /Рама/i.test(x.title)))];
  return `
<section class="section section--cream">
  <div class="wrap">
    <div class="section-head">
      <div>
        <span class="kicker">К этой кровати</span>
        <h2 style="margin-top:16px">Рама и подъёмное основание</h2>
        <p class="lead">Кровать продаётся без основания. Отдельно берут <b>раму кроватную</b> — ламели под матрас, или <b>контейнер с подъёмным основанием</b> — это ящик для белья прямо под матрасом. Подберём под ширину вашей модели${size ? ' ' + size + ' × 200 см' : ''}.</p>
      </div>
      <a class="link-more" href="catalog.html?cat=komplektuyushchie">Все комплектующие ${icon('arrow')}</a>
    </div>
    <div class="products">
      ${list.map((x) => productCard(x)).join('\n      ')}
    </div>
  </div>
</section>`;
};

const productPage = (p) => {
  const c = collectionOf(p);
  const pr = priceOf(p);
  const related = PRODUCTS.filter((x) => x.id !== p.id && (x.collection === p.collection || x.category === p.category))
    .slice()
    .sort((a, b) => (b.collection === p.collection) - (a.collection === p.collection))
    .slice(0, 3);
  const catName = CATEGORIES[p.category];
  const fin = finishesOf(p);
  const finList = fin ? fin.list : [];
  const defFin = fin ? (fin.list.find((x) => x.key === fin.default) || fin.list[0])
    : { key: '', label: p.color, wood: '', price: p.price, img: p.images[0].src };
  const finishesBlock = finList.length > 1 ? `
      <div class="finishes" id="finishes">
        <span class="finishes__label">Отделка · <b id="finLabel">${defFin.label}</b></span>
        <div class="finishes__list">
          ${finList.map((it) => `<button class="finish${it.key === defFin.key ? ' is-active' : ''}" type="button"
            data-finish-key="${it.key}" data-finish="${it.label}" data-price="${promoPrice(it.price)}" data-old="${promoOn() ? it.price : ''}" data-img="${it.img}" data-wood="${it.wood}">
            <i class="finish__dot" style="background:${FIN_DOT[it.key] || '#ccc'}"></i><span>${it.label}</span>
          </button>`).join('\n          ')}
        </div>
        <div class="finishes__hint">${icon('check')}<span>Выбрано: <b id="finLabel2">${defFin.label}</b> — <span id="finWood">${defFin.wood}</span>. Покажем образцы отделки в шоуруме.</span></div>
      </div>` : '';

  return page({
    title: `${p.title}, арт. ${p.art} — купить в МРУМ`,
    description: `${p.title} (${c.name}), цвет ${p.color}. ${p.dims}. ${p.short}`.slice(0, 300),
    current: c.key,
    path: productUrl(p),
    ogType: 'product',
    image: p.images[0].src,
    jsonld: ld(
      crumbLd([['index.html', 'Главная'], ['catalog.html', 'Каталог'], [c.slug, `Коллекция «${c.name}»`], [productUrl(p), p.title]]),
      {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: p.title,
        sku: p.art,
        mpn: p.art,
        image: p.images.slice(0, 3).map((im) => absUrl(im.src)),
        description: `${p.title} — коллекция «${c.name}», цвет ${p.color}. ${p.short}`,
        brand: { '@type': 'Brand', name: 'Фабрика «Свобода»' },
        category: 'Мебель',
        material: 'Массив дерева и шпон',
        color: p.color,
        itemCondition: 'https://schema.org/NewCondition',
        offers: {
          '@type': 'Offer',
          url: `${SITE_URL}/${productUrl(p)}`,
          priceCurrency: 'RUB',
          price: priceOf(p).now,
          availability: 'https://schema.org/InStock',
          seller: { '@type': 'Organization', name: 'МРУМ' }
        }
      }
    ),
    body: `
<div class="wrap">
  ${crumbs([['index.html', 'Главная'], ['catalog.html', 'Каталог'], [c.slug, `Коллекция «${c.name}»`], [productUrl(p), p.title]])}
  <div class="pdp">
    <div class="gallery">
      <div class="gallery__main">
        <img id="galMain" src="${p.images[0].src}" alt="${p.images[0].alt}">
      </div>
      <div class="gallery__thumbs">
        ${p.images.map((im, i) => `<button class="thumb${i === 0 ? ' is-active' : ''}" type="button" data-src="${im.src}" aria-label="Фото ${i + 1}">
          <img src="${im.src}" alt="${im.alt}" loading="lazy">
        </button>`).join('\n        ')}
      </div>
      <p class="pricebox__note">Нажмите на фото, чтобы увеличить. Оттенки дерева могут немного отличаться от фото — покажем образцы отделки в шоуруме.</p>
      <div class="aside-note">
        <h3>Посмотреть вживую</h3>
        <p>Приезжайте в шоурум: покажем мебель этой коллекции, дадим сравнить оттенки шпона по образцам и поможем подобрать размеры под вашу комнату.</p>
        <ul>
          <li>${icon('truck')}<span>Доставка по Санкт-Петербургу — 2 500 ₽</span></li>
          <li>${icon('tools')}<span>Сборка в день доставки — 5% от стоимости мебели</span></li>
          <li>${icon('shield')}<span>Гарантия ${SITE.warranty} на корпус и фурнитуру</span></li>
        </ul>
        <a class="btn btn--ghost btn--wide" href="contacts.html">Записаться в шоурум</a>
      </div>
    </div>
    <div class="pdp__info">
      <span class="kicker">Коллекция ${c.name} · ${c.style}</span>
      <h1>${p.title}</h1>
      <div class="pdp__art">Артикул ${p.art} · цвет <span id="pdpWood">${defFin.wood || p.color}</span>${p.dims && p.dims !== '—' ? ' · ' + p.dims : ''}</div>
      <p class="pdp__brief">${p.short}</p>

      <div class="pricebox">
        <div class="pricebox__row">
          <span class="pricebox__val" id="prVal">${money(pr.now)}</span>
          <span class="pricebox__old" id="prOld"${pr.was ? '' : ' hidden'}>${pr.was ? money(pr.was) : ''}</span>
          <span class="pricebox__off" id="prOff"${pr.off ? '' : ' hidden'}>−${pr.off}%${promoOn() ? ' · рождественская скидка' : ' в шоуруме'}</span>
        </div>
        ${finishesBlock}
        <div class="pricebox__actions">
          <button class="btn btn--brass add-to-cart" type="button" data-id="${p.id}" data-price="${promoPrice(defFin.price)}" data-finish="${defFin.label}" data-finish-key="${defFin.key}">${icon('cart')}Добавить в корзину</button>
          <a class="btn btn--ghost" href="contacts.html">Задать вопрос</a>
        </div>
        <div class="pricebox__note">${icon('truck')} Доставка по Санкт-Петербургу — 2 500 ₽, сборка — 5% от стоимости мебели.${promoOn() ? ` Цена уже со скидкой −${PROMO.percent}% (${PROMO.title.toLowerCase()}).` : ' Цена — как на фабрике, без наценки салона.'}</div>
      </div>

      <ul class="pdp__ticks">
        ${p.bullets.map((b) => `<li>${icon('check')}<span>${b}</span></li>`).join('\n        ')}
      </ul>
      <p style="margin:20px 0 0"><a class="link-more" href="#specs">Все характеристики и габариты ${icon('arrow')}</a></p>

      <div class="acc">
        <div class="acc__item is-open">
          <button class="acc__btn" type="button">Доставка и сборка ${icon('plus')}</button>
          <div class="acc__body">
            <p>Доставляем своей машиной с грузчиками по Санкт-Петербургу — 2 500 ₽, по Ленинградской области — от 2 800 ₽, по России — транспортной компанией от 4 500 ₽. Подъём на этаж оплачивается отдельно: вручную — 7 ₽/кг за каждый этаж, грузовым лифтом — 14 ₽/кг.</p>
            <p>Сборка — 5% от стоимости мебели, выполняется в день доставки мастерами салона. <a class="link-more" href="delivery.html">Подробнее об условиях</a></p>
          </div>
        </div>
        <div class="acc__item">
          <button class="acc__btn" type="button">Гарантия и уход ${icon('plus')}</button>
          <div class="acc__body">
            <p>Гарантия ${SITE.warranty} на корпус и фурнитуру, срок службы — от 10 до 20 лет. Перед заказом сверим размеры и оттенки по образцам — чтобы мебель точно встала в интерьер.</p>
            <p>Уход: сухая или слегка влажная ткань, без абразивов и спирта. Дерево не терпит долгого контакта с водой — любимые места под чашками лучше закрыть салфеткой.</p>
          </div>
        </div>
        <div class="acc__item">
          <button class="acc__btn" type="button">Оплата ${icon('plus')}</button>
          <div class="acc__body">
            <p>Наличные и карта в шоуруме, перевод по счёту, оплата картой при получении. Предзаказ — 20% и фиксация цены.</p>
          </div>
        </div>
        <div class="acc__item">
          <button class="acc__btn" type="button">Уход за деревом ${icon('plus')}</button>
          <div class="acc__body">
            <p>Протирайте поверхность сухой или слегка влажной тканью, без абразивов и спирта. Акриловое покрытие держит воду, солнце и истирание, но не любит долгого контакта с влагой — под чашки и вазы лучше подкладывать салфетку.</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>

<section class="section section--cream" id="specs">
  <div class="wrap">
    <div class="section-head">
      <div>
        <span class="kicker">Характеристики</span>
        <h2 style="margin-top:16px">${p.title} — всё по делу</h2>
      </div>
      <a class="link-more" href="${c.slug}">Коллекция «${c.name}» ${icon('arrow')}</a>
    </div>
    <div class="specs">
      <div>
        ${p.specs.slice(0, Math.ceil(p.specs.length / 2)).map(([k, v]) => `<div class="spec-row"><span class="k">${k}</span><span class="d"></span><span class="v">${v}</span></div>`).join('\n        ')}
      </div>
      <div>
        ${p.specs.slice(Math.ceil(p.specs.length / 2)).map(([k, v]) => `<div class="spec-row"><span class="k">${k}</span><span class="d"></span><span class="v">${v}</span></div>`).join('\n        ')}
      </div>
    </div>
    <div class="info-grid" style="margin-top:34px">
      <div class="info-card reveal">${icon('plank')}<h3>Материалы</h3><p>${p.specs.find((s) => s[0] === 'Корпус') ? p.specs.find((s) => s[0] === 'Корпус')[1] : 'Натуральный шпон и массив дерева'}.</p></div>
      <div class="info-card reveal">${icon('ruler')}<h3>Размеры</h3><p>${p.dims}. Проверим, что предмет встанет именно в вашу комнату — пришлите размеры, посчитаем.</p></div>
      <div class="info-card reveal">${icon('truck')}<h3>Доставка</h3><p>Доставим по Санкт-Петербургу и области своей машиной, поднимем на этаж и соберём в день доставки.</p></div>
    </div>
  </div>
</section>

${descBlock(p)}

${BED_BASES(p)}

${related.length ? `<section class="section">
  <div class="wrap">
    <div class="section-head">
      <div>
        <span class="kicker">С этим товаром смотрят</span>
        <h2 style="margin-top:16px">Дополните интерьер</h2>
      </div>
      <a class="link-more" href="catalog.html">Весь каталог ${icon('arrow')}</a>
    </div>
    <div class="products">
      ${related.map((p) => productCard(p)).join('\n      ')}
    </div>
  </div>
</section>` : ''}
`
  });
};

/* ------------------------------------------------------------ доставка и сборка */
const deliveryPage = () => page({
  title: 'Доставка, сборка и оплата — МРУМ',
  description: 'Доставка мебели по Санкт-Петербургу, Ленинградской области и России. Сборка в день доставки, подъём на этаж, гарантия 18 месяцев.',
  current: 'delivery',
  path: 'delivery.html',
  jsonld: ld(crumbLd([['index.html', 'Главная'], ['delivery.html', 'Доставка и сборка']])),
  body: `
<div class="wrap">
  ${crumbs([['index.html', 'Главная'], ['delivery.html', 'Доставка и сборка']])}
  <div class="page-head">
    <span class="kicker">Доставка, сборка, оплата</span>
    <h1>Привезём, поднимем и соберём</h1>
    <p class="lead">У нас своя доставка и своя бригада сборщиков, поэтому за мебель мы отвечаем от склада до собранного шкафа. Сборка — в день доставки, упаковку забираем с собой.</p>
  </div>

  <div class="info-grid" style="margin-bottom:64px">
    <div class="info-card reveal">${icon('truck')}<h3>Санкт-Петербург</h3><p>2 500 ₽ по городу. Доставка в течение 2–4 дней. Подъём на этаж — отдельно: вручную 7 ₽/кг за каждый этаж, грузовым лифтом 14 ₽/кг.</p></div>
    <div class="info-card reveal">${icon('pin')}<h3>Ленинградская область</h3><p>От 2 800 ₽ в зависимости от расстояния от КАД. Согласуем время за день и предупредим, когда выедем.</p></div>
    <div class="info-card reveal">${icon('tools')}<h3>Сборка</h3><p>5% от стоимости мебели. Собираем в день доставки, выравниваем и настраиваем доводчики.</p></div>
    <div class="info-card reveal">${icon('box')}<h3>Россия</h3><p>Транспортной компанией от 4 500 ₽. Рассчитаем доставку до двери, при необходимости подберём надёжную упаковку для дерева.</p></div>
    <div class="info-card reveal">${icon('shield')}<h3>Гарантия</h3><p>${SITE.warranty} на корпус и фурнитуру, срок службы — от 10 до 20 лет. Подскажем по уходу и сервису.</p></div>
  </div>

  <div class="section-head">
    <div>
      <span class="kicker">Стоимость</span>
      <h2 style="margin-top:16px">Прозрачные цены без «сюрпризов»</h2>
    </div>
  </div>
  <div class="tablewrap" style="margin-bottom:64px">
    <table class="price-table">
      <thead>
        <tr><th>Услуга</th><th>СПб</th><th>ЛО</th><th>Стоимость</th></tr>
      </thead>
      <tbody>
        <tr><td>Доставка мебели</td><td>по городу</td><td>до 30 км от КАД</td><td>2 500 – 2 800 ₽</td></tr>
        <tr><td>Подъём на этаж — вручную, за каждый этаж</td><td>СПб</td><td>ЛО</td><td>7 ₽/кг</td></tr>
        <tr><td>Подъём на этаж — грузовым лифтом</td><td>СПб</td><td>ЛО</td><td>14 ₽/кг</td></tr>
        <tr><td>Сборка и установка</td><td>в день доставки</td><td>в день доставки</td><td>5% от стоимости мебели</td></tr>
        <tr><td>Доставка по России</td><td>до терминала ТК</td><td>до двери</td><td>от 4 500 ₽</td></tr>
        <tr><td>Вынос старой мебели</td><td>при согласовании</td><td>при согласовании</td><td>от 1 200 ₽</td></tr>
      </tbody>
    </table>
  </div>

  <div class="section-head">
    <div>
      <span class="kicker">Как это работает</span>
      <h2 style="margin-top:16px">Пять шагов до собранной мебели</h2>
    </div>
  </div>
  <div class="steps" style="margin-bottom:64px">
    <div class="step reveal"><h3>Заявка</h3><p>Пишете или звоните: уточняем модели, адрес и удобные даты.</p></div>
    <div class="step reveal"><h3>Расчёт</h3><p>Считаем мебель, доставку и сборку, фиксируем цену и срок в заказе.</p></div>
    <div class="step reveal"><h3>Подготовка</h3><p>Проверяем комплектацию, упаковываем дерево и согласуем день доставки.</p></div>
    <div class="step reveal"><h3>Доставка</h3><p>Привозим в интервал 3 часа, поднимаем на этаж и заносим в квартиру.</p></div>
    <div class="step reveal"><h3>Сборка</h3><p>Собираем, выравниваем, убираем упаковку и показываем уход за деревом.</p></div>
  </div>

  <div class="section-head">
    <div>
      <span class="kicker">Вопросы и ответы</span>
      <h2 style="margin-top:16px">Часто спрашивают</h2>
    </div>
  </div>
  <div class="acc" style="max-width:900px">
    <div class="acc__item is-open">
      <button class="acc__btn" type="button">Можно ли посмотреть мебель перед покупкой? ${icon('plus')}</button>
      <div class="acc__body"><p>Да, в шоуруме стоят предметы коллекций «Берген» и «Сильвия»: стол и шкаф-витрина «Берген», кровать, комод, шкаф и тумба «Сильвия». Можно открыть ящики, потрогать шпон и сравнить оттенки. «Флоренцию» и «Космо» привозим под заказ. Запишитесь заранее — подготовим образцы отделки.</p></div>
    </div>
    <div class="acc__item">
      <button class="acc__btn" type="button">Что если мебель не встанет в интерьер? ${icon('plus')}</button>
      <div class="acc__body"><p>Покажем мебель вживую и подготовим образцы отделки — размеры и оттенки сверяем ещё до заказа, чтобы предмет точно встал в интерьер. Если что-то не подойдёт, подберём другой размер или предмет из коллекции.</p></div>
    </div>
    <div class="acc__item">
      <button class="acc__btn" type="button">Как ухаживать за мебелью? ${icon('plus')}</button>
      <div class="acc__body"><p>Достаточно сухой или слегка влажной ткани и мягкого средства без абразивов. Акриловое покрытие защищает дерево от воды, солнца и истирания, но не любит долгого контакта с влагой. Раз в год можно обновлять поверхность воском — подскажем, каким.</p></div>
    </div>
    <div class="acc__item">
      <button class="acc__btn" type="button">Сколько ждать заказ? ${icon('plus')}</button>
      <div class="acc__body"><p>Позиции со склада в шоуруме — 2–4 дня. Изготовление под размер — от 3 недель. Точный срок фиксируем в заказе до оплаты.</p></div>
    </div>
  </div>
</div>
${consultForm('Нужна доставка в нестандартный дом или лифт?')}
`
});

/* ------------------------------------------------------------------- о салоне */
const aboutPage = () => page({
  title: 'О салоне МРУМ — мебельный салон премиум-класса',
  description: 'МРУМ — официальный представитель мебельной фабрики «Свобода» в Санкт-Петербурге (ТЦ «Круиз», Комендантский пр.): мебель из массива и шпона, коллекции «Берген», «Сильвия», «Флоренция» и «Космо», собственная доставка и сборка, гарантия 18 месяцев.',
  current: 'about',
  path: 'about.html',
  jsonld: ld(crumbLd([['index.html', 'Главная'], ['about.html', 'О салоне']])),
  body: `
<div class="wrap">
  ${crumbs([['index.html', 'Главная'], ['about.html', 'О салоне']])}
  <div class="page-head">
    <span class="kicker">О салоне</span>
    <h1>Мебель, за которую отвечаем именем</h1>
    <p class="lead">МРУМ — мебельный салон в Санкт-Петербурге, в ТЦ «Круиз» на Комендантском проспекте. Мы работаем с мебелью фабрики в четырёх коллекциях: американская классика «Берген» и светлая «Сильвия» — часть предметов стоит в зале, остальное привозим под заказ; «Флоренцию» и «Космо» тоже делаем под заказ. Не распыляемся на сотни моделей — доводим до ума те, что предлагаем.</p>
  </div>

  <div class="split" style="margin-bottom:80px">
    <div class="split__media reveal"><img src="assets/img/showroom-real.jpg" alt="Зал салона МРУМ в ТЦ «Круиз» с мебелью из массива" loading="lazy"></div>
    <div>
      <span class="kicker">Наш подход</span>
      <h2 style="margin-top:16px">Дерево вместо плёнки, сервис вместо формальностей</h2>
      <p class="lead" style="margin-top:18px">МРУМ — не сетевой магазин, а небольшой салон при фабрике: мы сами выбираем, что поставить в зал, сами привозим и собираем. Всё, что стоит в зале ТЦ «Круиз», можно открыть, потрогать шпон и сравнить два оттенка дерева рядом. Остальные позиции коллекций привозим под заказ по цене фабрики.</p>
      <div class="stats" style="margin-top:34px">
        <div class="stat"><b>4</b><span>коллекции фабрики — в зале и под заказ</span></div>
        <div class="stat"><b>18</b><span>месяцев гарантии на каждую покупку</span></div>
        <div class="stat"><b>2 500 ₽</b><span>доставка по Санкт-Петербургу</span></div>
      </div>
    </div>
  </div>

  <div class="section-head">
    <div>
      <span class="kicker">Принципы</span>
      <h2 style="margin-top:16px">Четыре правила салона МРУМ</h2>
    </div>
  </div>
  <div class="features" style="margin-bottom:80px">
    <div class="feature reveal">${icon('leaf')}<h3>Только натуральные материалы</h3><p>Шпон ясеня и дуба, массив дерева. Мы не продаём «под дерево» и не прячем ДСП под плёнкой.</p></div>
    <div class="feature reveal">${icon('ruler')}<h3>Размеры под ваш интерьер</h3><p>Проверяем габариты по плану комнаты, помогаем расставить мебель и при необходимости дорабатываем размеры.</p></div>
    <div class="feature reveal">${icon('tools')}<h3>Своя доставка и сборка</h3><p>Никаких сторонних служб: привозят и собирают наши мастера, они же отвечают за качество.</p></div>
    <div class="feature reveal">${icon('shield')}<h3>Гарантия и уход</h3><p>Гарантия ${SITE.warranty}, срок службы — от 10 до 20 лет, и подсказки по уходу за деревом.</p></div>
  </div>

  <div class="section-head" id="factory" style="scroll-margin-top:120px">
    <div>
      <span class="kicker">Фабрика «Свобода»</span>
      <h2 style="margin-top:16px">Мебель, которую делает фабрика с 1910 года</h2>
      <p class="lead">МРУМ — официальный представитель мебельной фабрики «Свобода» в Санкт-Петербурге. Мы работаем напрямую с производством: продаём её мебель по цене фабрики и отвечаем за неё своей гарантией, без наценки посредников.</p>
    </div>
  </div>
  <div class="split" style="margin-bottom:56px">
    <div class="split__media reveal"><img src="assets/img/bergen-living.jpg" alt="Мебель фабрики «Свобода» в интерьере" loading="lazy"></div>
    <div>
      <p class="lead" style="margin-top:0">Мебельная фабрика «Свобода» работает в Рыбинске Ярославской области с 1910 года — больше века. В её коллекциях сочетаются традиции итальянской классики, американская практичность и лаконичность испанского стиля, а производство построено по итальянским стандартам, которые фабрика внедрила в России вместе с европейскими дизайн-бюро и инжиниринговыми компаниями.</p>
      <p style="margin-top:16px">Ассортимент фабрики — более 800 предметов мебели, межкомнатных дверей и готовых интерьерных решений: спальни, гостиные, прихожие и кабинеты. В линейке шкафы, комоды, тумбы, витрины, столы, зеркала и стеновые панели.</p>
      <p style="margin-top:16px">Мебель делают из ценных пород древесины — дуба, ясеня и вишни. Сушка, раскрой и покраска выполняются на оборудовании ведущих европейских брендов, включая Holzma и Giardina. Поэтому одна и та же модель остаётся ровной по качеству и служит годами, а не теряет вид через пару сезонов.</p>
      <p style="margin-top:16px">Официальный сайт производителя — <a href="https://svobodarybinsk.ru/" target="_blank" rel="noopener">svobodarybinsk.ru</a>: каталог, коллекции, отделки и адреса фирменных шоурумов фабрики «Свобода».</p>
    </div>
  </div>
  <div class="features" style="margin-bottom:80px">
    <div class="feature reveal">${icon('star')}<h3>Больше века истории</h3><p>Фабрика основана в Рыбинске в 1910 году и выпускает мебель до сих пор — одна из старейших мебельных фабрик России.</p></div>
    <div class="feature reveal">${icon('box')}<h3>Более 800 предметов</h3><p>Спальни, гостиные, прихожие и кабинеты, а также межкомнатные двери и стеновые панели.</p></div>
    <div class="feature reveal">${icon('leaf')}<h3>Ценные породы дерева</h3><p>Дуб, ясень и вишня: шпон и массив, а не плёнка «под дерево» на ДСП.</p></div>
    <div class="feature reveal">${icon('spark')}<h3>Итальянские стандарты</h3><p>Европейские технологии и оборудование Holzma и Giardina: стабильное качество и долговечность.</p></div>
  </div>

  <div class="section-head">
    <div>
      <span class="kicker">Фото салона</span>
      <h2 style="margin-top:16px">Как выглядит зал МРУМ</h2>
      <p class="lead">Реальные фотографии салона в ТЦ «Круиз»: спальни, гостиные, шкафы, витрины и кухни — всё можно увидеть и потрогать вживую.</p>
    </div>
  </div>
  <div class="gallery-real" style="margin-bottom:80px">
    <figure class="gallery-real__wide reveal"><img src="assets/img/gallery/01-salon.jpg" alt="Мебельный салон МРУМ в ТЦ «Круиз»" loading="lazy"><figcaption>Салон МРУМ, ТЦ «Круиз», 2 этаж</figcaption></figure>
    <figure class="reveal"><img src="assets/img/gallery/12-vhod-svet.jpg" alt="Вход в салон МРУМ" loading="lazy"><figcaption>Вход в салон</figcaption></figure>
    <figure class="reveal"><img src="assets/img/gallery/11-vhod-mebelrum.jpg" alt="Вывеска «МЕБЕЛЬРУМ»" loading="lazy"><figcaption>Вывеска «МЕБЕЛЬРУМ»</figcaption></figure>
    <figure class="reveal"><img src="assets/img/gallery/13-zal-vhod.jpg" alt="Зал салона у входа" loading="lazy"><figcaption>Зал у входа</figcaption></figure>
    <figure class="reveal"><img src="assets/img/gallery/14-zal.jpg" alt="Общий вид зала салона" loading="lazy"><figcaption>Общий вид зала</figcaption></figure>
    <figure class="reveal"><img src="assets/img/gallery/10-zal.jpg" alt="Торговый зал МРУМ" loading="lazy"><figcaption>Торговый зал</figcaption></figure>
    <figure class="reveal"><img src="assets/img/gallery/02-salon-vitrina.jpg" alt="Витрины и шкафы в салоне" loading="lazy"><figcaption>Витрины и шкафы</figcaption></figure>
    <figure class="reveal"><img src="assets/img/gallery/05-gostinaya-svet.jpg" alt="Витрина-горка из массива" loading="lazy"><figcaption>Витрина-горка</figcaption></figure>
    <figure class="reveal"><img src="assets/img/gallery/06-vitrina.jpg" alt="Шкаф-витрина из массива" loading="lazy"><figcaption>Витрина</figcaption></figure>
    <figure class="reveal"><img src="assets/img/gallery/15-vitrina-uglovaya.jpg" alt="Угловая витрина-горка" loading="lazy"><figcaption>Угловая витрина</figcaption></figure>
    <figure class="reveal"><img src="assets/img/gallery/16-vitrina-steklo.jpg" alt="Витрина со стеклянными дверцами" loading="lazy"><figcaption>Витрина со стеклом</figcaption></figure>
    <figure class="reveal"><img src="assets/img/gallery/17-bufet-massiv.jpg" alt="Буфет из массива" loading="lazy"><figcaption>Буфет</figcaption></figure>
    <figure class="reveal"><img src="assets/img/gallery/18-servant.jpg" alt="Сервант со стеклом" loading="lazy"><figcaption>Сервант</figcaption></figure>
    <figure class="reveal"><img src="assets/img/gallery/21-shkafy-vitriny.jpg" alt="Шкафы-витрины в салоне" loading="lazy"><figcaption>Шкафы-витрины</figcaption></figure>
    <figure class="reveal"><img src="assets/img/gallery/09-shkafy.jpg" alt="Шкафы и стенки в салоне" loading="lazy"><figcaption>Шкафы и стенки</figcaption></figure>
    <figure class="reveal"><img src="assets/img/gallery/19-komod.jpg" alt="Комод с ящиками" loading="lazy"><figcaption>Комод</figcaption></figure>
    <figure class="reveal"><img src="assets/img/gallery/20-tryumo.jpg" alt="Трюмо с зеркалом" loading="lazy"><figcaption>Трюмо с зеркалом</figcaption></figure>
    <figure class="reveal"><img src="assets/img/gallery/04-gostinaya.jpg" alt="Гостиная из массива" loading="lazy"><figcaption>Гостиная</figcaption></figure>
    <figure class="reveal"><img src="assets/img/gallery/03-spalnya.jpg" alt="Спальный гарнитур в салоне МРУМ" loading="lazy"><figcaption>Спальня</figcaption></figure>
    <figure class="reveal"><img src="assets/img/gallery/22-spalnya-krovat.jpg" alt="Кровать с тумбами" loading="lazy"><figcaption>Кровать и тумбы</figcaption></figure>
    <figure class="reveal"><img src="assets/img/gallery/23-spalnya-tryumo.jpg" alt="Спальня с трюмо" loading="lazy"><figcaption>Спальня с трюмо</figcaption></figure>
    <figure class="reveal"><img src="assets/img/gallery/08-obedennaya.jpg" alt="Кровать в спальном гарнитуре" loading="lazy"><figcaption>Спальня — кровать</figcaption></figure>
    <figure class="reveal"><img src="assets/img/gallery/07-kuhnya.jpg" alt="Кухонный гарнитур в салоне" loading="lazy"><figcaption>Кухня</figcaption></figure>
    <figure class="reveal"><img src="assets/img/gallery/24-kuhnya-temnaya.jpg" alt="Тёмная кухня в салоне" loading="lazy"><figcaption>Кухня — тёмная</figcaption></figure>
    <figure class="reveal"><img src="assets/img/gallery/25-kuhnya-svetlaya.jpg" alt="Светлая кухня в салоне" loading="lazy"><figcaption>Кухня — светлая</figcaption></figure>
    <figure class="reveal"><img src="assets/img/gallery/26-kuhnya-uglovaya.jpg" alt="Угловая кухня" loading="lazy"><figcaption>Угловая кухня</figcaption></figure>
    <figure class="reveal"><img src="assets/img/gallery/27-kuhnya-derevo.jpg" alt="Кухня с деревянными фасадами" loading="lazy"><figcaption>Кухня с деревянными фасадами</figcaption></figure>
  </div>

  <div class="section-head">
    <div>
      <span class="kicker">Шоурум</span>
      <h2 style="margin-top:16px">Заходите посмотреть вживую</h2>
    </div>
  </div>
  <div class="banner reveal">
    <span class="banner__veil"></span>
    <div>
      <p class="quote" style="color:#F3EADA;border-color:var(--brass-l)">«Мебель выбирают руками, а не по фото. Поэтому в зале стоят образцы коллекций «Берген» и «Сильвия» — можно открыть ящик, потрогать шпон и сравнить два оттенка дерева рядом».</p>
      <p class="lead" style="margin-top:22px">Команда салона МРУМ</p>
      <ul class="banner__list">
        <li>${icon('pin')}<span>${SITE.address}</span></li>
        <li>${icon('clock')}<span>${SITE.hours}</span></li>
        <li>${icon('gift')}<span>Скидка 5% при заказе в день визита, кофе — бесплатно</span></li>
      </ul>
    </div>
    <div class="banner__card">
      <h3>Записаться в шоурум</h3>
      <p>Пришлём адрес, подскажем, как добраться, и подготовим образцы отделки.</p>
      <div class="row">${icon('phone')}<a href="tel:${SITE.phoneHref}">${SITE.phone}</a></div>
      <div class="row">${icon('mail')}<a href="mailto:${SITE.email}">${SITE.email}</a></div>
      <a class="btn btn--brass btn--wide" style="margin-top:22px" href="contacts.html">Оставить заявку</a>
    </div>
  </div>
</div>
${consultForm()}
`
});

/* ------------------------------------------------------------------ контакты */
const contactsPage = () => page({
  title: 'Контакты и шоурум — МРУМ',
  description: `Мебельный салон МРУМ: ${SITE.address}. Телефон ${SITE.phone}, почта ${SITE.email}. ${SITE.hours}.`,
  current: 'contacts',
  path: 'contacts.html',
  jsonld: ld(crumbLd([['index.html', 'Главная'], ['contacts.html', 'Контакты']])),
  body: `
<div class="wrap">
  ${crumbs([['index.html', 'Главная'], ['contacts.html', 'Контакты']])}
  <div class="page-head">
    <span class="kicker">Контакты</span>
    <h1>Шоурум и связь с салоном</h1>
    <p class="lead">Звоните, пишите или приезжайте в шоурум: образцы коллекций «Берген» и «Сильвия» стоят в зале, остальные позиции привозим под заказ. Запишем удобное время и подготовим образцы отделки.</p>
  </div>

  <div class="info-grid" style="margin-bottom:44px">
    <div class="info-card reveal">${icon('phone')}<h3>Телефон</h3><p><a href="tel:${SITE.phoneHref}">${SITE.phone}</a><br>Перезвоним в течение 15 минут в рабочие часы.</p></div>
    <div class="info-card reveal">${icon('mail')}<h3>Почта</h3><p><a href="mailto:${SITE.email}">${SITE.email}</a><br>Пришлите план комнаты — посчитаем комплект.</p></div>
    <div class="info-card reveal">${icon('pin')}<h3>Адрес</h3><p>${SITE.address}</p></div>
    <div class="info-card reveal">${icon('clock')}<h3>Часы работы</h3><p>${SITE.hours}<br>Без выходных, включая праздники.</p></div>
  </div>

  <div class="mapbox mapbox--photo reveal" style="margin-bottom:80px">
    <a class="mapbox__photo-link" href="${SITE.mapUrl}" target="_blank" rel="noopener" aria-label="Открыть расположение салона на карте">
      <img src="assets/img/map-kruiz.jpg" alt="Салон МРУМ в ТЦ «Круиз», Комендантский проспект, 4к2 — карта" loading="lazy">
    </a>
    <div class="mapbox__pin"><b>МРУМ в ТЦ «Круиз»</b>2 этаж, секция 212<br>${SITE.metro}</div>
    <a class="mapbox__route" href="${SITE.mapUrl}" target="_blank" rel="noopener">${icon('pin')}Открыть на карте</a>
  </div>

  <h2 style="margin:0 0 22px">Как добраться до салона</h2>
  <div class="info-grid" style="margin-bottom:56px">
    <div class="info-card reveal">${icon('pin')}<h3>Метро</h3><p>${SITE.metro} — около 7 минут пешком. Рядом также станция «Пионерская».</p></div>
    <div class="info-card reveal">${icon('truck')}<h3>На машине</h3><p>ТЦ «Круиз», Комендантский проспект, 4к2, парковка у входа. Из Приморского, Выборгского и Калининского районов — прямо по Комендантскому проспекту.</p></div>
    <div class="info-card reveal">${icon('clock')}<h3>Визит</h3><p>${SITE.hours}, без выходных. Образцы коллекций «Берген» и «Сильвия» стоят в зале.</p></div>
  </div>

  <div class="reviews-cta reveal" style="margin-bottom:56px">
    <p>Приезжайте в шоурум — покажем мебель вживую и поможем собрать комплект. Если вы уже наш клиент, оставьте отзыв: это помогает другим покупателям выбрать дерево.</p>
    <a class="btn btn--brass" href="${SITE.reviewsUrl}" target="_blank" rel="noopener">${icon('star')}Оставить отзыв на Яндекс.Картах</a>
  </div>

  <div class="consult reveal">
    <div>
      <span class="kicker">Заявка в салон</span>
      <h2 style="margin-top:16px">Оставьте заявку — перезвоним</h2>
      <p class="lead" style="margin-top:14px">Напишите, что ищете, или пришлите размеры комнаты. Ответим в течение рабочего дня, подберём варианты и посчитаем стоимость с доставкой и сборкой.</p>
      <ul class="pdp__ticks" style="margin-top:26px">
        <li>${icon('phone')}<span><a href="tel:${SITE.phoneHref}">${SITE.phone}</a> — ${SITE.hours.toLowerCase()}</span></li>
        <li>${icon('mail')}<span><a href="mailto:${SITE.email}">${SITE.email}</a> — отвечаем в течение дня</span></li>
        <li>${icon('pin')}<span>${SITE.addressShort}</span></li>
      </ul>
    </div>
    <form class="form js-form" novalidate>
      <div class="field">
        <label for="k-name">Имя</label>
        <input class="input" id="k-name" name="name" type="text" placeholder="Как к вам обращаться" required>
        <span class="form__err">Укажите имя</span>
      </div>
      <div class="field">
        <label for="k-phone">Телефон</label>
        <input class="input" id="k-phone" name="phone" type="tel" placeholder="+7 (___) ___-__-__" required>
        <span class="form__err">Нужен телефон для ответа</span>
      </div>
      <div class="field">
        <label for="k-msg">Сообщение</label>
        <textarea class="input" id="k-msg" name="message" placeholder="Что ищете, размеры комнаты, удобное время визита"></textarea>
      </div>
      <label class="check"><input type="checkbox" checked> <span>Согласен на обработку персональных данных</span></label>
      <button class="btn btn--brass btn--wide" type="submit">Отправить заявку</button>
      <div class="form__ok">Спасибо! Заявка отправлена. Если удобнее написать — ${SITE.email}.</div>
    </form>
  </div>
</div>
`
});

/* ---------------------------------------------------------------- 404 */
const notFoundPage = () => page({
  title: 'Страница не найдена — МРУМ',
  description: 'Такой страницы нет. Вернитесь в каталог мебели МРУМ или свяжитесь с салоном — подскажем и подберём.',
  current: '',
  path: '404.html',
  robots: 'noindex,follow',
  body: `
<div class="wrap">
  <div class="page-head">
    <span class="kicker">Ошибка 404</span>
    <h1>Страница не найдена</h1>
    <p class="lead">Возможно, адрес устарел или в ссылке опечатка. Вся мебель четырёх коллекций — в каталоге, а мы всегда на связи и подскажем.</p>
    <div class="hero__actions">
      <a class="btn btn--brass" href="catalog.html">Смотреть каталог ${icon('arrow')}</a>
      <a class="btn btn--ghost" href="index.html">На главную</a>
    </div>
  </div>
</div>`
});

/* ---------------------------------------------------- данные для корзины (js) */
const productsJs = () => {
  const data = {};
  PRODUCTS.forEach((p) => {
    data[p.id] = {
      id: p.id,
      title: p.title,
      art: p.art,
      collection: COLLECTIONS[p.collection].name,
      color: p.color,
      price: promoOn() ? promoPrice(p.price) : p.price,
      oldPrice: promoOn() ? p.price : (p.oldPrice || null),
      dims: p.dims,
      image: p.images[0].src,
      url: productUrl(p)
    };
  });
  return `/* Сгенерировано автоматически (tools/build.js). Не правьте вручную —
   меняйте data/catalog.js и пересобирайте: node tools/build.js */
window.MROOM_PRODUCTS = ${JSON.stringify(data, null, 2)};
`;
};

/* --------------------------------------------------------------------- FAQ */
/* Частые вопросы: блок «вопрос-ответ» + микроразметка FAQPage (помогает сниппету).
   faqLd() отдаёт разметку, faqBlock() — видимый аккордеон на странице. */
const faqLd = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: items.map(({ q, a }) => ({
    '@type': 'Question',
    name: q,
    acceptedAnswer: {
      '@type': 'Answer',
      text: String(a).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
    }
  }))
});

const faqBlock = (items, heading = 'Частые вопросы') => (!items || !items.length) ? '' : `
<section class="section section--tight">
  <div class="wrap">
    <div class="section-head">
      <div>
        <span class="kicker">Вопросы и ответы</span>
        <h2 style="margin-top:16px">${heading}</h2>
      </div>
    </div>
    <div class="faq">
${items.map(({ q, a }) => `      <details class="faq__item">
        <summary class="faq__q">${q}</summary>
        <div class="faq__a">${a}</div>
      </details>`).join('\n')}
    </div>
  </div>
</section>`;

/* Минимальные цены по категориям — для текста «от …». */
const minPriceOf = (cat) => Math.min(...PRODUCTS.filter((p) => p.category === cat).map((p) => p.price));

/* Вопросы на главной — про покупку в целом. */
const HOME_FAQ = [
  { q: 'Сколько стоит мебель из массива в МРУМ?', a: `Цена зависит от размера, наполнения и материала фасадов. Столы и консоли — от ${money(promoPrice(minPriceOf('stoly')))}, комоды — от ${money(promoPrice(minPriceOf('komody')))}, кровати — от ${money(promoPrice(minPriceOf('krovati')))}, шкафы и витрины — от ${money(promoPrice(minPriceOf('shkafy')))}. Мы продаём по цене фабрики, без наценки посредников; точную стоимость считаем под вашу комнату.` },
  { q: 'Можно ли заказать мебель под нестандартные размеры?', a: `Да. Корпусную мебель делаем под ваш проём и высоту потолка: позиции со склада привозим за 2–4 дня, изготовление нестандарта занимает от 3 недель. Точный срок фиксируем в заказе до оплаты.` },
  { q: 'Можно ли посмотреть мебель вживую?', a: `Да, часть коллекций «Берген» и «Сильвия» стоит в зале в ТЦ «Круиз» на Комендантском проспекте, 4к2 (2 этаж, секция 212). Открываем ящики, даём сравнить оттенки дерева. Работаем ежедневно с 11:00 до 19:00 — подробнее на странице <a href="contacts.html">«Контакты и шоурум»</a>.` },
  { q: 'Сколько стоит доставка и подъём на этаж?', a: `Доставка по Санкт-Петербургу — 2 500 ₽. Подъём на этаж — 7 ₽ за кг вручную или 14 ₽ за кг лифтом. Привозим и собираем своими мастерами в день доставки.` },
  { q: 'Какая гарантия и срок службы?', a: `Гарантия на мебель — 18 месяцев. При правильном уходе мебель из массива служит 10–20 лет и дольше. Как сохранить дерево — в статье <a href="statya-uhod-za-mebelyu-iz-massiva.html">об уходе за массивом</a>.` },
  { q: 'Как заказать и оплатить?', a: `Оставьте заявку на сайте или позвоните — подберём предметы, посчитаем комплект и зафиксируем цену. Работаем с наличными, банковской картой и безналичным расчётом. Мебель продаём по цене фабрики.` }
];

/* Вопросы для каждой коллекции. */
const COLL_FAQ = {
  bergen: [
    { q: 'Из чего сделана мебель «Берген»?', a: `Корпус и фасады — шпон ясеня и массив дерева, без плёночных «имитаций». Фурнитура — доводчики на ящиках и дверях, латунные ручки, регулируемые опоры.` },
    { q: 'В каких оттенках бывает «Берген»?', a: `Доступны четыре отделки: белый ясень, латте, медовый и тёмный. Оттенок дерева на экране всегда выглядит иначе — приезжайте сравнить образцы вживую.` },
    { q: 'Есть ли «Берген» в наличии в салоне?', a: `Часть линейки стоит в шоуруме в ТЦ «Круиз» на Комендантском проспекте — можно открыть ящики и потрогать шпон. Позиции со склада привозим за 2–4 дня.` },
    { q: 'Можно ли заказать «Берген» под нестандартные размеры?', a: `Да, шкафы и витрины делаем под ваш проём и высоту потолка. Изготовление нестандарта занимает от 3 недель; срок фиксируем в заказе.` },
    { q: 'Сколько стоит доставка и сборка в Санкт-Петербурге?', a: `Доставка — 2 500 ₽, подъём на этаж — 7 ₽/кг вручную или 14 ₽/кг лифтом. Привозим и собираем своими мастерами в день доставки, гарантия 18 месяцев.` }
  ],
  sylvia: [
    { q: 'Что входит в коллекцию «Сильвия»?', a: `Всё для квартиры: шкафы и витрины, комоды, кровати с прикроватными тумбами, обеденные и журнальные столы, зеркала и винотека. Предметы одной линейки легко дополняют друг друга.` },
    { q: 'Какие отделки доступны у «Сильвии»?', a: `Светлый ясень, орех Милано и тёмный орех. Латунные ручки и наконечники ножек подчёркивают неоклассику.` },
    { q: 'Это массив или шпон?', a: `Корпус — на шпоне, фасады и несущие детали — из массива. Натуральные материалы без плёночных «имитаций»; подробнее — в статье <a href="statya-massiv-ili-shpon.html">«Массив или шпон»</a>.` },
    { q: 'Можно ли собрать спальню целиком?', a: `Да, «Сильвия» хорошо собирается в полный комплект: кровать, две тумбы, комод, шкаф и зеркало. Замерщик сверит габариты, чтобы всё встало по месту.` },
    { q: 'Как заказать и сколько ждать?', a: `Позиции со склада привозим за 2–4 дня, нестандарт изготавливаем от 3 недель. Доставка по Санкт-Петербургу — 2 500 ₽, цена фабрики без наценки.` }
  ],
  florence: [
    { q: 'Чем «Флоренция» отличается от других коллекций?', a: `Это итальянская классика: резные филёнчатые фасады, точёные карнизы и латунная фурнитура. Подходит для парадной гостиной, библиотеки и спальни.` },
    { q: 'Какие отделки есть у «Флоренции»?', a: `Белый ясень (Bianco) и вишня (Ciliegio). Оба варианта с матовым защитным покрытием, которое не боится воды и вытирания.` },
    { q: 'Есть ли библиотеки и витрины с подсветкой?', a: `Да, в коллекции есть библиотеки 2–5-дверные, витрины с подсветкой и стеклянными дверцами, а также комоды, кровати, письменные столы и зеркала.` },
    { q: 'Можно ли заказать «Флоренцию» под нестандартную стену?', a: `Да, корпусную мебель делают под ваш проём и высоту потолка: изготовление от 3 недель. Посмотреть отделки вживую стоит в шоуруме.` },
    { q: 'Сколько стоит доставка и сборка?', a: `Доставка по Санкт-Петербургу — 2 500 ₽, подъём — 7 ₽/кг вручную или 14 ₽/кг лифтом. Привозим и собираем в день доставки, гарантия 18 месяцев.` }
  ],
  cosmo: [
    { q: 'В чём стиль коллекции «Космо»?', a: `Современный минимализм: гладкие матовые фасады спокойного светло-серого оттенка, ровные линии и тёплое дерево в ножках и ручках. Без лишнего декора.` },
    { q: 'Что есть в коллекции «Космо»?', a: `Шкафы и витрины со стеклянными дверями, комоды, тумбы ТВ и прикроватные, кровати с мягким изголовьем, консольный стол, пуфы и круглое зеркало.` },
    { q: 'Подойдёт ли «Космо» для небольшой квартиры?', a: `Да: узкие комоды и тумбы, компактные пуфы и консоль помогают собрать интерьер на небольшой площади, не перегружая его.` },
    { q: 'Можно ли подобрать размеры под комнату?', a: `Да, размеры и наполнение подбираем под вашу комнату. Нестандарт изготавливаем от 3 недель, позиции со склада привозим за 2–4 дня.` },
    { q: 'Сколько стоит доставка и сборка?', a: `Доставка по Санкт-Петербургу — 2 500 ₽, подъём — 7 ₽/кг вручную или 14 ₽/кг лифтом. Собираем в день доставки своими мастерами, гарантия 18 месяцев.` }
  ]
};

/* ------------------------------------------------------------------- статьи */
/* Экспертные тексты под поисковые запросы и для доверия покупателей. */
const ARTICLES = [
  {
    slug: 'statya-kak-vybrat-shkaf-iz-massiva.html',
    title: 'Как выбрать шкаф из массива под заказ в Санкт-Петербурге — советы МРУМ',
    h1: 'Как выбрать шкаф из массива под заказ',
    description: 'Как выбрать шкаф из массива под заказ: размеры и планировка, наполнение, глубина и двери, отделка дерева. Советы мебельного салона МРУМ в Санкт-Петербурге.',
    lead: 'Шкаф из массива делают под конкретную стену и конкретную семью, поэтому важно правильно определить размеры, собрать наполнение и выбрать дерево. Разбираем по шагам, на что смотреть, чтобы шкаф служил двадцать лет и не мешал.',
    date: '2026-12-28',
    dateText: 'декабрь 2026',
    read: '6 минут чтения',
    sections: [
      { h2: 'Сначала — размеры и планировка', html: `<p>Замеряйте не «на глаз», а по трём точкам: у пола, на уровне пояса и под потолком. Стены и потолки почти всегда неровные, а корпусной шкаф жёсткий: разница в пару сантиметров решается монтажом, но её нужно заложить заранее. Обязательно отметьте плинтус, розетки, радиатор, выключатели и наличники двери.</p><p>Отдельно посчитайте, сколько нужно места перед шкафом. Распашным дверям — не меньше глубины двери с запасом, раздвижным хватит полметра. Если шкаф до самого потолка, оставьте небольшой зазор для монтажа и вентиляции.</p>` },
      { h2: 'Наполнение: штанги, полки и ящики', html: `<p>Правильное наполнение важнее внешнего вида. Посчитайте, сколько у вас вешалок: длинная одежда требует секции с высокой штангой, рубашки и блузки — короткой в два уровня. Выдвижные ящики держат мелочи, а полки подходят для сложенных вещей и обуви.</p><ul><li>штанга для длинной одежды — высота около 1500 мм;</li><li>две короткие штанги друг над другом — по 900–1000 мм;</li><li>глубина под плечики — минимум 560 мм;</li><li>полки — 350–400 мм, чтобы помещались стопки и коробки.</li></ul><p>Загляните в свой нынешний шкаф и честно оцените, чего в нём не хватает: чаще всего это место под длинные платья, ящики для белья и высота под обувь.</p>` },
      { h2: 'Глубина, высота и двери', html: `<p>Шкаф под вешалки не имеет смысла делать уже 560 мм — плечики просто не встанут. Высота зависит от потолка: чем выше, тем полезнее антресоли. Двери бывают распашные, раздвижные и подъёмные. Распашные открывают весь проём сразу и дешевле, раздвижные экономят место, но требуют направляющих и занимают пару сантиметров по бокам.</p><p>Для узких коридоров и спален часто выбирают комбинацию: часть — распашные дверцы, часть — открытые секции и ящики. Такой шкаф выглядит легче и им удобнее пользоваться.</p>` },
      { h2: 'Материал: массив и шпон', html: `<p>Корпус делают из шпона или массива на каркасе, фасады — из массива, шпона или МДФ со шпоном. Цельный массив прочнее и «дышит», шпон позволяет сделать идеально ровный фасад и стабильный цвет. Оба варианта натуральные: это дерево, а не плёнка «под дерево» на ДСП.</p><p>Мы не используем плёночные имитации: если фасад выглядит как дерево, он им и является. Про массив и шпон подробнее разбираем в <a href="statya-massiv-ili-shpon.html">отдельной статье</a>.</p>` },
      { h2: 'Отделка и цвет дерева', html: `<p>Дерево тонируют и покрывают лаком или акрилом. Покрытие должно быть матовым или полуматовым: оно не боится воды и вытирания, а со временем не покрывается «сеткой». Бесполезно выбирать оттенок по фото в интернете — цвет дерева всегда смотрится иначе вживую.</p><p>В коллекции «Берген» это тёплый медовый ясень, в «Сильвии» — светлый ясень, орех Милано и тёмный орех, в «Флоренции» — белый ясень и вишня. Возьмите дома свои вещи и приложите к образцам отделки: так вы не ошибётесь с тоном.</p>` },
      { h2: 'Сколько стоит и сколько ждать', html: `<p>Цена зависит от размера, наполнения и материала фасадов. Шкаф из массива заметно дороже ДСП, но и служит в разы дольше: срок службы качественного дерева — 10–20 лет, пока мебель из плёнки приходит в негодность за 5–7 лет. Мы продаём мебель по цене фабрики, без наценки посредников.</p><p>Позиции со склада в шоуруме привозим за 2–4 дня, изготовление нестандартных размеров занимает от 3 недель. Точный срок фиксируем в заказе до оплаты.</p>` },
      { h2: 'Почему стоит посмотреть шкаф вживую', html: `<p>Шкаф — крупная покупка на годы, поэтому один раз стоит приехать в зал. В шоуруме МРУМ в ТЦ «Круиз» на Комендантском проспекте можно открыть дверцы, потрогать шпон, сравнить два оттенка рядом и понять глубину. Это пять минут, которые экономят месяцы сомнений.</p><p>Подскажем, как нас найти: <a href="contacts.html">контакты и схема проезда</a>.</p>` },
    ]
  },
  {
    slug: 'statya-massiv-ili-shpon.html',
    title: 'Массив или шпон: что выбрать для мебели — сравнение от салона МРУМ',
    h1: 'Массив или шпон: что выбрать для мебели',
    description: 'Чем отличается массив дерева от шпона, что прочнее и долговечнее, где применяют каждый материал и как не спутать их с ДСП под плёнкой. Разбирает мебельный салон МРУМ.',
    lead: '«Массив» и «шпон» часто ставят рядом, но это разные материалы с разными свойствами. Разбираем, в чём разница, что лучше для фасадов и столешниц и как отличить настоящее дерево от плёнки на ДСП.',
    date: '2026-12-28',
    dateText: 'декабрь 2026',
    read: '5 минут чтения',
    sections: [
      { h2: 'Что такое массив', html: `<p>Массив — это цельная древесина. Из неё склеивают щиты нужной толщины (чтобы уменьшить коробление), из которых делают фасады, столешницы, ножки и каркасы. Массив прочный, его можно отреставрировать, зашкурить и перекрыть лаком заново — поэтому качественная мебель из массива живёт десятилетиями.</p><p>У массива есть особенность: дерево «дышит» и реагирует на влажность. Именно поэтому его склеивают в щиты и сушат по технологии — тогда мебель остаётся ровной.</p>` },
      { h2: 'Что такое шпон', html: `<p>Шпон — это тонкий срез натурального дерева (обычно 0,6 мм), который наклеивают на прочную ровную основу: МДФ или каркасный щит. Фасад получается идеально гладким, со стабильным одинаковым рисунком. На один фасад уходит меньше ценных пород, поэтому мебель со шпоном стоит разумнее.</p><p>Важно: шпон — это настоящее дерево. Он не «дешевле по качеству», а просто другой по технологии. Поэтому качественная мебель со шпоном внешне почти не отличается от массива.</p>` },
      { h2: 'Разница на практике', html: `<ul><li><strong>Прочность</strong>: массив прочнее, шпон на МДФ ровнее и не боится влажности так, как цельное дерево.</li><li><strong>Внешний вид</strong>: массив — живой рисунок и небольшие естественные отличия; шпон — ровный предсказуемый фасад.</li><li><strong>Цена</strong>: мебель со шпоном обычно дешевле, чем целиком из массива.</li><li><strong>Реставрация</strong>: массив можно шлифовать много раз, шпон — ограниченно.</li></ul><p>На вопрос «что лучше» честный ответ такой: и то и другое хорошо, если это настоящее дерево, а не плёнка. Выбор зависит от того, где предмет будет стоять и как вы планируете им пользоваться.</p>` },
      { h2: 'Где что применяют', html: `<p>Кровати, комоды, столы и ножки чаще делают из массива — эти детали несут нагрузку. Большие дверцы шкафов и витрин нередко делают со шпоном: так они остаются ровными и легче по весу. Внутри корпус часто собирают из шпонированного МДФ или ламинированного щита, а фасады — из массива и шпона.</p><p>В коллекциях фабрики «Свобода» натуральные материалы сочетаются именно по этому принципу: где нужна прочность — массив, где важна ровная плоскость — шпон.</p>` },
      { h2: 'Как не спутать с ДСП под плёнкой', html: `<p>Главный «обман» рынка — не шпон вместо массива, а ДСП с плёночным покрытием под дерево. Признаки простые: у плёнки рисунок повторяется почти без вариаций, край дверцы обёрнут плёнкой, а не показывает срез дерева, на сколах видна светлая стружка. Натуральное дерево на срезе имеет древесную текстуру, у него разная плотность и вес.</p><blockquote><p>Мы не продаём «под дерево»: если в описании указан массив или шпон, значит это настоящее дерево, а не имитация.</p></blockquote>` },
      { h2: 'Как выбрать', html: `<p>Если предмет несут нагрузки и вы хотите максимальный срок службы — берите массив. Если нужен ровный фасад, сложная форма и разумная цена — шпон. В обоих случаях проверяйте, из какого дерева сделана мебель: дуб, ясень и вишня ведут себя лучше, чем дешёвые породы.</p><p>Посмотреть и потрогать и массив, и шпон можно в нашем шоуруме — на <a href="catalog.html">страницах каталога</a> видно, где какой материал.</p>` },
    ]
  },
  {
    slug: 'statya-mebel-dlya-spalni-iz-massiva.html',
    title: 'Как собрать спальню из массива: полный комплект — МРУМ',
    h1: 'Как собрать спальню из массива: полный комплект',
    description: 'Из чего состоит спальня из массива: кровать, тумбы, шкаф, комод и зеркало. Как подобрать предметы в одном стиле и цвете дерева. Советы мебельного салона МРУМ.',
    lead: 'Спальня задаёт тон всему дому, и лучше собирать её из предметов одного характера и одного дерева. Разбираем, из чего состоит полный комплект, в каком порядке его покупать и как не ошибиться с оттенком.',
    date: '2026-12-28',
    dateText: 'декабрь 2026',
    read: '5 минут чтения',
    sections: [
      { h2: 'Кровать — основа спальни', html: `<p>Кровать покупают первой: под неё подбирают остальное. Решите размер — 160 или 180 см по ширине, — и место. Изголовье задаёт стиль: мягкое смотрится уютнее и современнее, деревянное с филёнкой — строже и классичнее. Обратите внимание на основание: крепкие ламели и ортопедическое основание продлят жизнь матрасу.</p><p>У «Бергена» это тёплый американский стиль с деревянными деталями, у «Космо» — кровати с мягкими изголовьями, у «Сильвии» и «Флоренции» — филёнчатые фасады с латунной фурнитурой.</p>` },
      { h2: 'Прикроватные тумбы', html: `<p>Тумбы удобнее брать в одном комплекте с кроватью: они совпадут и по дереву, и по высоте. Оптимальные габариты — 45–55 см шириной и по высоте на пару сантиметров ниже изголовья. Обязательно оставьте по бокам свободные розетки — под лампу, зарядку и браслет-станцию.</p><p>Если места мало, подойдут компактные тумбы с одним ящиком и открытой нишей. Если места много — тумбы с двумя-тремя ящиками и столешницей под чашку кофе.</p>` },
      { h2: 'Шкаф или гардеробная', html: `<p>Шкаф проектируют по стене: распашные дверцы — в просторной спальне, раздвижные — вдоль узкого прохода. Продумайте наполнение под свои вещи: длинная штанга для платьев, короткие — для рубашек, ящики для белья и полки под сложенное. Высота до потолка добавляет место для сезонных вещей и чемоданов.</p><p>Комбинируйте закрытые и открытые секции: так шкаф не выглядит тяжёлым и им удобнее пользоваться каждый день.</p>` },
      { h2: 'Комод, туалетный стол и зеркало', html: `<p>Комод берёт на себя мелочи: постельное бельё, свитера, документы. Часто в комплекте с ним идёт зеркало в той же раме. Туалетный стол с ящиками и зеркалом — отдельное удобное место для ухода, если не хотите занимать ванную.</p><p>Держите один стиль: если кровать и шкаф филёнчатые, комод лучше брать из той же серии, а не «похожий» из другой. Так спальня выглядит цельно, а не собранной по случаю.</p>` },
      { h2: 'В каком порядке покупать', html: `<p>Проверенный порядок: сначала кровать и размеры стен, затем шкаф, потом тумбы, комод и зеркало. Тогда каждый следующий предмет встраивается в уже известные габариты, и ничего не приходится переигрывать. Отделку дерева выбирайте один раз и для всех предметов — например, светлый ясень для всей спальни.</p><p>Если пока не готовы покупать всё сразу, начните с кровати и тумб, а шкаф и комод добавьте позже из той же коллекции: линейка сохраняется годами.</p>` },
      { h2: 'Соберите комплект вживую', html: `<p>В шоуруме видно, как светлый ясень и медовое дерево сочетаются между собой и как выглядят рядом. Подскажем, что уже есть в зале, а что привезём под заказ — <a href="contacts.html">приезжайте в ТЦ «Круиз»</a> или посмотрите <a href="catalog.html">каталог</a>.</p>` },
    ]
  },
  {
    slug: 'statya-uhod-za-mebelyu-iz-massiva.html',
    title: 'Как ухаживать за мебелью из массива и шпона — МРУМ',
    h1: 'Как ухаживать за мебелью из массива и шпона',
    description: 'Правильный уход за мебелью из массива и шпона: влажность, ежедневная уборка, пятна, воск и защита от солнца. Практические советы мебельного салона МРУМ.',
    lead: 'Мебель из натурального дерева служит 10–20 лет и дольше, если за ней правильно ухаживать. Ничего сложного: несколько привычек, которые сохранят цвет, блеск и ровность поверхности.',
    date: '2026-12-28',
    dateText: 'декабрь 2026',
    read: '4 минуты чтения',
    sections: [
      { h2: 'Влажность и температура', html: `<p>Дерево любит стабильность. Оптимальная влажность в доме — 40–60%, температура — комнатная. Резкие перепады и сухой воздух от батарей заставляют дерево рассыхаться. В отопительный сезон помогает увлажнитель или ёмкость с водой рядом с радиатором.</p><p>Не ставьте мебель вплотную к батарее и не держите долго под прямым потоком горячего воздуха: от этого фасады и столешницы теряют влагу и могут потрескаться.</p>` },
      { h2: 'Ежедневный уход', html: `<p>Протирайте поверхность мягкой сухой или слегка влажной тканью. Для полировки подходит мягкое средство без абразивов и спирта. Достаточно одного движения вдоль текстуры: не нужно тереть с усилием.</p><ul><li>используйте мягкую ткань или микрофибру;</li><li>средства — без растворителей и абразивов;</li><li>не оставляйте мокрые тряпки на дереве.</li></ul>` },
      { h2: 'Пятна и влага', html: `<p>Лужу или кольцо от кружки убирайте сразу: промокните салфеткой, не давая воде впитаться. Жир снимается тёплой водой с каплей средства для посуды, затем поверхность протрите насухо. Вино, кофе и сок лучше промокнуть, а не растирать.</p><p>Горячую посуду ставьте на подставку, а под вазы и статуэтки — войлочные наклейки: это убережёт поверхность от царапин и следов.</p>` },
      { h2: 'Воск и обновление покрытия', html: `<p>Раз в год полезно обновлять поверхность воском или полиролью для дерева: он питает покрытие и добавляет мягкий блеск. Наносите тонким слоем по текстуре и через время располируйте сухой тканью. Акриловое покрытие не требует частого воска — достаточно одного раза в год.</p><p>Если появились небольшие царапины на массиве, их можно зашлифовать и обновить лаком. Со шпоном будьте аккуратнее — шлифовать его можно лишь слегка.</p>` },
      { h2: 'Защита от солнца', html: `<p>Прямые солнечные лучи со временем выцветают даже стойкое покрытие. Если окно смотрит на юг, притените мебель тюлем или жалюзи. Периодически переставляйте вазоны и декор, чтобы на поверхности не оставалось «выгоревших» светлых следов.</p>` },
      { h2: 'Чего делать нельзя', html: `<p>Не используйте универсальные чистящие средства с абразивами и хлором, не лейте воду прямо на дерево, не сушите мокрую поверхность феном или обогревателем. Не двигайте мебель волоком — поднимайте и переставляйте, иначе появятся задиры и трещины.</p><div class="note"><p>При покупке мы бесплатно подскажем, каким воском и средством пользоваться именно для вашего покрытия. Гарантия на мебель — 18 месяцев.</p></div>` },
    ]
  },
  {
    slug: 'statya-gde-posmotret-mebel-v-pitere.html',
    title: 'Где посмотреть мебель из массива вживую в Санкт-Петербурге — МРУМ',
    h1: 'Где посмотреть мебель из массива вживую в Санкт-Петербурге',
    description: 'Зачем ехать в шоурум перед покупкой мебели из массива, на что смотреть в зале, как подготовиться к визиту и как добраться до салона МРУМ в ТЦ «Круиз» на Комендантском.',
    lead: 'Мебель из массива выбирают на годы, а по фото понять цвет и качество дерева невозможно. Рассказываем, почему стоит приехать в шоурум, на что смотреть вживую и как подготовиться к визиту.',
    date: '2026-12-28',
    dateText: 'декабрь 2026',
    read: '4 минуты чтения',
    sections: [
      { h2: 'Почему важно увидеть вживую', html: `<p>Фотографии улучшают, а мониторы искажают цвет. Один и тот же ясень на экране выглядит то белым, то жёлтым, а в реальности у него тёплый живой оттенок. Вживую видно и качество: как подогнаны детали, как открываются ящики, как выглядит срез дерева и какова на ощупь поверхность.</p><p>Поэтому шоурум нужен не «для галочки», а чтобы сравнить оттенки при дневном свете и понять масштаб предметов в реальности.</p>` },
      { h2: 'На что смотреть в зале', html: `<ul><li>оттенок дерева при дневном свете и рядом с вашими вещами;</li><li>качество фурнитуры: ход ящиков, доводчики, ручки;</li><li>срез и текстуру — это массив или шпон;</li><li>габариты: как предмет встанет у вас дома;</li><li>качество сборки: ровные зазоры, плотные соединения.</li></ul><p>В зале МРУМ «Берген» и «Сильвия» стоят частично: их можно открыть, потрогать, приложить образцы отделки к вещам.</p>` },
      { h2: 'Как подготовиться к визиту', html: `<p>Возьмите план комнаты с размерами, фото интерьера и образец цвета (обои, плитку или ткань). Так консультант сразу предложит подходящие коллекции и отделки. Если есть сомнения по габаритам, сфотографируйте стены и углы — разберёмся на месте.</p><p>Список вопросов тоже помогает: нужен ли размер под потолок, сколько ящиков, какой цвет, под какой лифт и дом доставка.</p>` },
      { h2: 'Что ещё спросить у консультанта', html: `<p>Спросите про сроки, гарантию и доставку — это честнее, чем выяснять потом. В МРУМ гарантия — 18 месяцев, позиции со склада привозим за 2–4 дня, нестандарт изготавливаем от 3 недель, доставка по Санкт-Петербургу — 2 500 ₽, привозим и собираем своими мастерами. Всё это проговариваем до оплаты.</p>` },
      { h2: 'Как добраться в МРУМ', html: `<p>Мы находимся в ТЦ «Круиз» по адресу: Санкт-Петербург, Комендантский проспект, 4, корпус 2, 2-й этаж, секция 212. Работаем ежедневно с 11:00 до 19:00. Телефон — 8 981 052-68-93, почта — info@mrympf.ru.</p><p>Схему проезда и телефон смотрите на странице <a href="contacts.html">«Контакты и шоурум»</a>. Если не получается приехать, всё покажем по видеосвязи.</p>` },
    ]
  },
  {
    slug: 'statya-kuhnya-iz-massiva-na-zakaz.html',
    title: 'Кухня из массива на заказ в Санкт-Петербурге: цены и особенности — МРУМ',
    h1: 'Кухня из массива на заказ в Санкт-Петербурге',
    description: 'Кухня из массива на заказ в Санкт-Петербурге: из чего делают фасады, чем массив отличается от плёнки, сколько стоит и сколько ждать. Советы мебельного салона МРУМ.',
    lead: 'Кухня — самая нагруженная мебель в доме: вода, пар, жир и постоянное открывание дверей. Разбираем, почему фасады из дерева здесь работают, из чего складывается цена и как заказать кухню под свою планировку.',
    date: '2026-12-30',
    dateText: 'декабрь 2026',
    read: '6 минут чтения',
    sections: [
      { h2: 'Чем дерево отличается от плёнки и МДФ', html: `<p>Дешёвые кухни делают из ДСП или МДФ с плёночным покрытием «под дерево». Плёнка боится пара возле мойки и плиты: со временем она отходит по кромке, вспучивается и трескается. Натуральное дерево ведёт себя иначе: его покрывают лаком или акрилом, а при повреждении фасад можно зашлифовать и перекрыть заново.</p><p>Важно понимать: кухня из массива — это не «деревянный сарай». Речь о корпусной мебели, где фасады и несущие детали сделаны из дерева и шпона, а корпус собран по всем правилам влагостойкости.</p>` },
      { h2: 'Какие бывают фасады: массив, шпон, эмаль', html: `<p>Три честных варианта — все натуральные, разница в технологии и цене. <strong>Массив</strong> — цельная древесина, самый прочный и «тёплый» вариант, его можно реставрировать много раз. <strong>Шпон</strong> — тонкий срез дерева на ровной основе МДФ: фасад идеально гладкий и стабильный по цвету. <strong>Эмаль</strong> по дереву даёт ровный цвет без текстуры.</p><p>Часто комбинируют: где нужна прочность — массив, где важна ровная плоскость большой дверцы — шпон. Подробнее о разнице читайте в статье <a href="statya-massiv-ili-shpon.html">«Массив или шпон»</a>.</p>` },
      { h2: 'Из чего складывается цена', html: `<p>На стоимость влияют размер и конфигурация, материал фасадов, наполнение (ящики, доводчики, подсветка) и фурнитура. Кухня из дерева дороже плёночной, но и служит в разы дольше: качественная мебель из массива живёт 10–20 лет, а плёнка приходит в негодность за 5–7 лет.</p><p>В МРУМ нет наценки посредников: мы продаём по цене фабрики «Свобода». Точную стоимость кухни считаем после замера, чтобы цена была честной, а не «средней по больнице».</p>` },
      { h2: 'Планировка и наполнение', html: `<p>Сначала определите рабочую линию: холодильник, мойка, плита, разделочная зона. От этого зависит длина и конфигурация — прямая, угловая или П-образная. Угловая кухня экономит место, но «мёртвый» угол надо заполнить каруселью или угловым ящиком.</p><ul><li>верхние шкафы — под посуду и продукты, до потолка удобно для сезонных запасов;</li><li>нижние — с ящиками, а не полками: за ящиком видно всё содержимое;</li><li>высокий пенал под духовку и микроволновку освобождает рабочую зону;</li><li>ящики с доводчиками не хлопают и служат дольше.</li></ul>` },
      { h2: 'Влажность, пар, уход', html: `<p>Дерево любит стабильность: оптимальная влажность в доме — 40–60%. Рядом с мойкой и плитой нужна хорошая вытяжка, а столешницу у кромки мойки защищает акриловое покрытие и герметик. Протирайте фасады мягкой тканью, не оставляйте лужу у мойки надолго.</p><p>Раз в год полезно обновлять поверхность воском или полиролью. Подробные советы — в статье <a href="statya-uhod-za-mebelyu-iz-massiva.html">об уходе за мебелью из массива</a>.</p>` },
      { h2: 'Сроки и как заказать в Санкт-Петербурге', html: `<p>Сначала — бесплатный замер: мастер снимает размеры, проверяет углы, розетки, вентиляцию и высоту потолка. Затем делаем проект с расчётом, согласовываем фурнитуру и дерево и запускаем в работу. Изготовление нестандартной кухни — от 3 недель, срок фиксируем в заказе.</p><p>Доставка по Санкт-Петербургу — 2 500 ₽, подъём на этаж — 7 ₽/кг вручную или 14 ₽/кг лифтом, собираем своими мастерами. Посмотреть фасады и отделки вживую можно в шоуруме в ТЦ «Круиз» — <a href="contacts.html">приезжайте или напишите</a>.</p>` },
    ]
  },
  {
    slug: 'statya-uglovoj-shkaf-iz-massiva.html',
    title: 'Угловой шкаф из массива: как выбрать и куда поставить — МРУМ',
    h1: 'Угловой шкаф из массива: как выбрать и куда поставить',
    description: 'Угловой шкаф из массива: когда он выгоднее прямого, распашные или раздвижные двери, как использовать угол и подобрать наполнение. Советы салона МРУМ в Санкт-Петербурге.',
    lead: 'Угол — самое недооценённое место в квартире. Угловой шкаф из массива превращает его в полноценное хранилище и не загораживает комнату. Разбираем, как выбрать такой шкаф и не разочароваться.',
    date: '2026-12-30',
    dateText: 'декабрь 2026',
    read: '5 минут чтения',
    sections: [
      { h2: 'Когда угловой шкаф выгоднее прямого', html: `<p>Угловой шкаф берёт площадь, которая обычно простаивает: за дверью, у окна, в конце коридора. Он экономит место в маленькой спальне или гостиной лучше, чем два прямых шкафа вдоль стен, и образует аккуратную композицию мебели.</p><p>Минус один: нестандартный замер и наполнение. Угловой шкаф дороже прямого той же вместимости, поэтому его берут, когда важно использовать каждый сантиметр.</p>` },
      { h2: 'Распашные или раздвижные двери', html: `<p>В углу распашные дверцы удобнее: они полностью открывают проём секции, и ничего не мешает. Но им нужно место на распахивание — если перед углом кровать или дверь, лучше раздвижные. Раздвижные экономят место, но «съедают» пару сантиметров по бокам и требуют направляющих вверху и внизу.</p><p>Частый компромисс — комбинация: центральная секция с распашными дверцами, а углы закрыты глухими фасадами или открытыми полками.</p>` },
      { h2: 'Как использовать «мёртвый» угол', html: `<p>Замкнутый угол — самая неудобная зона, и здесь всё решает фурнитура. Чаще всего ставят:</p><ul><li>«карусель» — вращающиеся полки, легко достать всё без наклонов;</li><li>угловой выдвижной ящик — под кастрюли и посуду;</li><li>полки с подсветкой — витрина под посуду в гостиной;</li><li>штангу-«змейку» — для одежды с длинными рукавами.</li></ul><p>Без специальной фурнитуры угол превращается в место, куда складывают то, что не жалко. Продумайте его наполнение заранее — на этапе замера.</p>` },
      { h2: 'Наполнение углового шкафа', html: `<p>Соберите наполнение под свои вещи: длинная одежда требует высокой штанги, рубашки и блузки — двух коротких. Обязательно добавьте полки под сложенное и ящики под мелочи. Если шкаф в гостиной — закройте одну секцию стеклом и сделайте витрину с подсветкой.</p><p>Для спальни удобно оставить открытую нишу под сумки и корзины: шкаф выглядит легче и им приятнее пользоваться каждый день.</p>` },
      { h2: 'Размеры и правильный замер', html: `<p>Замеряйте по трём точкам: у пола, на поясе и под потолком — стены и потолки почти всегда неровные. Отметьте плинтус, розетки, выключатели, наличники и вентиляционное отверстие. Глубину под плечики не делают меньше 560 мм, иначе вешалки не встанут.</p><p>Мы делаем шкафы под конкретный проём и высоту потолка: изготовление нестандарта — от 3 недель, позиции со склада привозим за 2–4 дня.</p>` },
      { h2: 'Цена и где посмотреть вживую', html: `<p>Цена зависит от размера, наполнения и материала фасадов. Мы продаём по цене фабрики, без наценки посредников, и даём гарантию 18 месяцев. Выбрать отделку дерева по фото невозможно — цвета искажаются, поэтому приезжайте сравнить образцы.</p><p>Посмотрите шкафы в коллекциях <a href="collection-bergen.html">«Берген»</a> и <a href="collection-sylvia.html">«Сильвия»</a> или приходите в <a href="contacts.html">шоурум в ТЦ «Круиз»</a>. О том, как выбрать шкаф под свою стену, читайте в <a href="statya-kak-vybrat-shkaf-iz-massiva.html">отдельной статье</a>.</p>` },
    ]
  },
  {
    slug: 'statya-krovat-iz-massiva-kak-vybrat.html',
    title: 'Кровать из массива: как выбрать размер, изголовье и основание — МРУМ',
    h1: 'Кровать из массива: как выбрать размер, изголовье и основание',
    description: 'Как выбрать кровать из массива: размер 160 или 180, изголовье и изножье, основание и ламели, подъёмный механизм. Советы мебельного салона МРУМ в Санкт-Петербурге.',
    lead: 'Кровать покупают на годы, и она задаёт стиль всей спальни. Разбираем, как выбрать размер, форму изголовья и основание, чтобы спать было удобно, а мебель служила долго.',
    date: '2026-12-30',
    dateText: 'декабрь 2026',
    read: '5 минут чтения',
    sections: [
      { h2: 'Размер: 160 или 180 см по ширине', html: `<p>Стандарт для пары — 160 см по ширине; 180 см комфортнее, но требует комнаты от 14–16 м² и места по бокам под тумбы и проход. Длина обычно 200 см, но при росте выше 190 см берите 210 см.</p><p>Посчитайте свободное место: по бокам кровати нужно минимум по 60 см, чтобы можно было подойти и заправить постель. Это важнее, чем кажется: слишком большая кровать в маленькой спальне неудобна ежедневно.</p>` },
      { h2: 'Изголовье: дерево или мягкое', html: `<p>Деревянное изголовье с филёнкой — строже и классичнее, оно не боится влаги и легко моется. Мягкое изголовье из ткани удобно для чтения полулёжа и делает спальню уютнее, но требует ухода: ткань нужно периодически чистить.</p><p>В коллекциях есть оба варианта: у <a href="collection-bergen.html">«Бергена»</a> — тёплое дерево, у <a href="collection-cosmo.html">«Космо»</a> — мягкие изголовья, а у <a href="collection-florence.html">«Флоренции»</a> и «Сильвии» — филёнчатые фасады с латунной фурнитурой.</p>` },
      { h2: 'Основание и ламели', html: `<p>От основания зависит, как долго проживёт матрас и насколько крепкой будет кровать. Оптимальны гнутоклееные берёзовые ламели: они пружинят и распределяют вес. Частое расстояние между ламелями или дешёвый штакетник прогибаются под матрасом.</p><p>Ортопедическое основание с частыми ламелями продлит жизнь матрасу и сохранит спину. Уточните максимальную нагрузку на спальное место — качественная кровать выдерживает 200–250 кг.</p>` },
      { h2: 'Изножье, подъёмный механизм и ящики', html: `<p>Изножье задаёт габарит: кровать «с изножьем» длиннее на 5–10 см, что важно в узкой спальне. Без изножья проще заправлять постель и легче заходить с ног.</p><p>Подъёмный механизм превращает пространство под матрасом в большое хранилище — туда влезают чемоданы и сезонные вещи. Если ящиков в основании нет, бельё можно хранить в комоде или тумбах. О том, как собрать всю спальню, читайте в статье <a href="statya-mebel-dlya-spalni-iz-massiva.html">«Как собрать спальню из массива»</a>.</p>` },
      { h2: 'Материал и цвет', html: `<p>Каркас и ножки лучше из массива: они несут нагрузку и не «плывут» со временем. Большие детали можно делать на шпоне — так изголовье и подзоры остаются ровными. Проверьте, чтобы производитель не выдавал плёнку за дерево: настоящий массив на срезе показывает древесную текстуру.</p><p>Цвет дерева выбирайте один для всей спальни: светлый ясень, медовый дуб или вишня. Оттенок на экране искажается — сравните образцы в шоуруме.</p>` },
      { h2: 'Как заказать кровать в Санкт-Петербурге', html: `<p>Подобрать кровать можно в каталоге или вживую в шоуруме МРУМ в ТЦ «Круиз» на Комендантском проспекте. Позиции со склада привозим за 2–4 дня, нестандарт изготавливаем от 3 недель. Доставка по Санкт-Петербургу — 2 500 ₽, подъём и сборка силами наших мастеров, гарантия 18 месяцев.</p><p>Посмотрите <a href="catalog.html?cat=krovati">все кровати из массива</a> или <a href="contacts.html">напишите нам</a> — подберём размер под вашу спальню.</p>` },
    ]
  },
  {
    slug: 'statya-mebelnyj-magazin-primorskij-rajon.html',
    title: 'Мебельный магазин в Приморском районе СПб: как выбрать — МРУМ',
    h1: 'Мебельный магазин в Приморском районе Санкт-Петербурга: как выбрать салон',
    description: 'Как выбрать мебельный магазин из массива в Приморском районе Санкт-Петербурга: на что смотреть, чем массив отличается от плёнки, как добраться в шоурум МРУМ на Комендантском проспекте, 4к2.',
    lead: 'Приморский район — один из самых густонаселённых в Петербурге, и мебельных магазинов здесь много. Разбираем, как отличить салон, где продают настоящий массив, от магазина с плёнкой «под дерево», и где посмотреть мебель вживую.',
    date: '2026-12-30',
    dateText: 'декабрь 2026',
    read: '5 минут чтения',
    sections: [
      { h2: 'Где в Приморском районе искать мебель', html: `<p>Приморский район тянется от Старой Деревни и Лахты до Комендантского аэродрома, Каменки и Юнтолова. Здесь много новостроек и молодых семей, поэтому мебельных магазинов хватает: от салонов в торговых центрах до складов «у дороги». Разница между ними — в том, продают ли они настоящий массив или ДСП с плёнкой «под дерево».</p><p>Удобнее всего смотреть мебель там, где она стоит собранной: можно открыть ящики, потрогать шпон и сравнить оттенки при дневном свете. Именно так работает наш шоурум на Комендантском проспекте, 4к2 в ТЦ «Круиз».</p>` },
      { h2: 'Как отличить настоящий массив от плёнки', html: `<p>Дешёвая мебель делается из ДСП или МДФ с плёночным покрытием «под дерево». Плёнка не пропускает воздух, боится пара и со временем отходит по кромке. Натуральное дерево ведёт себя иначе: массив и шпон можно зашлифовать и обновить, и такая мебель служит 10–20 лет и дольше.</p><p>Спросите у продавца, что именно из массива, а что на шпоне. Честный салон ответит прямо: у нас корпус — на шпоне, а фасады и несущие детали — из массива дерева. Подробнее — в статье <a href="statya-massiv-ili-shpon.html">«Массив или шпон»</a>.</p>` },
      { h2: 'Что спросить в мебельном магазине', html: `<ul><li>Кто производитель и где фабрика — мы работаем напрямую с фабрикой «Свобода».</li><li>Из чего фасады: массив, шпон или плёнка.</li><li>Какая фурнитура: доводчики, надёжный крепёж, регулируемые опоры.</li><li>Гарантия и срок службы — у нас гарантия 18 месяцев.</li><li>Как считают доставку и сборку.</li></ul><p>Если салон уходит от ответа про материалы — это повод насторожиться.</p>` },
      { h2: 'Салон, а не склад: почему важно посмотреть вживую', html: `<p>Цвет дерева на фото всегда искажается, а плёнку легко принять за шпон на экране. В зале видно фактуру, стыки и качество сборки. Мы даём открыть дверцы и ящики, показать торцы и сравнить образцы отделок.</p><p>В зале стоят коллекции <a href="collection-bergen.html">«Берген»</a> и <a href="collection-sylvia.html">«Сильвия»</a>, а <a href="collection-cosmo.html">«Космо»</a> и <a href="collection-florence.html">«Флоренцию»</a> привозим под заказ.</p>` },
      { h2: 'Как добраться в МРУМ на Комендантском проспекте', html: `<p>Адрес: Санкт-Петербург, Комендантский проспект, 4 корпус 2, ТЦ «Круиз», 2-й этаж, секция 212. Ближайшая станция метро — «Комендантский проспект». Работаем ежедневно с 11:00 до 19:00, телефон — 8 981 052-68-93.</p><p>Схема проезда и телефон — на странице <a href="contacts.html">«Контакты и шоурум»</a>. Если приехать не получается, покажем мебель по видеосвязи.</p>` },
      { h2: 'Что посмотреть в зале и как заказать', html: `<p>В каталоге — более 120 предметов из четырёх коллекций: столы, шкафы и витрины, комоды, кровати, тумбы, зеркала и прихожие. Позиции со склада привозим за 2–4 дня, нестандарт изготавливаем от 3 недель под ваш проём.</p><p>Доставка по Санкт-Петербургу — 2 500 ₽, подъём и сборку делают наши мастера. Начните с <a href="catalog.html">каталога</a> или сразу приезжайте в шоурум: подберём предметы под ваши комнаты.</p>` },
    ]
  },
  {
    slug: 'statya-mebel-dlya-novostrojki-primorskij.html',
    title: 'Мебель для новостройки в Приморском районе: что купить первым — МРУМ',
    h1: 'Мебель для новостройки в Приморском районе: что купить в первую очередь',
    description: 'Мебель для новостройки в Приморском районе СПб: с чего начать, что купить в первую очередь, почему дерево, замер под нестандарт, доставка и подъём на этаж. Советы салона МРУМ.',
    lead: 'Переезд в новостройку Приморского района — это голые стены, неровные углы и длинный список покупок. Разбираем, с чего начать и что покупать в первую очередь, чтобы не переплатить и не купить лишнего.',
    date: '2026-12-30',
    dateText: 'декабрь 2026',
    read: '5 минут чтения',
    sections: [
      { h2: 'С чего начать: план и размеры', html: `<p>Прежде чем покупать, начертите план квартиры с размерами комнат, дверных проёмов и высотой потолка. В новостройках Приморского района стены и потолки почти всегда неровные, а планировки бывают нестандартными — «евродвушки», узкие коридоры, кухни-гостиные.</p><p>С планом проще понять, что встанет по месту, а что придётся делать на заказ под нишу или простенок.</p>` },
      { h2: 'Что купить в первую очередь', html: `<p>Переезд экономит силы, если расставить приоритеты:</p><ul><li>шкаф — закрывает хранение одежды и вещей;</li><li>кровать и прикроватные тумбы — спать нужно с первого дня;</li><li>обеденный стол и стулья;</li><li>комод или тумба под ТВ;</li><li>прихожая — обувница и вешалка;</li><li>зеркало и мелочи для уюта.</li></ul><p>Так не придётся покупать всё подряд сразу, а комплект из одной коллекции потом легко дополнить.</p>` },
      { h2: 'Почему в новой квартире стоит выбрать дерево', html: `<p>ДСП и плёнка со временем отходят по кромке, особенно у батарей и в сырых углах новостройки. Массив и шпон устойчивее и служат 10–20 лет: поверхность можно зашлифовать и обновить, а не менять фасад целиком.</p><p>Дерево делает интерьер «тёплым» даже в самой простой отделке — это заметно, когда мебель уже стоит в комнате. Подробнее о материалах читайте в статье <a href="statya-massiv-ili-shpon.html">«Массив или шпон»</a>.</p>` },
      { h2: 'Замер и подгонка под нестандарт', html: `<p>В новостройках часто мешают вентиляционные короба, понижение потолка, радиаторы и неровные углы. Поэтому замерщик снимает размеры по трём точкам и отмечает розетки, плинтус и проём.</p><p>Нестандартную корпусную мебель — шкафы и витрины — делаем под ваш проём и высоту потолка: изготовление занимает от 3 недель, позиции со склада привозим за 2–4 дня.</p>` },
      { h2: 'Сроки и доставка в новостройку', html: `<p>Доставка по Санкт-Петербургу — 2 500 ₽. Подъём на этаж — 7 ₽ за кг вручную или 14 ₽ за кг лифтом. Если лифт ещё не запущен или мебель не входит в кабину, поднимем вручную — это частая ситуация в новых домах Приморского района.</p><p>Привозим и собираем своими мастерами в день доставки, упаковку забираем с собой. Гарантия — 18 месяцев.</p>` },
      { h2: 'Соберём комплект под вашу квартиру', html: `<p>Пришлите план квартиры или её размеры — посчитаем комплект под ваши комнаты и предложим расстановку. Посмотрите мебель вживую в шоуруме на Комендантском проспекте, 4к2 или выберите в <a href="catalog.html">каталоге</a>.</p><p>Вопросы по комплекту — на странице <a href="contacts.html">«Контакты»</a> или по телефону 8 981 052-68-93, ежедневно с 11:00 до 19:00.</p>` },
    ]
  },
  {
    slug: 'statya-mebel-na-zakaz-spb-ceny.html',
    title: 'Мебель из массива на заказ в Санкт-Петербурге: цены и сроки 2026 — МРУМ',
    h1: 'Мебель из массива на заказ в Санкт-Петербурге: цены и сроки',
    description: 'Сколько стоит мебель из массива на заказ в Санкт-Петербурге в 2026 году, из чего складывается цена, сроки склада и нестандарта, почему цена фабрики. Расчёт от салона МРУМ.',
    lead: '«Сколько будет стоить шкаф на заказ?» — первый вопрос почти каждого покупателя. Разбираем, из чего складывается цена на мебель из массива в Санкт-Петербурге, почему честную цифру называют только после замера и сколько ждать заказ.',
    date: '2026-12-30',
    dateText: 'декабрь 2026',
    read: '6 минут чтения',
    sections: [
      { h2: 'Готовая мебель со склада или на заказ', html: `<p>Есть два пути. Готовые позиции со склада привозим за 2–4 дня — это быстрые покупки под стандартные комнаты. Мебель на заказ делают под ваш проём и высоту потолка: изготовление занимает от 3 недель. Часто берут комбинацию: кровать или тумбы со склада, а шкаф — на заказ под нишу.</p>` },
      { h2: 'Из чего складывается цена', html: `<p>На стоимость влияют четыре вещи: <strong>размер</strong> и конфигурация, <strong>материал фасадов</strong> (массив, шпон или МДФ со шпоном), <strong>наполнение</strong> (ящики, доводчики, подсветка) и <strong>фурнитура</strong>. Именно поэтому честную цену не называют «в среднем», а считают под конкретную комнату.</p><p>Для ориентира по <a href="catalog.html">каталогу</a>: шкафы и витрины — от ${money(promoPrice(minPriceOf('shkafy')))}, комоды — от ${money(promoPrice(minPriceOf('komody')))}, столы — от ${money(promoPrice(minPriceOf('stoly')))}, кровати — от ${money(promoPrice(minPriceOf('krovati')))}.</p>` },
      { h2: 'Почему цена фабрики, а не «накрутка магазина»', html: `<p>Мы — официальный представитель фабрики «Свобода» и продаём по цене фабрики, без наценки посредников. Это значит, что вы не переплачиваете «салонную надбавку», а получаете мебель напрямую с производства.</p><p>При этом цена фиксируется в заказе до оплаты: после замера вы видите итоговую стоимость с доставкой и сборкой, а не плавающую смету.</p>` },
      { h2: 'Сроки: склад и нестандарт', html: `<p>Позиции со склада — 2–4 дня. Нестандартная корпусная мебель — от 3 недель в зависимости от загрузки фабрики. Точный срок фиксируем в заказе до оплаты, чтобы вы планировали ремонт и переезд без сюрпризов.</p>` },
      { h2: 'Как проходит заказ', html: `<p>Сначала — бесплатный замер: мастер снимает размеры, проверяет углы, розетки и высоту потолка. Затем делаем расчёт и проект, согласовываем материалы и фурнитуру, фиксируем цену и срок. Дальше — изготовление, доставка и сборка силами наших мастеров.</p><p>Оплата — наличными, картой или по безналу; подробности — на странице <a href="delivery.html">«Доставка и оплата»</a>.</p>` },
      { h2: 'Доставка, подъём, сборка и гарантия', html: `<p>Доставка по Санкт-Петербургу — 2 500 ₽. Подъём на этаж — 7 ₽ за кг вручную или 14 ₽ за кг лифтом. Собираем в день доставки, выравниваем, убираем упаковку и показываем уход за деревом. Гарантия на мебель — 18 месяцев.</p><p>Посмотреть мебель вживую и заказать расчёт можно в шоуруме МРУМ в ТЦ «Круиз» на Комендантском проспекте, 4к2 (2 этаж, секция 212), ежедневно с 11:00 до 19:00, или через <a href="contacts.html">страницу контактов</a>.</p>` },
    ]
  },
  {
    slug: 'statya-gostinaya-iz-massiva.html',
    title: 'Гостиная из массива: как собрать комплект — советы салона МРУМ',
    h1: 'Гостиная из массива: как собрать комплект',
    description: 'Как собрать гостиную из массива: витрина и тумба под ТВ, журнальный стол, кресла и хранение. Подбор в одном стиле и цвете дерева, эргономика и порядок покупки. Советы мебельного салона МРУМ в Санкт-Петербурге.',
    lead: 'Гостиная — комната, которую видно с порога, поэтому мебель здесь должна быть собрана в одном характере и из одного дерева. Разбираем, из чего состоит комплект, как расставить предметы и в каком порядке их покупать.',
    date: '2026-12-31',
    dateText: 'декабрь 2026',
    read: '5 минут чтения',
    sections: [
      { h2: 'Из чего состоит гостиная', html: `<p>Основа гостиной — место для хранения и место под отдых. Обычно это витрина или стенка, тумба под ТВ, журнальный стол, а также кресла или диван, которые добавляют мягкий текстиль к дереву.</p><p>В четырёх наших коллекциях под гостиную есть витрины и стенки, тумбы под ТВ, журнальные и обеденные столы, консоли и зеркала: <a href="collection-bergen.html">«Берген»</a>, <a href="collection-sylvia.html">«Сильвия»</a>, <a href="collection-florence.html">«Флоренция»</a> и <a href="collection-cosmo.html">«Космо»</a>.</p>` },
      { h2: 'Один стиль и одно дерево', html: `<p>Главное правило гостиной — цельность. Если витрина филёнчатая с лепниной, тумба должна быть из той же серии, а не «похожая» из другой коллекции. То же касается дерева: светлый ясень, тёплый медовый, орех или вишня — выбирайте один оттенок для всех предметов.</p><p>Смешивать можно текстиль и металл: светлые кресла, латунные ручки и подсветка оживляют массив, но не спорят с ним.</p>` },
      { h2: 'Как расставить предметы', html: `<p>Оставьте свободные проходы не меньше 60–70 см — по гостиной должно быть удобно ходить. Тумбу под ТВ ставьте так, чтобы экран был напротив дивана на комфортном расстоянии, а витрину — вдоль глухой стены или по обе стороны от тумбы.</p><ul><li>витрина — у стены или в нише;</li><li>тумба под ТВ — по центру зоны отдыха;</li><li>журнальный стол — в 40–45 см от дивана;</li><li>консоль и зеркало — у входа или в простенке.</li></ul>` },
      { h2: 'Витрина и хранение', html: `<p>Витрина берёт на себя посуду, бокалы, книги и декор. Стеклянные дверцы с подсветкой превращают хранение в часть интерьера, а закрытые секции держат то, что не хочется показывать. Если места мало, вместо витрины подойдёт комод или консоль со столешницей для декора.</p><p>Продумайте высоту полок под ваши вещи: под высокие вазы, книги и технику нужны разные секции.</p>` },
      { h2: 'Стол, текстиль и мелочи', html: `<p>Журнальный стол выбирайте чуть ниже уровня сиденья дивана, обеденный — из расчёта 60 см на человека. Текстиль и ковёр задают уют, а дерево держит форму. Свет — тёплый, с несколькими точками: торшер, бра и подсветка витрины.</p><p>Про уход за деревом читайте в статье <a href="statya-uhod-za-mebelyu-iz-massiva.html">«Как ухаживать за мебелью из массива»</a>.</p>` },
      { h2: 'Соберите гостиную вживую', html: `<p>В шоуруме на Комендантском проспекте, 4к2 видно, как витрина, тумба и стол сочетаются между собой и как выглядит оттенок дерева при дневном свете. Подскажем, что уже есть в зале, а что привезём под заказ.</p><p>Посмотрите <a href="catalog.html">каталог</a> или приезжайте в ТЦ «Круиз» ежедневно с 11:00 до 19:00 — телефон 8 981 052-68-93, почта info@mrympf.ru.</p>` },
    ]
  },
  {
    slug: 'statya-mebel-vyborgskij-rajon-spb.html',
    title: 'Мебель из массива в Выборгском районе Санкт-Петербурга — МРУМ',
    h1: 'Мебель из массива в Выборгском районе Санкт-Петербурга',
    description: 'Где купить мебель из массива в Выборгском районе СПб: как отличить натуральное дерево от ДСП, что спросить в магазине, как добраться до салона МРУМ и как заказать доставку и сборку.',
    lead: 'Выборгский район вытянулся от Выборгской стороны и Лесной до Парнаса, Озерков и Парголова — здесь и старая застройка, и десятки новых жилых комплексов. Разбираем, где смотреть мебель из массива вживую и как не купить плёнку «под дерево».',
    date: '2026-12-31',
    dateText: 'декабрь 2026',
    read: '5 минут чтения',
    sections: [
      { h2: 'Где в Выборгском районе искать мебель', html: `<p>От метро «Выборгская» и «Лесная» до «Парнаса», «Озерков» и Парголова — район большой, и мебельных точек хватает: салоны в торговых центрах, шоурумы у метро и склады «у дороги». Разница между ними не в цене витрины, а в том, продают ли настоящий массив или ДСП с плёночным покрытием.</p><p>Смотреть мебель удобнее там, где она стоит собранной: можно открыть ящики, потрогать шпон и сравнить оттенки при дневном свете. Так работает наш шоурум на Комендантском проспекте, 4к2 в ТЦ «Круиз» — до него из Выборгского района удобно доехать на машине или на метро.</p>` },
      { h2: 'Массив, шпон или плёнка «под дерево»', html: `<p>Дешёвая мебель делается из ДСП или МДФ с плёнкой «под дерево»: покрытие не пропускает воздух, боится пара и со временем отходит по кромке. Натуральное дерево ведёт себя иначе: массив и шпон можно зашлифовать и обновить, и такая мебель служит 10–20 лет и дольше.</p><p>Спросите прямо, что из массива, а что на шпоне. Мы отвечаем честно: несущие детали и фасады — из дерева, корпус — на шпоне. Подробнее — в статье <a href="statya-massiv-ili-shpon.html">«Массив или шпон»</a>.</p>` },
      { h2: 'Что спросить в мебельном магазине', html: `<ul><li>Кто производитель и где фабрика — мы работаем напрямую с фабрикой «Свобода».</li><li>Из чего фасады: массив, шпон или плёнка.</li><li>Какая фурнитура: доводчики, надёжный крепёж, регулируемые опоры.</li><li>Гарантия и срок службы — у нас гарантия 18 месяцев.</li><li>Как считают доставку и подъём на этаж.</li></ul><p>Если салон уходит от вопроса про материалы — это повод насторожиться.</p>` },
      { h2: 'Почему важно посмотреть вживую', html: `<p>Цвет дерева на фото всегда искажается, а плёнку легко принять за шпон на экране. В зале видно фактуру, стыки и качество сборки. Мы даём открыть дверцы и ящики, показать торцы и сравнить образцы отделок рядом.</p><p>В зале стоят коллекции <a href="collection-bergen.html">«Берген»</a> и <a href="collection-sylvia.html">«Сильвия»</a>, а <a href="collection-cosmo.html">«Космо»</a> и <a href="collection-florence.html">«Флоренцию»</a> привозим под заказ.</p>` },
      { h2: 'Как добраться в МРУМ', html: `<p>Адрес: Санкт-Петербург, Комендантский проспект, 4 корпус 2, ТЦ «Круиз», 2-й этаж, секция 212. Ближайшие станции метро — «Комендантский проспект» и «Пионерская». Работаем ежедневно с 11:00 до 19:00, телефон — 8 981 052-68-93.</p><p>Схема проезда и телефон — на странице <a href="contacts.html">«Контакты и шоурум»</a>. Если приехать не получается, покажем мебель по видеосвязи.</p>` },
      { h2: 'Доставка в Выборгский район', html: `<p>Доставка по Санкт-Петербургу — 2 500 ₽. Подъём на этаж — 7 ₽ за кг вручную или 14 ₽ за кг лифтом. В новых домах на Парнасе и в Озерках лифт может не входить под габаритный шкаф, поэтому подъём считаем заранее.</p><p>Собираем в день доставки, выравниваем, убираем упаковку и показываем уход за деревом. Гарантия на мебель — 18 месяцев. Начните с <a href="catalog.html">каталога</a> или приезжайте в шоурум: подберём предметы под ваши комнаты.</p>` },
    ]
  },
  {
    slug: 'statya-prihozhaya-iz-massiva.html',
    title: 'Прихожая из массива: как организовать хранение — МРУМ',
    h1: 'Прихожая из массива: как организовать хранение',
    description: 'Как организовать прихожую из массива: шкаф и вешалка, обувницы и тумбы, зеркало и мелочи. Подбор мебели под узкий коридор. Советы мебельного салона МРУМ в Санкт-Петербурге.',
    lead: 'Прихожая — самая узкая и самая нагруженная комната в доме. Рассказываем, как расставить хранение так, чтобы места хватило всей семье, а вход выглядел аккуратно и парадно.',
    date: '2026-12-31',
    dateText: 'декабрь 2026',
    read: '4 минуты чтения',
    sections: [
      { h2: 'С чего начать планирование', html: `<p>Сначала посчитайте, что должно влезть: верхняя одежда по сезону, обувь на всю семью, сумки, ключи, детские вещи. Нарисуйте план с дверью, выключателями и шириной прохода — в узком коридоре нельзя занимать пространство «на глаз».</p><p>Второй шаг — решить, что закрыть, а что оставить открытым. Закрытые шкафы держат сезонные вещи, открытые вешалки и полки — то, чем пользуются каждый день.</p>` },
      { h2: 'Шкаф и вешалка', html: `<p>Если позволяет место, ставьте шкаф до потолка: антресоли заберут чемоданы и лыжи. Внутри продумайте штангу для верхней одежды, крючки и полки для шапок. В узкой прихожей выручает шкаф с раздвижными дверями — он не «съедает» проход.</p><p>Открытая вешалка с крючками пригодится для гостей и повседневных курток. Комбинируйте закрытую и открытую часть: так прихожая дышит и не выглядит перегруженной.</p>` },
      { h2: 'Обувницы и тумбы', html: `<p>Обувь храните в обувницах-тумбах: они держат форму ботинок и прячут грязь. Удобно, когда есть и закрытые ящики для сезонной обуви, и открытая полка под «сегодняшние» пары.</p><ul><li>тумба-обувница — 2–3 отделения по высоте;</li><li>высокая обувница — под сапоги и ботинки;</li><li>сиденье с ящиком — чтобы обуваться сидя.</li></ul>` },
      { h2: 'Зеркало и место для мелочей', html: `<p>Зеркало обязательно перед выходом: в полный рост или большое настенное. Рядом сделайте полку для ключей и мелочей, а в шкаф добавьте ящик под документы и перчатки.</p><p>Зеркало ещё и визуально расширяет узкую прихожую, особенно в светлой раме из дерева.</p>` },
      { h2: 'Свет, цвет и отделка', html: `<p>В прихожей часто нет окон, поэтому важны светлые оттенки дерева и хороший свет. Белый ясень или светлый орех отражают свет, тёмные породы уместны в просторных холлах. Свет — тёплый, с подсветкой зеркала и шкафа.</p><p>Дерево в прихожей изнашивается быстрее, чем в комнатах, поэтому берите покрытие с защитой от влаги и царапин и время от времени обновляйте его — об этом в статье <a href="statya-uhod-za-mebelyu-iz-massiva.html">про уход за массивом</a>.</p>` },
      { h2: 'Соберите прихожую с нами', html: `<p>В <a href="catalog.html">каталоге</a> есть обувницы, тумбы и зеркала из четырёх коллекций — их легко собрать в один комплект. Нестандартную прихожую под ваш узкий коридор сделаем на заказ по замерам.</p><p>Приезжайте в шоурум на Комендантском проспекте, 4к2 (ТЦ «Круиз», 2 этаж, секция 212), ежедневно с 11:00 до 19:00, или напишите через <a href="contacts.html">страницу контактов</a> — телефон 8 981 052-68-93.</p>` },
    ]
  },
  {
    slug: 'statya-kabinet-iz-massiva.html',
    title: 'Кабинет из массива: стол, библиотека и стеллаж — МРУМ',
    h1: 'Кабинет из массива: стол, библиотека и стеллаж',
    description: 'Как обустроить кабинет из массива: письменный стол и его высота, библиотека и стеллаж, кресло, освещение и хранение документов. Подбор под размеры. Советы мебельного салона МРУМ.',
    lead: 'Работать и учиться дома удобно, когда есть отдельный кабинет с правильным столом и хранением. Разбираем, из чего собрать кабинет из массива и как не ошибиться с размерами.',
    date: '2026-12-31',
    dateText: 'декабрь 2026',
    read: '4 минуты чтения',
    sections: [
      { h2: 'Письменный стол: размеры и высота', html: `<p>Основа кабинета — стол. Комфортная высота рабочей поверхности — 72–76 см, глубина — минимум 60 см, а ширина зависит от техники: под монитор, ноутбук и документы удобно 140–160 см. Если стол стоит у окна, следите, чтобы свет падал слева.</p><p>Выдвижные ящики и ниша под клавиатуру разгружают поверхность. В наших коллекциях есть письменные столы с тумбой — их <a href="catalog.html">список в каталоге</a>.</p>` },
      { h2: 'Библиотека и стеллаж', html: `<p>Книги и документы удобнее хранить в библиотеке или стеллаже. Ориентируйтесь на глубину полки: для книг достаточно 28–32 см, для крупных альбомов — больше. Часть полок оставьте закрытыми за дверцами — там не будет пыли на папках и технике.</p><p>Стеллаж с открытыми секциями оживит кабинет, если расставить на нём книги и декор вперемешку, а не сплошной стеной.</p>` },
      { h2: 'Кресло и освещение', html: `<p>Кресло должно поддерживать спину: для работы со столом хватит удобного рабочего кресла, для чтения — мягкого с подлокотниками и журнальным столиком рядом. Свет делайте в двух уровнях: общий потолочный и рабочий, направленный на стол.</p><p>Тёплая подсветка полок добавляет уюта и не бликует по экрану.</p>` },
      { h2: 'Хранение документов', html: `<p>Заведите закрытый блок под бумаги: ящики под формат А4 и папки, полку под технику, отделение под провода. Так рабочий стол остаётся пустым, а документы — под рукой, но не на виду.</p><p>Для небольшого кабинета подойдёт комбинация стола с надстройкой-полками или узкая тумба рядом.</p>` },
      { h2: 'Стиль и цвет дерева', html: `<p>Кабинет выигрывает от спокойного однотонного дерева: орех Милано, вишня или светлый ясень. Классикой смотрится филёнчатый фасад с латунными ручками, для современного интерьера — прямые линии без декора. Один оттенок дерева на стол, библиотеку и стеллаж соберёт кабинет в целое.</p>` },
      { h2: 'Закажите кабинет в МРУМ', html: `<p>Подберём стол, библиотеку и стеллаж под размеры комнаты и вашу технику. Позиции со склада привозим за 2–4 дня, нестандарт изготавливаем от 3 недель. Доставка по Санкт-Петербургу — 2 500 ₽, сборка — в день доставки, гарантия 18 месяцев.</p><p>Приезжайте в шоурум на Комендантском проспекте, 4к2 или напишите через <a href="contacts.html">контакты</a>: телефон 8 981 052-68-93, ежедневно с 11:00 до 19:00.</p>` },
    ]
  },
  {
    slug: 'statya-mebel-moskovskij-rajon-spb.html',
    title: 'Мебель из массива в Московском районе Санкт-Петербурга — МРУМ',
    h1: 'Мебель из массива в Московском районе Санкт-Петербурга',
    description: 'Где купить мебель из массива в Московском районе СПб: как выбрать магазин, чем отличается массив от ДСП, как добраться до салона МРУМ и как заказать доставку и сборку.',
    lead: 'Московский район — от площади Победы и Московских ворот до Пулковских высот и аэропорта. Здесь много новостроек и молодых семей, поэтому важно понимать, где смотреть мебель из настоящего дерева, а не плёнку «под дерево».',
    date: '2026-12-31',
    dateText: 'декабрь 2026',
    read: '5 минут чтения',
    sections: [
      { h2: 'Где искать мебель в Московском районе', html: `<p>От «Московской» и «Электросилы» до «Звёздной», «Купчино» и Шушар — район большой, и точек с мебелью хватает: салоны в торговых центрах, шоурумы при фабриках и склады. Разница между ними не в размере витрины, а в том, продают ли настоящий массив или ДСП с плёнкой.</p><p>Смотреть мебель стоит там, где она стоит собранной: можно открыть ящики, потрогать шпон и сравнить оттенки при дневном свете. Так работает наш шоурум на Комендантском проспекте, 4к2 в ТЦ «Круиз».</p>` },
      { h2: 'Массив, шпон или плёнка «под дерево»', html: `<p>Дешёвая мебель делается из ДСП или МДФ с плёночным покрытием: оно не пропускает воздух, боится пара и со временем отходит по кромке. Натуральное дерево ведёт себя иначе: массив и шпон можно зашлифовать и обновить, и такая мебель служит 10–20 лет и дольше.</p><p>Спросите прямо, что из массива, а что на шпоне. Мы отвечаем честно: фасады и несущие детали — из дерева, корпус — на шпоне. Подробнее — в статье <a href="statya-massiv-ili-shpon.html">«Массив или шпон»</a>.</p>` },
      { h2: 'Что спросить в мебельном магазине', html: `<ul><li>Кто производитель и где фабрика — мы работаем напрямую с фабрикой «Свобода».</li><li>Из чего фасады: массив, шпон или плёнка.</li><li>Какая фурнитура: доводчики, крепёж, регулируемые опоры.</li><li>Гарантия и срок службы — у нас гарантия 18 месяцев.</li><li>Как считают доставку и подъём на этаж.</li></ul><p>Если салон уходит от вопроса про материалы — это повод насторожиться.</p>` },
      { h2: 'Как добраться в МРУМ', html: `<p>Адрес: Санкт-Петербург, Комендантский проспект, 4 корпус 2, ТЦ «Круиз», 2-й этаж, секция 212. Из Московского района удобно доехать на машине по ЗСД или на метро с пересадкой. Работаем ежедневно с 11:00 до 19:00, телефон — 8 981 052-68-93.</p><p>Схема проезда — на странице <a href="contacts.html">«Контакты и шоурум»</a>. Если приехать не получается, покажем мебель по видеосвязи.</p>` },
      { h2: 'Доставка в Московский район', html: `<p>Доставка по Санкт-Петербургу — 2 500 ₽. Подъём на этаж — 7 ₽ за кг вручную или 14 ₽ за кг лифтом. В новостройках у Пулковских высот и Шушар лифт может не входить под габаритный шкаф, поэтому подъём считаем заранее.</p><p>Собираем в день доставки, выравниваем, убираем упаковку и показываем уход за деревом. Гарантия на мебель — 18 месяцев.</p>` },
      { h2: 'Первые шаги', html: `<p>Начните с <a href="catalog.html">каталога</a> — в нём более 120 предметов из четырёх коллекций: столы, шкафы и витрины, комоды, кровати, тумбы и зеркала. Позиции со склада привозим за 2–4 дня, мебель на заказ под нестандартный проём изготавливаем от 3 недель.</p><p>Приезжайте в шоурум или напишите через <a href="contacts.html">контакты</a> — подберём мебель под ваши комнаты и посчитаем комплект.</p>` },
    ]
  },
  {
    slug: 'statya-mebel-nevskij-rajon-spb.html',
    title: 'Мебель из массива в Невском районе Санкт-Петербурга — МРУМ',
    h1: 'Мебель из массива в Невском районе Санкт-Петербурга',
    description: 'Где купить мебель из массива в Невском районе СПб: чем массив отличается от ДСП, что спросить в магазине, как добраться до салона МРУМ и как заказать доставку и сборку.',
    lead: 'Невский район — самый большой в городе: от Невского проспекта и «Елизаровской» до Рыбацкого, Кудрово и новых кварталов у Невы. Здесь много новостроек и молодых семей, поэтому важно понимать, где смотреть мебель из настоящего дерева, а не плёнку «под дерево».',
    date: '2026-12-31',
    dateText: 'декабрь 2026',
    read: '5 минут чтения',
    sections: [
      { h2: 'Где в Невском районе искать мебель', html: `<p>Мебельные точки в районе сосредоточены в торговых центрах у метро «Проспект Большевиков», «Ломоносовская» и «Дыбенко», а также на складах вдоль проспекта Обуховской Обороны. Разница между ними не в размере витрины, а в том, продают ли настоящий массив или ДСП с плёночным покрытием.</p><p>Смотреть мебель стоит там, где она стоит собранной: можно открыть ящики, потрогать шпон и сравнить оттенки при дневном свете. Так устроен наш шоурум на Комендантском проспекте, 4к2 в ТЦ «Круиз».</p>` },
      { h2: 'Массив, шпон или плёнка «под дерево»', html: `<p>Дешёвая мебель делается из ДСП или МДФ с плёнкой «под дерево»: покрытие не пропускает воздух, боится пара и со временем отходит по кромке. Натуральное дерево ведёт себя иначе: массив и шпон можно зашлифовать и обновить, и такая мебель служит 10–20 лет и дольше.</p><p>Спросите прямо, что из массива, а что на шпоне. Мы отвечаем честно: несущие детали и фасады — из дерева, корпус — на шпоне. Подробнее — в статьях <a href="statya-massiv-ili-shpon.html">«Массив или шпон»</a> и <a href="statya-massiv-ili-dsp.html">«Массив или ДСП»</a>.</p>` },
      { h2: 'Что спросить в мебельном магазине', html: `<ul><li>Кто производитель и где фабрика — мы работаем напрямую с фабрикой «Свобода».</li><li>Из чего фасады: массив, шпон или плёнка.</li><li>Какая фурнитура: доводчики, надёжный крепёж, регулируемые опоры.</li><li>Гарантия и срок службы — у нас гарантия 18 месяцев.</li><li>Как считают доставку и подъём на этаж.</li></ul><p>Если салон уходит от вопроса про материалы — это повод насторожиться.</p>` },
      { h2: 'Как добраться в МРУМ', html: `<p>Адрес: Санкт-Петербург, Комендантский проспект, 4 корпус 2, ТЦ «Круиз», 2-й этаж, секция 212. Из Невского района удобно доехать на машине по ЗСД или на метро с пересадкой на «Комендантский проспект». Работаем ежедневно с 11:00 до 19:00, телефон — 8 981 052-68-93.</p><p>Схема проезда — на странице <a href="contacts.html">«Контакты и шоурум»</a>. Если приехать не получается, покажем мебель по видеосвязи.</p>` },
      { h2: 'Доставка в Невский район', html: `<p>Доставка по Санкт-Петербургу — 2 500 ₽. Подъём на этаж — 7 ₽ за кг вручную или 14 ₽ за кг лифтом. В новостройках у Кудрово и Рыбацкого лифт может не входить под габаритный шкаф, поэтому подъём считаем заранее.</p><p>Собираем в день доставки, выравниваем, убираем упаковку и показываем уход за деревом. Гарантия на мебель — 18 месяцев.</p>` },
      { h2: 'Первые шаги', html: `<p>Начните с <a href="catalog.html">каталога</a> — в нём более 120 предметов из четырёх коллекций: столы, шкафы и витрины, комоды, кровати, тумбы и зеркала. Позиции со склада привозим за 2–4 дня, мебель на заказ под нестандартный проём изготавливаем от 3 недель.</p><p>Приезжайте в шоурум или напишите через <a href="contacts.html">контакты</a> — подберём мебель под ваши комнаты.</p>` },
    ]
  },
  {
    slug: 'statya-mebel-centralnyj-rajon-spb.html',
    title: 'Мебель из массива в Центральном районе Санкт-Петербурга — МРУМ',
    h1: 'Мебель из массива в Центральном районе Санкт-Петербурга',
    description: 'Мебель из массива для старого фонда Центрального района СПб: высокие потолки, нестандартные проёмы, лестницы вместо лифта. Как заказать по размерам и не ошибиться.',
    lead: 'Центральный район — это старый фонд с высокими потолками, толстыми стенами и нестандартными проёмами. Готовая мебель из магазина здесь часто не встаёт, поэтому рассказываем, как подобрать и заказать мебель по размерам.',
    date: '2026-12-31',
    dateText: 'декабрь 2026',
    read: '5 минут чтения',
    sections: [
      { h2: 'Особенности старого фонда', html: `<p>В домах на Невском, Пестеля или Фонтанки потолки бывают 3,2–4 метра, а проёмы и ниши — нестандартной ширины. Это значит, что типовой шкаф либо не доходит до потолка, либо не встаёт в проём. Второй момент — узкие лестницы и подъезды без грузового лифта.</p><p>Поэтому в центре особенно важно мерить и заказывать мебель под конкретную квартиру, а не подбирать «на глаз» в зале.</p>` },
      { h2: 'Как снять размеры правильно', html: `<p>Замеряйте не только ширину стены, но и высоту до потолка с учётом карнизов и лепнины, глубину ниш, выступы труб и радиаторов. Оставьте зазоры: для встроенного шкафа — 1–2 см по высоте, на плинтус и неровность стен.</p><p>Если сомневаетесь — закажите бесплатный замер в салоне: мастер приедет и снимет размеры сам.</p>` },
      { h2: 'Высокие потолки — высокий шкаф', html: `<p>В центре шкафы часто делают до 2,7–3,2 метра, с антресолью под сезонные вещи. Верхние секции удобно делать под закрытыми дверцами, а рабочую зону — на уровне вытянутой руки. Такая мебель выглядит встроенной и «обнимает» комнату.</p><p>Под высокие потолки подходят коллекции <a href="collection-bergen.html">«Берген»</a> и <a href="collection-florence.html">«Флоренция»</a> — их привозим под заказ по вашим размерам.</p>` },
      { h2: 'Правила, коридоры и лестницы', html: `<p>Перед заказом проверьте, как шкаф зайдёт в подъезд: ширина лестничного марша, размеры площадки и дверного проёма. Габаритные секции делают разборными — их собирают уже в комнате. Мы просчитываем маршрут заноса заранее, чтобы мебель не осталась во дворе.</p><p>Подъём на этаж без лифта — 7 ₽ за кг вручную, с лифтом — 14 ₽ за кг.</p>` },
      { h2: 'Материалы и отделка', html: `<p>Для центра уместны спокойные породы: светлый ясень, тёплое медовое дерево или орех. Фасады из массива и шпона можно реставрировать и шлифовать — это важно для исторических интерьеров. Подробнее — в статье <a href="statya-massiv-ili-shpon.html">«Массив или шпон»</a>.</p>` },
      { h2: 'Заказать мебель в центр', html: `<p>Покажем образцы, предложим <a href="statya-mebel-po-individualnym-razmeram.html">изготовление по индивидуальным размерам</a> и рассчитаем стоимость. Складские позиции привозим за 2–4 дня, нестандарт — от 3 недель. Доставка по Санкт-Петербургу — 2 500 ₽, сборка в день доставки, гарантия 18 месяцев.</p><p>Приезжайте в шоурум на Комендантском проспекте, 4к2 (ТЦ «Круиз», 2 этаж, секция 212) или напишите через <a href="contacts.html">контакты</a>: телефон 8 981 052-68-93, ежедневно с 11:00 до 19:00.</p>` },
    ]
  },
  {
    slug: 'statya-massiv-ili-dsp.html',
    title: 'Массив или ДСП: что выбрать для мебели — советы салона МРУМ',
    h1: 'Массив или ДСП: что выбрать для мебели',
    description: 'Чем мебель из массива отличается от ДСП и МДФ: прочность, экологичность, срок службы, ремонтопригодность и цена. Что выбрать для шкафа, комода и кровати. Разбор мебельного салона МРУМ.',
    lead: 'Массив и ДСП выглядят похоже на фото, но ведут себя в доме совершенно по-разному. Разбираем разницу по прочности, экологии, сроку службы и цене — чтобы выбор был осознанным.',
    date: '2026-12-31',
    dateText: 'декабрь 2026',
    read: '5 минут чтения',
    sections: [
      { h2: 'Что такое массив и что такое ДСП', html: `<p>Массив — это цельная древесина: доски и бруски из дуба, берёзы, ясеня или ореха. ДСП — древесная стружка, спрессованная со смолой, которую снаружи покрывают ламинатом или плёнкой. МДФ делают из мелкой стружки — он плотнее ДСП, но всё равно не цельное дерево.</p><p>Мы используем массив и шпон для фасадов и несущих деталей, а корпус — на шпоне. Так мебель остаётся прочной и при этом доступнее по цене.</p>` },
      { h2: 'Прочность и долговечность', html: `<p>Массив выдерживает нагрузку и перестановку, его крепёж можно перекручивать, а сколы — шлифовать и подкрашивать. ДСП боится влаги и точечной нагрузки: разбухшая кромка не восстанавливается, а перенесённый крепёж уже не держит.</p><p>Срок службы массива — 10–20 лет и дольше, ДСП в активной эксплуатации — 5–7 лет.</p>` },
      { h2: 'Экологичность', html: `<p>В ДСП-мебели связующим служат смолы, которые могут выделять формальдегид. Качественная плита соответствует нормам, но в спальне и детской натуральное дерево безопаснее и не даёт запаха. Массив «дышит» и регулирует влажность в комнате.</p>` },
      { h2: 'Ремонтопригодность и обновление', html: `<p>Мебель из массива можно обновить: зашлифовать, покрыть маслом или лаком, сменить фурнитуру — и она будет выглядеть как новая. ДСП чаще меняют целиком. Про уход за деревом читайте в статье <a href="statya-uhod-za-mebelyu-iz-massiva.html">«Как ухаживать за мебелью из массива»</a>.</p>` },
      { h2: 'Цена и что выбрать', html: `<p>ДСП дешевле на старте, массив дороже, но служит в 2–3 раза дольше, и его не нужно менять. Для шкафов, комодов, кроватей и обеденных столов массив оправдан; для скрытых внутренних ящиков допустима плита.</p><p>Посмотрите предметы из массива в <a href="catalog.html">каталоге</a> и сравните вживую — разницу в фактуре видно сразу. Если выбираете классику — загляните в статью <a href="statya-kak-vybrat-shkaf-iz-massiva.html">«Как выбрать шкаф из массива»</a>.</p>` },
      { h2: 'Подберём под ваши задачи', html: `<p>Поможем выбрать между массивом, шпоном и комбинированными вариантами под бюджет и комнату. Складские позиции — за 2–4 дня, заказ по размерам — от 3 недель, доставка по СПб — 2 500 ₽, гарантия 18 месяцев.</p><p>Приезжайте в шоурум на Комендантском проспекте, 4к2 или напишите через <a href="contacts.html">контакты</a>: телефон 8 981 052-68-93, ежедневно с 11:00 до 19:00.</p>` },
    ]
  },
  {
    slug: 'statya-shkaf-kupe-ili-raspashnoj.html',
    title: 'Шкаф-купе или распашной: что выбрать — советы салона МРУМ',
    h1: 'Шкаф-купе или распашной: что выбрать',
    description: 'Чем шкаф-купе отличается от распашного: место, удобство, надёжность механизмов, цена и ремонтопригодность. Что выбрать для спальни и прихожей. Разбор мебельного салона МРУМ в Санкт-Петербурге.',
    lead: 'Шкаф — самый крупный предмет в комнате, и от его типа зависит удобство на годы. Сравниваем шкаф-купе и распашной по месту, надёжности и цене, чтобы вы выбрали под свою комнату.',
    date: '2026-12-31',
    dateText: 'декабрь 2026',
    read: '4 минуты чтения',
    sections: [
      { h2: 'Чем они отличаются', html: `<p>В распашном шкафу двери открываются на петлях наружу, в купе — сдвигаются вдоль фасада по направляющим. Отсюда всё остальное: купе экономит место перед шкафом, но занимает 8–10 см в глубину под механизм; распашной занимает место при открывании, но внутри компактнее.</p>` },
      { h2: 'Место в комнате', html: `<p>В узкой прихожей или спальне, где перед шкафом мало места, выигрывает купе: дверь не распахивается и не мешает проходу. Если места достаточно, распашной удобнее в быту — видно сразу весь проём, ничего не «заезжает» друг за друга.</p>` },
      { h2: 'Надёжность механизмов', html: `<p>У распашного шкафа ломаться почти нечему: петли и ручки служат десятилетиями. У купе важны качественные направляющие и ролики — дешёвый механизм со временем начинает шуметь и заедать. Мы ставим доводчики и надёжные направляющие, чтобы двери ездили плавно и бесшумно.</p>` },
      { h2: 'Цена и ремонтопригодность', html: `<p>Распашной шкаф обычно дешевле при том же наполнении, а его петли и ручки легко заменить. Купе дороже из-за механизма, но экономит площадь. Оба варианта делаем из массива и шпона — фасады можно шлифовать и обновлять.</p><p>Про материалы — в статьях <a href="statya-massiv-ili-dsp.html">«Массив или ДСП»</a> и <a href="statya-kak-vybrat-shkaf-iz-massiva.html">«Как выбрать шкаф из массива»</a>.</p>` },
      { h2: 'Что выбрать', html: `<ul><li>узкая прихожая, мало места перед шкафом — купе;</li><li>просторная спальня — распашной;</li><li>высокий шкаф до потолка — подойдут оба, но у купе двери не бьют по карнизу;</li><li>частая перестановка — распашной проще и легче.</li></ul><p>В наших коллекциях есть оба типа: смотрите <a href="catalog.html">каталог шкафов и витрин</a>.</p>` },
      { h2: 'Подберём шкаф под вашу комнату', html: `<p>Покажем шкафы <a href="collection-bergen.html">«Берген»</a>, <a href="collection-sylvia.html">«Сильвия»</a>, <a href="collection-florence.html">«Флоренция»</a> и <a href="collection-cosmo.html">«Космо»</a>, рассчитаем наполнение и <a href="statya-mebel-po-individualnym-razmeram.html">изготовим по индивидуальным размерам</a> под ваш проём.</p><p>Шоурум: Комендантский проспект, 4к2, ТЦ «Круиз», 2 этаж, секция 212; телефон 8 981 052-68-93, ежедневно с 11:00 до 19:00, или <a href="contacts.html">контакты</a>.</p>` },
    ]
  },
  {
    slug: 'statya-mebel-po-individualnym-razmeram.html',
    title: 'Мебель по индивидуальным размерам: как заказать — МРУМ',
    h1: 'Мебель по индивидуальным размерам: как заказать',
    description: 'Как заказать мебель по индивидуальным размерам: замер, эскиз и расчёт, сроки изготовления, доставка и сборка. Что можно сделать под нестандартный проём. Советы салона МРУМ в СПб.',
    lead: 'Типовой шкаф не встаёт в проём, стол не помещается в нишу, а кровать нужна нестандартной длины — в этих случаях мебель делают по индивидуальным размерам. Разбираем весь путь заказа по шагам.',
    date: '2026-12-31',
    dateText: 'декабрь 2026',
    read: '5 минут чтения',
    sections: [
      { h2: 'Когда нужен индивидуальный размер', html: `<p>Заказ по размерам выручает, когда проём нестандартной ширины, потолки выше типовых, есть ниша или выступ трубы, а также когда нужно вписать мебель в конкретную стену до сантиметра. Часто так решают зоны в старом фонде и в новостройках с кривыми стенами.</p>` },
      { h2: 'Шаг 1. Замер', html: `<p>Сначала снимают точные размеры: ширину и высоту проёма, глубину ниши, высоту до потолка с учётом карнизов, положение розеток и труб. Неровность стен учитывают зазорами. Удобнее, когда замер делает мастер салона — мы приезжаем бесплатно.</p>` },
      { h2: 'Шаг 2. Эскиз и расчёт', html: `<p>По замерам делают эскиз: количество секций, полок и ящиков, тип дверей, фурнитура, выбранная отделка. На этом этапе согласуют наполнение и понимают итоговую цену. Мы работаем с фабрикой «Свобода» напрямую, поэтому цена фабрики — это и есть наша цена, без наценки.</p>` },
      { h2: 'Шаг 3. Изготовление и сроки', html: `<p>Позиции со склада привозим за 2–4 дня, мебель по индивидуальным размерам изготавливаем от 3 недель в зависимости от сложности и отделки. Срок фиксируем при оформлении заказа.</p>` },
      { h2: 'Шаг 4. Доставка и сборка', html: `<p>Доставка по Санкт-Петербургу — 2 500 ₽. Подъём на этаж — 7 ₽ за кг вручную или 14 ₽ за кг лифтом. Сборку делаем в день доставки, выравниваем, убираем упаковку и показываем уход за деревом. Гарантия — 18 месяцев.</p>` },
      { h2: 'Что можно заказать по размерам', html: `<p>Шкафы и витрины, комоды, кровати, столы, тумбы и зеркала — по сути любую позицию коллекций <a href="collection-bergen.html">«Берген»</a>, <a href="collection-sylvia.html">«Сильвия»</a>, <a href="collection-florence.html">«Флоренция»</a> и <a href="collection-cosmo.html">«Космо»</a> можно адаптировать под ваши размеры.</p><p>Начните с <a href="catalog.html">каталога</a> и приезжайте в шоурум на Комендантском проспекте, 4к2 (ТЦ «Круиз», 2 этаж, секция 212), ежедневно с 11:00 до 19:00, или напишите через <a href="contacts.html">контакты</a>: телефон 8 981 052-68-93.</p>` },
    ]
  },
  {
    slug: 'statya-mebel-krasnoselskij-rajon-spb.html',
    title: 'Мебель из массива в Красносельском районе Санкт-Петербурга — МРУМ',
    h1: 'Мебель из массива в Красносельском районе Санкт-Петербурга',
    description: 'Где купить мебель из массива в Красносельском районе СПб: Красное Село, Юго-Запад, Балтийская жемчужина. Чем массив отличается от ДСП, как заказать доставку и сборку в салоне МРУМ.',
    lead: 'Красносельский район — это плотная застройка Юго-Запада, «Балтийская жемчужина» у Финского залива и Красное Село. Здесь много новостроек и семей, которым нужна прочная мебель «всерьёз и надолго». Разбираем, как её выбрать и заказать.',
    date: '2026-12-31',
    dateText: 'декабрь 2026',
    read: '5 минут чтения',
    sections: [
      { h2: 'Где искать мебель в Красносельском районе', html: `<p>Точки с мебелью есть у метро «Автово», «Ленинский проспект» и «Проспект Ветеранов», а также в торговых центрах на Петергофском шоссе. Разница между салонами не в размере зала, а в том, продают ли настоящий массив или ДСП с плёнкой «под дерево».</p><p>Мебель стоит смотреть собранной: открыть ящики, потрогать шпон, сравнить оттенки при дневном свете. Так работает наш шоурум на Комендантском проспекте, 4к2 в ТЦ «Круиз».</p>` },
      { h2: 'Массив, шпон или плёнка', html: `<p>Плёночное покрытие на ДСП не пропускает воздух, боится пара и со временем отходит по кромке. Натуральное дерево можно зашлифовать и обновить — такая мебель служит 10–20 лет и дольше. Подробнее — в статьях <a href="statya-massiv-ili-shpon.html">«Массив или шпон»</a> и <a href="statya-massiv-ili-dsp.html">«Массив или ДСП»</a>.</p>` },
      { h2: 'Что важно для новостроек Юго-Запада', html: `<p>В новых домах у Финского залива часто панорамные окна и много света — светлое дерево (ясень, орех Милано) здесь смотрится особенно выигрышно. Шкафы удобно делать до потолка, с антресолями под сезонные вещи.</p><p>Проверьте маршрут заноса: в некоторых подъездах лифт не входит под габаритный шкаф.</p>` },
      { h2: 'Как добраться в МРУМ', html: `<p>Адрес: Санкт-Петербург, Комендантский проспект, 4 корпус 2, ТЦ «Круиз», 2-й этаж, секция 212. Из Красносельского района удобно доехать на машине по ЗСД. Работаем ежедневно с 11:00 до 19:00, телефон — 8 981 052-68-93. Схема — на странице <a href="contacts.html">«Контакты и шоурум»</a>.</p>` },
      { h2: 'Доставка в Красносельский район', html: `<p>Доставка по Санкт-Петербургу — 2 500 ₽. Подъём на этаж — 7 ₽ за кг вручную или 14 ₽ за кг лифтом. Собираем в день доставки, выравниваем и убираем упаковку. Гарантия на мебель — 18 месяцев.</p>` },
      { h2: 'С чего начать', html: `<p>Посмотрите <a href="catalog.html">каталог</a> из четырёх коллекций — более 120 предметов: шкафы и витрины, комоды, кровати, столы, тумбы и зеркала. Складские позиции — за 2–4 дня, нестандарт — от 3 недель. Приезжайте в шоурум или напишите через <a href="contacts.html">контакты</a>.</p>` },
    ]
  },
  {
    slug: 'statya-mebel-kalininskij-rajon-spb.html',
    title: 'Мебель из массива в Калининском районе Санкт-Петербурга — МРУМ',
    h1: 'Мебель из массива в Калининском районе Санкт-Петербурга',
    description: 'Где купить мебель из массива в Калининском районе СПб: Гражданка, Академическая, Политехническая. Выбор мебели, замер, доставка и сборка от салона МРУМ в Санкт-Петербурге.',
    lead: 'Калининский район — от Гражданки и Академической до Пискарёвки и Политехнической. Район плотно застроен, и вопрос «где взять мебель из настоящего дерева, а не ДСП» стоит остро. Поможем разобраться.',
    date: '2026-12-31',
    dateText: 'декабрь 2026',
    read: '4 минуты чтения',
    sections: [
      { h2: 'Где в Калининском районе смотреть мебель', html: `<p>Мебельные магазины сосредоточены у метро «Гражданский проспект», «Академическая» и «Пискарёвская», а также в торговых центрах на проспекте Просвещения. Но по-настоящему оценить дерево можно только там, где мебель стоит собранной и её дают трогать.</p><p>Наш шоурум на Комендантском проспекте, 4к2 стоит в соседнем Приморском районе — из Калининского до него удобно доехать на машине по проспекту Испытателей и Каменоостровскому.</p>` },
      { h2: 'Массив против ДСП', html: `<p>Массив и шпон можно шлифовать и обновлять, они держат нагрузку и служат 10–20 лет. ДСП с плёнкой дешевле на старте, но боится влаги и не ремонтируется. Что выбрать — разбираем в статье <a href="statya-massiv-ili-dsp.html">«Массив или ДСП»</a>.</p>` },
      { h2: 'Что спросить в магазине', html: `<ul><li>Из чего фасады: массив, шпон или плёнка.</li><li>Кто производитель и где фабрика — мы работаем с фабрикой «Свобода» напрямую.</li><li>Какая фурнитура и есть ли доводчики.</li><li>Гарантия и срок службы — у нас гарантия 18 месяцев.</li><li>Как считают доставку и подъём на этаж.</li></ul>` },
      { h2: 'Как добраться в МРУМ', html: `<p>Санкт-Петербург, Комендантский проспект, 4 корпус 2, ТЦ «Круиз», 2-й этаж, секция 212; ежедневно с 11:00 до 19:00, телефон 8 981 052-68-93. Подробная схема проезда — на странице <a href="contacts.html">«Контакты и шоурум»</a>.</p>` },
      { h2: 'Доставка в Калининский район', html: `<p>Доставка по городу — 2 500 ₽, подъём — 7 ₽ за кг вручную или 14 ₽ за кг лифтом. Сборка в день доставки, гарантия 18 месяцев. Позиции со склада привозим за 2–4 дня.</p>` },
      { h2: 'Первые шаги', html: `<p>Откройте <a href="catalog.html">каталог</a> или закажите звонок через <a href="contacts.html">контакты</a> — подберём мебель под ваши комнаты и посчитаем комплект. Про выбор шкафа читайте в статье <a href="statya-kak-vybrat-shkaf-iz-massiva.html">«Как выбрать шкаф из массива»</a>.</p>` },
    ]
  },
  {
    slug: 'statya-detskaya-iz-massiva.html',
    title: 'Детская из массива: безопасная мебель для ребёнка — МРУМ',
    h1: 'Детская из массива: как выбрать безопасную мебель',
    description: 'Мебель для детской из массива: почему дерево безопаснее ДСП, кровать и стол по росту, хранение игрушек, цвета и покрытия. Советы мебельного салона МРУМ в Санкт-Петербурге.',
    lead: 'В детской мебель должна быть безопасной, прочной и растущей вместе с ребёнком. Рассказываем, почему здесь особенно важен массив и как собрать комнату на годы.',
    date: '2026-12-31',
    dateText: 'декабрь 2026',
    read: '5 минут чтения',
    sections: [
      { h2: 'Почему именно массив', html: `<p>В ДСП связующим служат смолы, которые могут выделять формальдегид; качественная плита соответствует нормам, но натуральное дерево безопаснее и не даёт запаха. Массив «дышит», регулирует влажность и не накапливает статику — для детской это плюс. Подробнее — в статье <a href="statya-massiv-ili-dsp.html">«Массив или ДСП»</a>.</p>` },
      { h2: 'Кровать по росту', html: `<p>Детям удобны кровати с бортиком и невысокие, чтобы можно было забраться самостоятельно. Подростку подойдёт полноценная кровать 90×200 или 120×200 с ящиками для белья внизу. Изголовье лучше мягкое или с наклоном — так удобнее читать.</p><p>В коллекциях <a href="collection-bergen.html">«Берген»</a> и <a href="collection-sylvia.html">«Сильвия»</a> есть кровати разных размеров.</p>` },
      { h2: 'Стол и рабочее место', html: `<p>Письменный стол ставьте у окна, свет — слева для правши. Высота стола 72–76 см подходит школьнику, для малыша — ниже. Растущий стул или регулируемое кресло сэкономят на замене мебели через год.</p>` },
      { h2: 'Хранение игрушек и вещей', html: `<p>Комод и открытые полки на уровне ребёнка: то, чем пользуется сам, — внизу; сезонные вещи — на антресоли. Ящики с доводчиками берегут пальцы, а стеллаж с открытыми секциями легко переставлять под растущие коллекции.</p>` },
      { h2: 'Цвета и покрытия', html: `<p>Светлое дерево — ясень, орех Милано — зрительно увеличивает комнату и не надоедает. Покрытие выбирайте с защитой от влаги и царапин: детская мебель испытывается активнее любой другой. Об уходе — в статье <a href="statya-uhod-za-mebelyu-iz-massiva.html">про уход за массивом</a>.</p>` },
      { h2: 'Соберём детскую вместе', html: `<p>Подберём кровать, комод, стол и хранение в едином стиле. В <a href="catalog.html">каталоге</a> — более 120 предметов из четырёх коллекций. Шоурум: Комендантский проспект, 4к2 (ТЦ «Круиз», 2 этаж, секция 212), ежедневно с 11:00 до 19:00; телефон 8 981 052-68-93, <a href="contacts.html">контакты</a>.</p>` },
    ]
  },
  {
    slug: 'statya-obedennaya-gruppa-iz-massiva.html',
    title: 'Обеденная группа из массива: стол и стулья — МРУМ',
    h1: 'Обеденная группа из массива: как выбрать стол и стулья',
    description: 'Как выбрать обеденный стол и стулья из массива: размеры на число человек, форма, высота, материалы и уход. Подбор обеденной группы под кухню и столовую. Советы салона МРУМ в СПб.',
    lead: 'Обеденный стол — центр дома: за ним завтракают, работают и собираются праздничные компании. Разбираем, как выбрать размер, форму и стулья, чтобы всем хватало места.',
    date: '2026-12-31',
    dateText: 'декабрь 2026',
    read: '4 минуты чтения',
    sections: [
      { h2: 'Какая ширина стола нужна', html: `<p>Считайте по 60 см на человека с каждой длинной стороны. На четверых достаточно стола 120×80 см, на шестерых — 160–180×90 см, на восемь — от 200 см. Оставляйте минимум 70–80 см свободного прохода вокруг стола, чтобы отодвинуть стул.</p>` },
      { h2: 'Форма стола', html: `<p>Прямоугольный стол экономит место и подходит для столовой у стены. Круглый или овальный удобнее для разговора и безопаснее для детей — нет острых углов. В небольшую кухню впишется круглый стол 100–110 см или складной.</p>` },
      { h2: 'Высота и стулья', html: `<p>Стандартная высота обеденного стола — 72–76 см, сиденья стула — 44–46 см, чтобы колени не упирались в столешницу. Стулья с мягким сиденьем удобнее для долгих ужинов, с высокой спинкой — для осанки. На 4-местный стол ставьте 4 стула, на 6-местный — 4–6, чтобы не тесниться.</p>` },
      { h2: 'Материалы и уход', html: `<p>Столешница из массива тёплая и живая, но требует защиты от горячего и влаги: подставки и периодическое обновление маслом. Шпон визуально легче и устойчивее к перепадам. О правилах ухода читайте в статье <a href="statya-uhod-za-mebelyu-iz-massiva.html">«Как ухаживать за мебелью из массива»</a>.</p>` },
      { h2: 'Как вписать в интерьер', html: `<p>Обеденная группа задаёт тон: к классическому столу подойдут стулья с филёнчатым фасадом, к минимализму — прямые линии без декора. Один оттенок дерева на стол, стулья и буфет соберёт столовую в целое. Журнальный и обеденные столы есть в коллекциях <a href="collection-bergen.html">«Берген»</a>, <a href="collection-sylvia.html">«Сильвия»</a>, <a href="collection-florence.html">«Флоренция»</a> и <a href="collection-cosmo.html">«Космо»</a>.</p>` },
      { h2: 'Подберём обеденную группу', html: `<p>Посмотрите столы и стулья в <a href="catalog.html">каталоге</a> — более 120 предметов из четырёх коллекций. Поможем подобрать размер под вашу кухню или столовую. Шоурум: Комендантский проспект, 4к2, ТЦ «Круиз», 2 этаж, секция 212; телефон 8 981 052-68-93, <a href="contacts.html">контакты</a>, ежедневно с 11:00 до 19:00.</p>` },
    ]
  }
];

/* Вопросы-ответы для отдельных статей (разметка FAQPage + видимый аккордеон). */
const ARTICLE_FAQ = {
  'statya-massiv-ili-dsp.html': [
    { q: 'Что прочнее — массив или ДСП?', a: 'Массив прочнее: он держит нагрузку и перестановку, крепёж можно перекручивать, а сколы — шлифовать. ДСП боится влаги и точечной нагрузки, разбухшая кромка не восстанавливается.' },
    { q: 'Сколько служит мебель из массива?', a: 'При правильном уходе — 10–20 лет и дольше, ДСП в активной эксплуатации — 5–7 лет. Мебель из массива можно обновить: зашлифовать и покрыть маслом или лаком.' },
    { q: 'Массив безопаснее для здоровья?', a: 'Да, натуральное дерево не содержит связующих смол и не выделяет формальдегид, «дышит» и регулирует влажность. Для спальни и детской это особенно важно.' }
  ],
  'statya-shkaf-kupe-ili-raspashnoj.html': [
    { q: 'Что компактнее — купе или распашной шкаф?', a: 'Купе экономит место перед шкафом: дверь не распахивается и не мешает проходу. Зато механизм занимает 8–10 см в глубину, поэтому распашной компактнее внутри.' },
    { q: 'Что надёжнее?', a: 'В распашном шкафу ломаться почти нечему — петли служат десятилетиями. В купе важны качественные направляющие и ролики: мы ставим доводчики, чтобы двери ездили плавно и бесшумно.' },
    { q: 'Можно ли сделать шкаф по индивидуальным размерам?', a: 'Да, делаем шкафы под ваш проём и высоту потолка из массива и шпона. Изготовление нестандарта — от 3 недель, срок фиксируем в заказе.' }
  ],
  'statya-mebel-po-individualnym-razmeram.html': [
    { q: 'Что можно заказать по индивидуальным размерам?', a: 'Шкафы и витрины, комоды, кровати, столы, тумбы и зеркала — по сути любую позицию четырёх коллекций. Адаптируем под ваш проём и высоту потолка.' },
    { q: 'Сколько стоит изготовление на заказ?', a: 'Цена зависит от размера, наполнения и материала фасадов. Мы работаем с фабрикой «Свобода» напрямую, поэтому цена фабрики — это и есть наша цена, без наценки.' },
    { q: 'Сколько ждать заказ?', a: 'Позиции со склада привозим за 2–4 дня, мебель по индивидуальным размерам изготавливаем от 3 недель в зависимости от сложности и отделки.' }
  ],
  'statya-detskaya-iz-massiva.html': [
    { q: 'Почему для детской лучше массив?', a: 'Натуральное дерево безопаснее: не выделяет формальдегид, не даёт запаха, «дышит» и не накапливает статику. Качественная плита тоже соответствует нормам, но дерево выигрывает в спальне и детской.' },
    { q: 'Какую кровать выбрать ребёнку?', a: 'Младшим — невысокую кровать с бортиком, чтобы забираться самостоятельно; подростку — полноценную 90×200 или 120×200 с ящиками для белья внизу.' },
    { q: 'Какое покрытие выбрать для детской мебели?', a: 'Защищённое от влаги и царапин: детская мебель испытывается активнее любой другой. Светлое дерево — ясень, орех Милано — зрительно увеличивает комнату.' }
  ],
  'statya-obedennaya-gruppa-iz-massiva.html': [
    { q: 'Какой размер обеденного стола выбрать?', a: 'Считайте по 60 см на человека с каждой длинной стороны: на четверых — 120×80 см, на шестерых — 160–180×90 см, на восемь — от 200 см. Вокруг оставляйте 70–80 см прохода.' },
    { q: 'Какая высота стола и стульев?', a: 'Стандартная высота стола — 72–76 см, сиденья стула — 44–46 см, чтобы колени не упирались в столешницу.' },
    { q: 'Что выбрать — массив или шпон для столешницы?', a: 'Массив тёплый и живой, но требует защиты от горячего и влаги. Шпон визуально легче и устойчивее к перепадам. Мы делаем оба варианта.' }
  ],
  'statya-mebel-nevskij-rajon-spb.html': [
    { q: 'Где купить мебель из массива в Невском районе?', a: `Наш шоурум — на Комендантском проспекте, 4к2 в ТЦ «Круиз», но доставку во все адреса Невского района делаем регулярно. Готовые позиции привозим за 2–4 дня, нестандарт — от 3 недель.` },
    { q: 'Сколько стоит доставка в Невский район?', a: 'Доставка по Санкт-Петербургу — 2 500 ₽. Подъём на этаж — 7 ₽ за кг вручную или 14 ₽ за кг лифтом. Сборку делаем в день доставки.' }
  ],
  'statya-mebel-centralnyj-rajon-spb.html': [
    { q: 'Подойдёт ли ваша мебель для старого фонда?', a: 'Да — мы делаем мебель по индивидуальным размерам под нестандартные проёмы, высокие потолки и ниши. Замер в центре — бесплатно, нестандарт изготавливаем от 3 недель.' },
    { q: 'Как занести шкаф в квартиру без грузового лифта?', a: 'Габаритные секции делаем разборными и собираем уже в комнате. Маршрут заноса просчитываем заранее: ширину лестницы, площадку и дверной проём.' }
  ]
};

const DISTRICTS = [
  { name: 'Приморский район', href: 'contacts.html' },
  { name: 'Выборгский район', href: 'statya-mebel-vyborgskij-rajon-spb.html' },
  { name: 'Калининский район', href: 'statya-mebel-kalininskij-rajon-spb.html' },
  { name: 'Невский район', href: 'statya-mebel-nevskij-rajon-spb.html' },
  { name: 'Центральный район', href: 'statya-mebel-centralnyj-rajon-spb.html' },
  { name: 'Московский район', href: 'statya-mebel-moskovskij-rajon-spb.html' },
  { name: 'Красносельский район', href: 'statya-mebel-krasnoselskij-rajon-spb.html' }
];

const articleCard = (a, plain) => `<a class="post-card${plain ? '' : ' reveal'}" href="${a.slug}">
  <div class="post-card__meta"><span>${a.dateText}</span><span>·</span><span>${a.read}</span></div>
  <h3>${a.h1}</h3>
  <p>${a.description}</p>
  <span class="post-card__more">Читать ${icon('arrow')}</span>
</a>`;

const articlesPage = () => page({
  title: 'Статьи о мебели из массива и шпона — салон МРУМ',
  description: 'Полезные статьи о мебели из массива и шпона: как выбрать шкаф, чем массив отличается от шпона, как собрать спальню и ухаживать за деревом. Советы мебельного салона МРУМ в Санкт-Петербурге.',
  current: 'articles',
  path: 'stati.html',
  jsonld: ld(
    crumbLd([['index.html', 'Главная'], ['stati.html', 'Статьи']]),
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Статьи о мебели из массива',
      url: `${SITE_URL}/stati.html`,
      description: 'Полезные статьи о мебели из массива и шпона от салона МРУМ.',
      hasPart: ARTICLES.map((a) => ({ '@type': 'Article', headline: a.h1, url: `${SITE_URL}/${a.slug}` }))
    }
  ),
  body: `
<div class="wrap">
  ${crumbs([['index.html', 'Главная'], ['stati.html', 'Статьи']])}
  <div class="page-head">
    <span class="kicker">Полезное</span>
    <h1>Статьи о мебели из массива</h1>
    <p class="lead">Разбираем вопросы, которые чаще всего задают перед покупкой: как выбрать шкаф, чем массив отличается от шпона, как собрать спальню и ухаживать за деревом. Пишем по делу и из своего опыта работы с фабрикой «Свобода».</p>
  </div>
  <div class="posts">
    ${ARTICLES.map(articleCard).join('\n    ')}
  </div>
</div>

<section class="section section--tight" style="padding-top:0">
  <div class="wrap">
    <div class="section-head">
      <div>
        <span class="kicker">Санкт-Петербург</span>
        <h2 style="margin-top:16px">Мебель по районам города</h2>
        <p class="lead">Шоурум МРУМ находится в Приморском районе, но доставку и сборку мы делаем во все районы Петербурга. Собрали подборки для самых частых адресов.</p>
      </div>
    </div>
    <div class="district-links">
      ${DISTRICTS.map((d) => `<a class="district-link" href="${d.href}">${icon('pin')}<span>${d.name}</span>${icon('arrow')}</a>`).join('\n      ')}
    </div>
  </div>
</section>

${consultForm('Не нашли ответ? Задайте вопрос напрямую')}
`
});

const relatedArticles = (a) => {
  const i = ARTICLES.findIndex((x) => x.slug === a.slug);
  const pick = [1, 2, 3].map((k) => ARTICLES[(i + k) % ARTICLES.length]);
  return `<section class="section section--tight" style="padding-top:0">
  <div class="wrap">
    <div class="section-head">
      <div>
        <span class="kicker">Читайте также</span>
        <h2 style="margin-top:16px">Другие статьи о мебели</h2>
      </div>
      <a class="link-more" href="stati.html">Все статьи ${icon('arrow')}</a>
    </div>
    <div class="posts">
      ${pick.map(articleCard).join('\n      ')}
    </div>
  </div>
</section>`;
};

const articlePage = (a) => {
  const faq = ARTICLE_FAQ[a.slug];
  return page({
  title: a.title,
  description: a.description,
  current: 'articles',
  path: a.slug,
  ogType: 'article',
  image: a.image,
  jsonld: ld(
    crumbLd([['index.html', 'Главная'], ['stati.html', 'Статьи'], [a.slug, a.h1]]),
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: a.h1,
      description: a.description,
      image: [ogImage(a.image)],
      datePublished: a.date,
      dateModified: a.date,
      inLanguage: 'ru-RU',
      author: { '@type': 'Organization', name: 'МРУМ' },
      publisher: { '@id': `${SITE_URL}/#store` },
      mainEntityOfPage: `${SITE_URL}/${a.slug}`
    },
    faq ? faqLd(faq) : null
  ),
  body: `
<div class="wrap">
  ${crumbs([['index.html', 'Главная'], ['stati.html', 'Статьи'], [a.slug, a.h1]])}
  <article class="post">
    <div class="page-head">
      <span class="kicker">Статьи · ${a.dateText}</span>
      <h1>${a.h1}</h1>
      <p class="lead">${a.lead}</p>
      <div class="tags" style="margin-top:18px">
        <span class="tag">${a.read}</span>
      </div>
    </div>
    <div class="prose">
${a.sections.map((s) => `      <h2>${s.h2}</h2>\n${s.html}`).join('\n')}
    </div>
  </article>
</div>

${faq ? faqBlock(faq, 'Частые вопросы') : ''}

${relatedArticles(a)}

${consultForm('Подберём мебель под ваш интерьер')}
`
  });
};

/* ---------------------------------------------------- sitemap.xml и robots.txt */
const sitemapXml = () => {
  const today = new Date().toISOString().slice(0, 10);
  const item = (loc, prio, images) =>
    `  <url>\n    <loc>${SITE_URL}/${loc}</loc>\n    <lastmod>${today}</lastmod>` +
    `<changefreq>weekly</changefreq>\n    <priority>${prio}</priority>` +
    (images && images.length
      ? '\n' + images.map((src) => `    <image:image><image:loc>${absUrl(src)}</image:loc></image:image>`).join('\n')
      : '') +
    `\n  </url>`;
  const list = [
    ['', '1.0'],
    ['catalog.html', '0.9'],
    ['shkafy-kupe.html', '0.8', PRODUCTS.filter((p) => p.category === 'kupe').slice(0, 1).map((p) => p.images[0].src)],
    ['uglovaya-mebel.html', '0.8', ['assets/img/gallery/15-vitrina-uglovaya.jpg']],
    ...LIVE_COLLECTIONS.map((c) => [c.slug, '0.8', c.hero ? [c.hero] : null]),
    ['delivery.html', '0.6'],
    ['stati.html', '0.7'],
    ...ARTICLES.map((a) => [a.slug, '0.6', a.image ? [a.image] : null]),
    ['about.html', '0.6'],
    ['contacts.html', '0.7'],
    ...PRODUCTS.map((p) => [productUrl(p), '0.6', p.images.slice(0, 3).map((im) => im.src)])
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n` +
    `${list.map(([l, pr, im]) => item(l, pr, im)).join('\n')}\n</urlset>\n`;
};
const robotsTxt = () => `User-agent: *
Allow: /
Disallow: /404.html

Host: ${SITE_URL}
Clean-param: cat /catalog.html

Sitemap: ${SITE_URL}/sitemap.xml
`;

/* IndexNow: файл-ключ {key}.txt в корне + мгновенная отправка URL в Яндекс/Bing. */
const INDEXNOW_KEY = '3f9a7c1e5b2d84a6f0c3e91d7b4a56d2';

/* -------------------------------------------------------------------- запуск */
console.log('Собираю страницы…');
write('assets/js/products.js', productsJs());
write('index.html', homePage());
write('catalog.html', catalogPage());
write('shkafy-kupe.html', kupePage());
write('uglovaya-mebel.html', ugolPage());
Object.values(COLLECTIONS).forEach((c) => write(c.slug, c.soon ? collectionPageSoon(c) : collectionPage(c)));
PRODUCTS.forEach((p) => write(productUrl(p), productPage(p)));
write('delivery.html', deliveryPage());
write('stati.html', articlesPage());
ARTICLES.forEach((a) => write(a.slug, articlePage(a)));
write('about.html', aboutPage());
write('contacts.html', contactsPage());
write('404.html', notFoundPage());
write('robots.txt', robotsTxt());
write('sitemap.xml', sitemapXml());
write(`${INDEXNOW_KEY}.txt`, INDEXNOW_KEY + '\n');
console.log('Готово.');
