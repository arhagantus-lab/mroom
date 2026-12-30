/* ==========================================================================
   МРУМ — логика сайта: корзина, фильтры каталога, галерея, формы.
   Без зависимостей, работает при открытии index.html прямо с диска.
   ========================================================================== */
(function () {
  'use strict';

  var PR = window.MROOM_PRODUCTS || {};
  var CART_KEY = 'mroom-cart-v1';
  var SHIPPING = { pickup: 0, spb: 2500, lo: 2800, russia: 4500, assemblyRate: 0.05 };
  var asmCost = function (sum) { return Math.round(sum * SHIPPING.assemblyRate); };

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function money(n) {
    return Number(n).toLocaleString('ru-RU') + ' ₽';
  }

  /* ---------------------------------------------------------------- хранилище */
  var memory = {};
  function store(key, val) {
    try {
      if (val === undefined) return window.localStorage.getItem(key);
      window.localStorage.setItem(key, val);
    } catch (e) {
      if (val === undefined) return memory[key] || null;
      memory[key] = val;
    }
    return null;
  }

  /* -------------------------------------------------------------------- корзина */
  function readCart() {
    try {
      var raw = store(CART_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr.filter(function (l) { return PR[l.id]; }) : [];
    } catch (e) { return []; }
  }
  function writeCart(cart) {
    store(CART_KEY, JSON.stringify(cart));
    renderCart();
  }
  function addToCart(id, qty, opts) {
    if (!PR[id]) return;
    opts = opts || {};
    var finKey = opts.finishKey || '';
    var cart = readCart();
    var line = cart.filter(function (l) { return l.id === id && (l.finishKey || '') === finKey; })[0];
    if (line) line.qty += qty || 1;
    else cart.push({
      id: id, qty: qty || 1,
      price: opts.price || null,
      finish: opts.finish || null,
      finishKey: finKey
    });
    writeCart(cart);
    toast(PR[id].title + (opts.finish ? ' (' + opts.finish + ')' : '') + ' — в корзине');
  }
  function setQty(id, finKey, qty) {
    var cart = readCart();
    cart.forEach(function (l) {
      if (l.id === id && (l.finishKey || '') === (finKey || '')) l.qty = Math.max(1, Math.min(20, qty));
    });
    writeCart(cart);
  }
  function removeLine(id, finKey) {
    writeCart(readCart().filter(function (l) { return !(l.id === id && (l.finishKey || '') === (finKey || '')); }));
  }
  function cartTotals() {
    var cart = readCart();
    var count = 0, sum = 0, old = 0;
    cart.forEach(function (l) {
      var p = PR[l.id];
      var unit = l.price || p.price;
      count += l.qty;
      sum += unit * l.qty;
      old += (p.oldPrice || unit) * l.qty;
    });
    return { cart: cart, count: count, sum: sum, old: old, save: old - sum };
  }

  /* --------------------------------------------------------------- отрисовка */
  var cartEl = $('#cart');
  var cartBody = $('#cartBody');
  var cartFoot = $('#cartFoot');
  var checkoutMode = false;

  function lineMarkup(l) {
    var p = PR[l.id];
    var unit = l.price || p.price;
    var fk = l.finishKey || '';
    return '<div class="cart-line">' +
      '<a class="cart-line__img" href="' + p.url + '"><img src="' + p.image + '" alt="' + p.title + '" loading="lazy"></a>' +
      '<div>' +
        '<div class="cart-line__top">' +
          '<div>' +
            '<a class="cart-line__title" href="' + p.url + '">' + p.title + '</a>' +
            '<div class="cart-line__coll">Коллекция ' + p.collection + ' · арт. ' + p.art + (l.finish ? ' · ' + l.finish : '') + '</div>' +
          '</div>' +
          '<div class="cart-line__price">' + money(unit * l.qty) + '</div>' +
        '</div>' +
        '<div class="cart-line__bottom">' +
          '<span class="qty">' +
            '<button type="button" data-qty="-1" data-id="' + l.id + '" data-fk="' + fk + '" aria-label="Меньше">−</button>' +
            '<span>' + l.qty + '</span>' +
            '<button type="button" data-qty="1" data-id="' + l.id + '" data-fk="' + fk + '" aria-label="Больше">+</button>' +
          '</span>' +
          '<button class="cart-line__del" type="button" data-del="' + l.id + '" data-fk="' + fk + '">Удалить</button>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function renderCart() {
    var t = cartTotals();
    var countEl = $('#cartCount');
    if (countEl) countEl.textContent = t.count;

    if (!cartEl) return;

    if (!t.cart.length) {
      checkoutMode = false;
      cartBody.innerHTML = '<div class="cart__empty">' +
        '<svg class="ic" aria-hidden="true"><use href="#i-cart"/></svg>' +
        '<p>Корзина пуста. Выберите мебель в <a class="link-more" href="catalog.html">каталоге</a> — соберём комплект и посчитаем доставку.</p>' +
        '</div>';
      cartFoot.hidden = true;
      cartFoot.innerHTML = '';
      return;
    }

    if (checkoutMode) {
      cartBody.innerHTML = checkoutMarkup(t);
    } else {
      cartBody.innerHTML = t.cart.map(lineMarkup).join('');
    }

    cartFoot.hidden = false;
    cartFoot.innerHTML = t.cart.length && !checkoutMode
      ? '<div class="cart__sum"><span>Товары (' + t.count + ' шт.)</span><span>' + money(t.old) + '</span></div>' +
        (t.save > 0 ? '<div class="cart__sum"><span>Ваша скидка</span><span>−' + money(t.save) + '</span></div>' : '') +
        '<div class="cart__sum cart__sum--total"><span>Итого</span><span>' + money(t.sum) + '</span></div>' +
        '<p class="cart__note">Доставка и сборка рассчитываются при оформлении. Самовывоз из шоурума — бесплатно.</p>' +
        '<button class="btn btn--brass btn--wide" type="button" id="toCheckout">Оформить заказ</button>'
      : '';
  }

  function checkoutMarkup(t) {
    return '<div class="form" style="gap:14px">' +
      '<div class="field"><label for="co-name">Имя</label>' +
        '<input class="input" id="co-name" type="text" placeholder="Как к вам обращаться" required>' +
        '<span class="form__err">Укажите имя</span></div>' +
      '<div class="field"><label for="co-phone">Телефон</label>' +
        '<input class="input" id="co-phone" type="tel" placeholder="+7 (___) ___-__-__" required>' +
        '<span class="form__err">Нужен телефон, чтобы согласовать доставку</span></div>' +
      '<div class="field"><label for="co-email">Почта (необязательно)</label>' +
        '<input class="input" id="co-email" type="email" placeholder="name@mail.ru"></div>' +
      '<div class="field"><label for="co-ship">Доставка</label>' +
        '<select class="input" id="co-ship">' +
          '<option value="spb">Санкт-Петербург в пределах КАД — 2 500 ₽</option>' +
          '<option value="lo">Ленинградская область — 2 800 ₽</option>' +
          '<option value="russia">Россия, транспортной компанией — 4 500 ₽</option>' +
          '<option value="pickup">Заберу из шоурума сам — 0 ₽</option>' +
        '</select></div>' +
      '<label class="check"><input type="checkbox" id="co-assembly" checked> <span>Сборка и установка — ' + (SHIPPING.assemblyRate * 100) + '% от стоимости мебели</span></label>' +
      '<div class="field"><label for="co-comment">Комментарий</label>' +
        '<textarea class="input" id="co-comment" style="min-height:84px" placeholder="Этаж, лифт, удобное время, пожелания"></textarea></div>' +
      '<div class="cart__sum" style="border-top:1px dashed #E6DCCB;padding-top:12px;margin-top:4px">' +
        '<span>Мебель</span><span>' + money(t.sum) + '</span></div>' +
      '<div class="cart__sum"><span>Доставка</span><span id="co-ship-sum">2 500 ₽</span></div>' +
      '<div class="cart__sum"><span>Сборка</span><span id="co-assembly-sum">' + money(asmCost(t.sum)) + '</span></div>' +
      '<div class="cart__sum cart__sum--total"><span>Итого</span><span id="co-total">' + money(t.sum + 2500 + asmCost(t.sum)) + '</span></div>' +
      '<button class="btn btn--brass btn--wide" type="button" id="coSubmit">Подтвердить заказ</button>' +
      '<button class="btn btn--ghost btn--wide" type="button" id="coBack">← Вернуться в корзину</button>' +
      '<p class="cart__note">Заказ не оплачивается на сайте: менеджер перезвонит, уточнит детали и пришлёт счёт.</p>' +
      '</div>';
  }

  function recalcCheckout() {
    var t = cartTotals();
    var ship = $('#co-ship');
    var asm = $('#co-assembly');
    if (!ship || !asm) return;
    var shipSum = SHIPPING[ship.value] || 0;
    var asmSum = asm.checked ? asmCost(t.sum) : 0;
    $('#co-ship-sum').textContent = shipSum ? money(shipSum) : 'бесплатно';
    $('#co-assembly-sum').textContent = asm.checked ? money(asmSum) : 'не нужна';
    $('#co-total').textContent = money(t.sum + shipSum + asmSum);
  }

  function validate(input, ok) {
    var field = input.closest('.field');
    var err = field ? $('.form__err', field) : null;
    input.classList.toggle('input--error', !ok);
    if (err) err.classList.toggle('is-on', !ok);
    return ok;
  }

  function submitOrder() {
    var t = cartTotals();
    var name = $('#co-name'), phone = $('#co-phone');
    var okName = validate(name, name.value.trim().length > 1);
    var okPhone = validate(phone, phone.value.replace(/\D/g, '').length >= 10);
    if (!okName || !okPhone) return;

    var ship = $('#co-ship');
    var asm = $('#co-assembly');
    var shipLabel = ship.options[ship.selectedIndex].textContent.split(' — ')[0];
    var withAsm = asm.checked;
    var shipSum = SHIPPING[ship.value] || 0;
    var asmSum = withAsm ? asmCost(t.sum) : 0;
    var id = 'МР-' + String(Date.now()).slice(-6);
    var lines = t.cart.map(function (l) {
      var p = PR[l.id];
      var unit = l.price || p.price;
      var fin = l.finish || p.color;
      return '• ' + p.title + ' (арт. ' + p.art + ', ' + fin + ') × ' + l.qty + ' = ' + money(unit * l.qty);
    }).join('\n');

    var summary = 'Заказ ' + id + '\n' + lines + '\n\nМебель: ' + money(t.sum) +
      '\nДоставка: ' + shipLabel + ' — ' + (shipSum ? money(shipSum) : 'бесплатно') +
      '\nСборка: ' + (withAsm ? money(asmSum) : 'не нужна') +
      '\nИтого: ' + money(t.sum + shipSum + asmSum) +
      '\n\nПокупатель: ' + name.value.trim() + ', тел. ' + phone.value.trim() +
      ($('#co-email').value.trim() ? ', ' + $('#co-email').value.trim() : '') +
      ($('#co-comment').value.trim() ? '\nКомментарий: ' + $('#co-comment').value.trim() : '');

    cartBody.innerHTML = '<div class="cart__empty" style="text-align:left;padding:22px 0">' +
      '<svg class="ic" aria-hidden="true" style="color:#B0793A;width:42px;height:42px;margin-bottom:14px"><use href="#i-check"/></svg>' +
      '<h3 style="font-family:var(--serif);font-size:23px;margin-bottom:10px">Заказ ' + id + ' принят</h3>' +
      '<p>Спасибо, ' + name.value.trim() + '! Менеджер салона позвонит на ' + phone.value.trim() +
      ' в течение 15 минут в рабочие часы, подтвердит комплектацию, срок и способ оплаты.</p>' +
      '<pre style="white-space:pre-wrap;font-family:var(--sans);font-size:13.5px;line-height:1.55;background:#fff;border:1px solid var(--line);border-radius:12px;padding:16px;margin:16px 0">' +
      summary.replace(/</g, '&lt;') + '</pre>' +
      '<button class="btn btn--ghost btn--wide" type="button" id="copyOrder">Скопировать заказ</button>' +
      '<a class="btn btn--brass btn--wide" style="margin-top:10px" href="index.html" id="afterOrder">Вернуться на главную</a>' +
      '</div>';

    cartFoot.hidden = true;
    cartFoot.innerHTML = '';
    checkoutMode = false;
    /* корзину очищаем «тихо»: иначе перерисовка затрёт экран подтверждения */
    store(CART_KEY, '[]');
    var countEl = $('#cartCount');
    if (countEl) countEl.textContent = '0';
    var copyBtn = $('#copyOrder');
    if (copyBtn) copyBtn.addEventListener('click', function () {
      var done = function () { toast('Заказ скопирован — можно отправить нам в мессенджер'); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(summary).then(done, done);
      } else {
        var ta = document.createElement('textarea');
        ta.value = summary;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); } catch (e) {}
        document.body.removeChild(ta);
        done();
      }
    });
  }

  function openCart() {
    if (!cartEl) return;
    cartEl.classList.add('is-on');
    cartEl.setAttribute('aria-hidden', 'false');
    $('#cartOverlay').classList.add('is-on');
    document.body.classList.add('cart-open');
    document.body.style.overflow = 'hidden';
  }
  function closeCart() {
    if (!cartEl) return;
    cartEl.classList.remove('is-on');
    cartEl.setAttribute('aria-hidden', 'true');
    $('#cartOverlay').classList.remove('is-on');
    document.body.classList.remove('cart-open');
    document.body.style.overflow = '';
    if (checkoutMode) { checkoutMode = false; renderCart(); }
  }

  /* ----------------------------------------------------------------- уведомление */
  var toastTimer;
  function toast(text) {
    var el = $('#toast');
    if (!el) return;
    $('#toastText').textContent = text;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-on'); }, 3200);
  }

  /* -------------------------------------------------------------- обработчики */
  document.addEventListener('click', function (e) {
    var add = e.target.closest('.add-to-cart');
    if (add) {
      addToCart(add.getAttribute('data-id'), 1, {
        price: Number(add.getAttribute('data-price')) || null,
        finish: add.getAttribute('data-finish') || null,
        finishKey: add.getAttribute('data-finish-key') || ''
      });
      openCart();
      return;
    }
    var qty = e.target.closest('[data-qty]');
    if (qty) {
      var id = qty.getAttribute('data-id');
      var fk = qty.getAttribute('data-fk') || '';
      var cur = readCart().filter(function (l) { return l.id === id && (l.finishKey || '') === fk; })[0];
      if (cur) setQty(id, fk, cur.qty + Number(qty.getAttribute('data-qty')));
      return;
    }
    var del = e.target.closest('[data-del]');
    if (del) { removeLine(del.getAttribute('data-del'), del.getAttribute('data-fk') || ''); toast('Товар убран из корзины'); return; }

    if (e.target.closest('#cartBtn')) { renderCart(); openCart(); return; }
    if (e.target.closest('#cartClose') || e.target.closest('#cartOverlay')) { closeCart(); return; }
    if (e.target.closest('#toCheckout')) { checkoutMode = true; renderCart(); recalcCheckout(); return; }
    if (e.target.closest('#coBack')) { checkoutMode = false; renderCart(); return; }
    if (e.target.closest('#coSubmit')) { submitOrder(); return; }

    /* аккордеон */
    var accBtn = e.target.closest('.acc__btn');
    if (accBtn) {
      var item = accBtn.closest('.acc__item');
      item.classList.toggle('is-open');
      return;
    }

    /* выбор отделки на странице товара */
    var fin = e.target.closest('.finish');
    if (fin) {
      var box = fin.closest('.finishes');
      $$('.finish', box).forEach(function (b) { b.classList.toggle('is-active', b === fin); });
      var label = fin.getAttribute('data-finish') || '';
      var wood = fin.getAttribute('data-wood') || '';
      var price = Number(fin.getAttribute('data-price')) || 0;
      var img = fin.getAttribute('data-img');
      var main = $('#galMain');
      if (main && img) { main.src = img; main.classList.remove('is-zoom'); }
      $$('.thumb').forEach(function (t) { t.classList.remove('is-active'); });
      var val = $('#prVal');
      if (val && price) val.textContent = money(price);
      var oldVal = Number(fin.getAttribute('data-old')) || 0;
      var oldEl = $('#prOld');
      if (oldEl) {
        if (oldVal) { oldEl.textContent = money(oldVal); oldEl.hidden = false; }
        else { oldEl.hidden = true; }
      }
      ['#finLabel', '#finLabel2', '#pdpWood'].forEach(function (sel) {
        var el = $(sel);
        if (el && (label || wood)) el.textContent = sel === '#pdpWood' ? (wood || label) : label;
      });
      var wd = $('#finWood');
      if (wd && wood) wd.textContent = wood;
      var pricebox = fin.closest('.pricebox');
      var btn = pricebox ? $('.add-to-cart', pricebox) : null;
      if (btn) {
        if (price) btn.setAttribute('data-price', String(price));
        btn.setAttribute('data-finish', label);
        btn.setAttribute('data-finish-key', fin.getAttribute('data-finish-key') || '');
      }
      return;
    }

    /* галерея */
    var thumb = e.target.closest('.thumb');
    if (thumb) {
      var main = $('#galMain');
      main.src = thumb.getAttribute('data-src');
      main.classList.remove('is-zoom');
      $$('.thumb').forEach(function (t) { t.classList.toggle('is-active', t === thumb); });
      return;
    }
    var zoom = e.target.closest('#galMain');
    if (zoom) { zoom.classList.toggle('is-zoom'); return; }

    /* мобильное меню */
    if (e.target.closest('#burger')) {
      var nav = $('#nav');
      var on = nav.classList.toggle('is-on');
      $('#burger').setAttribute('aria-expanded', on ? 'true' : 'false');
      return;
    }
    if (e.target.closest('.nav a') && $('#nav').classList.contains('is-on')) {
      $('#nav').classList.remove('is-on');
      $('#burger').setAttribute('aria-expanded', 'false');
    }
  });

  document.addEventListener('change', function (e) {
    if (e.target.id === 'co-ship' || e.target.id === 'co-assembly') recalcCheckout();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeCart();
  });

  /* ------------------------------------------------------------------- фильтры */
  function initCatalog() {
    var grid = $('#catalogGrid');
    if (!grid) return;
    var cards = $$('.p-card', grid);
    var state = { collection: 'all', category: 'all', sort: 'default' };
    var params = new URLSearchParams(location.search);
    if (params.get('cat')) state.category = params.get('cat');
    if (params.get('coll')) state.collection = params.get('coll');

    function syncChips() {
      $$('[data-collection]').forEach(function (c) {
        c.classList.toggle('is-active', c.getAttribute('data-collection') === state.collection);
      });
      $$('[data-category]').forEach(function (c) {
        c.classList.toggle('is-active', c.getAttribute('data-category') === state.category);
      });
    }

    function apply() {
      var shown = 0;
      cards.forEach(function (card) {
        var okColl = state.collection === 'all' || card.getAttribute('data-collection') === state.collection;
        var okCat = state.category === 'all' || card.getAttribute('data-category') === state.category;
        var show = okColl && okCat;
        card.style.display = show ? '' : 'none';
        if (show) shown++;
      });
      var sorted = cards.slice().sort(function (a, b) {
        if (state.sort === 'asc') return Number(a.getAttribute('data-price')) - Number(b.getAttribute('data-price'));
        if (state.sort === 'desc') return Number(b.getAttribute('data-price')) - Number(a.getAttribute('data-price'));
        return 0;
      });
      sorted.forEach(function (c) { grid.appendChild(c); });

      var note = $('#countNote');
      if (note) note.textContent = 'Показано ' + shown + ' из ' + cards.length;
      var empty = $('#empty');
      if (empty) empty.classList.toggle('is-on', shown === 0);
    }

    syncChips();
    apply();

    document.addEventListener('click', function (e) {
      var fc = e.target.closest('[data-collection]');
      if (fc && fc.classList.contains('chip')) { state.collection = fc.getAttribute('data-collection'); syncChips(); apply(); return; }
      var fk = e.target.closest('[data-category]');
      if (fk && fk.classList.contains('chip')) { state.category = fk.getAttribute('data-category'); syncChips(); apply(); }
    });
    var sort = $('#sort');
    if (sort) sort.addEventListener('change', function () { state.sort = sort.value; apply(); });
  }

  /* --------------------------------------------------------------------- формы */
  function initForms() {
    $$('.js-form').forEach(function (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var name = $('input[name="name"]', form);
        var phone = $('input[name="phone"]', form);
        var okName = validate(name, name.value.trim().length > 1);
        var okPhone = validate(phone, phone.value.replace(/\D/g, '').length >= 10);
        if (!okName || !okPhone) return;
        $('.form__ok', form).classList.add('is-on');
        form.reset();
        toast('Заявка отправлена — перезвоним в течение дня');
      });
    });
  }

  /* ------------------------------------------- смена фото героя по коллекциям */
  function initHero() {
    var hero = $('[data-hero]');
    if (!hero) return;
    var slides = $$('.hero__slide', hero);
    if (slides.length < 2) return;
    var i = 0;
    for (var k = 0; k < slides.length; k++) {
      if (slides[k].classList.contains('is-on')) { i = k; break; }
    }
    var period = parseFloat(hero.getAttribute('data-hero-interval')) || 60000;
    var timer = null;
    var next = function () {
      slides[i].classList.remove('is-on');
      i = (i + 1) % slides.length;
      slides[i].classList.add('is-on');
    };
    var start = function () { if (!timer) timer = setInterval(next, period); };
    var stop = function () { if (timer) { clearInterval(timer); timer = null; } };
    /* не крутим в фоне: экономит батарею и трафик */
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop(); else start();
    });
    start();
  }

  /* ------------------------------------------------- бегущая витрина */
  function initMarquee() {
    $$('[data-marquee]').forEach(function (m) {
      var track = $('[data-marquee-track]', m);
      if (!track) return;
      var groups = $$('.marquee__group', track);
      if (!groups.length) return;
      var first = groups[0];
      var cards = Array.prototype.slice.call(first.children);
      if (cards.length < 2) return;
      /* перемешиваем — при каждом заходе порядок свой */
      for (var i = cards.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var t = cards[i]; cards[i] = cards[j]; cards[j] = t;
      }
      cards.forEach(function (c) { first.appendChild(c); });
      /* вторая копия — зеркало первой, чтобы петля была бесшовной */
      if (groups[1]) groups[1].innerHTML = first.innerHTML;
      /* постоянная скорость: время круга считаем от длины ленты,
         чтобы после добавления коллекций строка не «разгонялась» */
      var speed = parseFloat(m.getAttribute('data-marquee-speed')) || 55;
      var fit = function () {
        var w = first.offsetWidth;
        if (!w) return;
        track.style.animationDuration = Math.round(w / speed) + 's';
      };
      fit();
      var refit;
      window.addEventListener('resize', function () {
        clearTimeout(refit);
        refit = setTimeout(fit, 150);
      });
      /* на тач-устройствах останавливаем строку, пока палец на экране */
      var hold = function () { m.classList.add('is-paused'); };
      var release = function () { m.classList.remove('is-paused'); };
      m.addEventListener('touchstart', hold, { passive: true });
      m.addEventListener('touchend', release, { passive: true });
      m.addEventListener('touchcancel', release, { passive: true });
    });
  }

  /* ---------------------------------------------------------------- появление */
  function initReveal() {
    var items = $$('.reveal');
    if (!items.length) return;
    if (!('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    items.forEach(function (el, i) {
      el.style.transitionDelay = (i % 4) * 70 + 'ms';
      io.observe(el);
    });
  }

  /* ------------------------------------------------- заглушка для фото без файла */
  function initImageFallback() {
    function fix(img) {
      if (img.dataset.phDone) return;
      img.dataset.phDone = '1';
      var alt = img.getAttribute('alt') || 'Фото скоро появится';
      var ph = document.createElement('div');
      ph.className = 'ph';
      ph.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-image"/></svg><span>' + alt + '</span>';
      img.replaceWith(ph);
    }
    $$('img').forEach(function (img) {
      img.addEventListener('error', function () { fix(img); });
      if (img.complete && img.naturalWidth === 0) fix(img);
    });
    /* фото, добавленные позже (корзина) */
    new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        $$('img', m.target).forEach(function (img) {
          if (img.complete && img.naturalWidth === 0) fix(img);
        });
      });
    }).observe(document.body || document.documentElement, { childList: true, subtree: true });
  }

  /* --------------------------------------------------------- падающий снег */
  function initSnow() {
    var cv = document.getElementById('snow');
    if (!cv || !cv.getContext) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var ctx = cv.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = 0, H = 0, flakes = [], raf = null;
    function makeFlake(anywhere) {
      return {
        x: Math.random() * W,
        y: anywhere ? Math.random() * H : -6,
        r: (Math.random() * 2.1 + 0.8) * dpr,
        s: (Math.random() * 0.5 + 0.35) * dpr,
        d: Math.random() * Math.PI * 2,
        o: Math.random() * 0.5 + 0.4
      };
    }
    function resize() {
      W = cv.width = Math.floor(window.innerWidth * dpr);
      H = cv.height = Math.floor(window.innerHeight * dpr);
      cv.style.width = window.innerWidth + 'px';
      cv.style.height = window.innerHeight + 'px';
      var n = Math.round((window.innerWidth * window.innerHeight) / 24000);
      n = Math.max(22, Math.min(120, n));
      flakes = [];
      for (var i = 0; i < n; i++) flakes.push(makeFlake(true));
    }
    function tick() {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(255,255,255,.9)';
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.d += 0.01;
        f.x += Math.cos(f.d) * 0.5 * dpr;
        f.y += f.s;
        if (f.y > H + 6) { f.y = -6; f.x = Math.random() * W; }
        if (f.x > W + 6) f.x = -6; else if (f.x < -6) f.x = W + 6;
        ctx.globalAlpha = f.o;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, 6.2832);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(tick);
    }
    function start() { if (!raf) raf = requestAnimationFrame(tick); }
    function stop() { if (raf) { cancelAnimationFrame(raf); raf = null; } }
    resize();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop(); else start();
    });
    start();
  }

  /* ------------------------------------------------ снеговик машет рукой */
  var SNOWMAN_SVG =
    '<svg class="snowman__art" viewBox="0 0 200 270" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<defs>' +
    '<radialGradient id="smBody" cx="42%" cy="30%" r="78%"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cfe2f1"/></radialGradient>' +
    '<linearGradient id="smHat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0564d"/><stop offset="1" stop-color="#bc2019"/></linearGradient>' +
    '<linearGradient id="smNose" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f9b23c"/><stop offset="1" stop-color="#df7a14"/></linearGradient>' +
    '<linearGradient id="smScarf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e5483f"/><stop offset="1" stop-color="#bf211a"/></linearGradient>' +
    '</defs>' +
    '<ellipse cx="100" cy="258" rx="64" ry="9" fill="#0b0a09" opacity=".16"/>' +
    '<circle cx="100" cy="196" r="60" fill="url(#smBody)" stroke="#a9c6dc" stroke-width="3"/>' +
    '<g><path d="M58 152 L26 180" stroke="#7a4a24" stroke-width="7" stroke-linecap="round"/><circle cx="22" cy="184" r="13" fill="#bf211a"/></g>' +
    '<circle cx="100" cy="100" r="49" fill="url(#smBody)" stroke="#a9c6dc" stroke-width="3"/>' +
    '<circle cx="100" cy="176" r="5.5" fill="#bf211a"/><circle cx="100" cy="198" r="5.5" fill="#bf211a"/><circle cx="100" cy="220" r="5.5" fill="#bf211a"/>' +
    '<ellipse cx="83" cy="99" rx="5.6" ry="7" fill="#2b2b34"/><ellipse cx="117" cy="99" rx="5.6" ry="7" fill="#2b2b34"/>' +
    '<circle cx="84.6" cy="96" r="2" fill="#fff"/><circle cx="118.6" cy="96" r="2" fill="#fff"/>' +
    '<path d="M100 107 L100 121 L135 113 Z" fill="url(#smNose)" stroke="#c96a12" stroke-width="2" stroke-linejoin="round"/>' +
    '<path d="M79 127 Q100 145 121 127" stroke="#3a3a44" stroke-width="3.4" fill="none" stroke-linecap="round"/>' +
    '<ellipse cx="68" cy="115" rx="8.5" ry="6" fill="#f4a6a0" opacity=".5"/><ellipse cx="132" cy="115" rx="8.5" ry="6" fill="#f4a6a0" opacity=".5"/>' +
    '<g>' +
    '<path d="M53 138 Q100 164 147 138 Q150 150 145 160 Q100 186 55 160 Q50 150 53 138 Z" fill="url(#smScarf)"/>' +
    '<path d="M66 145 Q100 164 134 145" stroke="#fff" stroke-width="5" fill="none" opacity=".85"/>' +
    '<path d="M59 153 Q100 174 141 153" stroke="#fff" stroke-width="5" fill="none" opacity=".6"/>' +
    '<path d="M138 156 Q160 178 154 204 L134 197 Q140 176 130 162 Z" fill="url(#smScarf)"/>' +
    '<path d="M143 166 L146 198" stroke="#fff" stroke-width="4" opacity=".85"/><path d="M150 170 L152 200" stroke="#fff" stroke-width="4" opacity=".6"/>' +
    '</g>' +
    '<path d="M56 70 Q90 20 124 16 Q150 36 150 64 Z" fill="url(#smHat)"/>' +
    '<path d="M50 64 Q100 78 150 64 Q152 76 150 82 Q100 96 50 82 Q48 76 50 64 Z" fill="#f4f6f8"/>' +
    '<circle cx="124" cy="16" r="14" fill="#f4f6f8"/>' +
    '<g class="snowman__arm"><path d="M142 150 L176 104" stroke="#7a4a24" stroke-width="7" stroke-linecap="round"/><circle cx="180" cy="98" r="13.5" fill="#bf211a"/><ellipse cx="176" cy="93" rx="5" ry="4" fill="#e0655c" opacity=".85"/></g>' +
    '</svg>';

  function initSnowman() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var el = document.createElement('div');
    el.className = 'snowman';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = SNOWMAN_SVG;
    document.body.appendChild(el);
    var hideTimer = null;
    function pop() {
      if (document.hidden) return;
      el.classList.add('is-on');
      clearTimeout(hideTimer);
      hideTimer = setTimeout(function () { el.classList.remove('is-on'); }, 5600);
    }
    setTimeout(pop, 8000);
    setInterval(function () { if (Math.random() < 0.85) pop(); }, 32000);
  }

  /* -------------------------------------------------------------------- старт */
  function init() {
    renderCart();
    initCatalog();
    initForms();
    initHero();
    initMarquee();
    initReveal();
    initImageFallback();
    initSnow();
    initSnowman();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
