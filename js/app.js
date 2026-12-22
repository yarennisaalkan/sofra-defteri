/* ==========================================================================
   Sofra Defteri — tüm sayfalarda ortak kullanılan kod
   Sayfa betikleri (home.js, recipes.js ...) bu dosyadaki yardımcıları
   window.SD nesnesi üzerinden kullanır.

   Güvenlik notu: Sayfaya yazılan hiçbir metin innerHTML ile eklenmez;
   tüm metinler textContent ile, öğeler createElement ile oluşturulur.
   ========================================================================== */
(function () {
  'use strict';

  const DATA_URL = 'data.json';
  const STORAGE_KEYS = {
    favorites: 'sd-favorites',
    recent: 'sd-recent',
    theme: 'sd-theme'
  };
  const LIVE_SITE_URL = 'https://yarennisaalkan.github.io/sofra-defteri/';
  const RECENT_LIMIT = 4;
  // "Hareketi azalt" ayarı açıksa sayfa kaydırmaları animasyonsuz yapılır
  const scrollBehavior = () => (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
  const SVG_NS = 'http://www.w3.org/2000/svg';

  /* ---------------------------------------------------------------------
     1. DOM yardımcıları
     --------------------------------------------------------------------- */

  // Yeni bir HTML öğesi oluşturur. Metin her zaman textContent ile yazılır.
  function createElement(tagName, options = {}, children = []) {
    const element = document.createElement(tagName);
    if (options.className) element.className = options.className;
    if (options.text !== undefined) element.textContent = options.text;
    if (options.attributes) {
      Object.entries(options.attributes).forEach(([name, value]) => element.setAttribute(name, value));
    }
    children.forEach((child) => { if (child) element.append(child); });
    return element;
  }

  // Sayfaya gömülü ikon sembollerinden (<symbol id="...">) birini kullanan SVG ikon oluşturur.
  function createIcon(name, extraClass = '') {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', ('icon ' + extraClass).trim());
    svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS(SVG_NS, 'use');
    use.setAttribute('href', '#' + name);
    svg.append(use);
    return svg;
  }

  // Yalnızca güvenli bağlantılara izin verir (https:// ile başlayanlar).
  function isSafeUrl(url) {
    return typeof url === 'string' && url.startsWith('https://');
  }

  /* ---------------------------------------------------------------------
     2. Veri: data.json (fetch + async/await)
     --------------------------------------------------------------------- */

  let dataPromise = null;

  async function fetchData() {
    const response = await fetch(DATA_URL);
    if (!response.ok) {
      throw new Error('data.json okunamadı (HTTP ' + response.status + ')');
    }
    return response.json();
  }

  // Veriyi bir kez indirir, sonraki çağrılarda aynı sonucu döndürür.
  function loadData() {
    if (!dataPromise) {
      dataPromise = fetchData().then((data) => {
        removeUnknownIds(data);
        return data;
      }).catch((error) => {
        dataPromise = null; // "Tekrar dene" düğmesi yeniden indirebilsin
        throw error;
      });
    }
    return dataPromise;
  }

  function findRecipe(data, id) {
    return data.recipes.find((recipe) => recipe.id === id) || null;
  }

  function findCategoryByName(data, name) {
    return data.categories.find((category) => category.name === name) || null;
  }

  function findCategoryBySlug(data, slug) {
    return data.categories.find((category) => category.slug === slug) || null;
  }

  // Aramada "kunefe" yazan da "Künefe"yi bulsun diye Türkçe karakterleri sadeleştirir.
  function normalizeText(text) {
    const map = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };
    return String(text)
      .toLocaleLowerCase('tr')
      .replace(/[çğıöşüâîû]/g, (letter) => map[letter] || letter)
      .trim();
  }

  /* ---------------------------------------------------------------------
     3. Biçimlendirme
     --------------------------------------------------------------------- */

  function formatTime(minutes) {
    if (minutes < 60) return minutes + ' dk';
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return rest ? hours + ' saat ' + rest + ' dk' : hours + ' saat';
  }

  // 0.5 → "½", 1.25 → "1 ¼", 250 → "250" gibi okunaklı miktar yazar.
  function formatAmount(value) {
    if (value === null || value === undefined) return '';
    if (value >= 20) return String(Math.round(value / 5) * 5);
    if (value >= 10) return String(Math.round(value));

    const fractions = [
      [0, ''], [0.25, '¼'], [0.33, '⅓'], [0.5, '½'], [0.67, '⅔'], [0.75, '¾'], [1, '']
    ];
    let whole = Math.floor(value);
    const rest = value - whole;
    let closest = fractions[0];
    fractions.forEach((fraction) => {
      if (Math.abs(fraction[0] - rest) < Math.abs(closest[0] - rest)) closest = fraction;
    });
    if (closest[0] === 1) whole += 1;
    if (whole === 0 && closest[1] === '') return '¼'; // çok küçük miktarlar
    if (whole === 0) return closest[1];
    return closest[1] ? whole + ' ' + closest[1] : String(whole);
  }

  /* ---------------------------------------------------------------------
     4. localStorage: favoriler ve son bakılanlar
     --------------------------------------------------------------------- */

  function readList(key) {
    try {
      const value = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(value) ? value : [];
    } catch (error) {
      return [];
    }
  }

  function writeList(key, list) {
    try {
      localStorage.setItem(key, JSON.stringify(list));
    } catch (error) {
      // Gizli sekme veya dolu depolama: sessizce devam et
    }
  }

  function getFavoriteIds() {
    return readList(STORAGE_KEYS.favorites);
  }

  function isFavorite(id) {
    return getFavoriteIds().includes(id);
  }

  // Favoriye ekler ya da çıkarır; yeni durumu döndürür (true = favoride).
  function toggleFavorite(id) {
    const favorites = getFavoriteIds();
    const index = favorites.indexOf(id);
    if (index === -1) favorites.unshift(id);
    else favorites.splice(index, 1);
    writeList(STORAGE_KEYS.favorites, favorites);
    document.dispatchEvent(new CustomEvent('favorites:change'));
    return index === -1;
  }

  function clearFavorites() {
    writeList(STORAGE_KEYS.favorites, []);
    document.dispatchEvent(new CustomEvent('favorites:change'));
  }

  function getRecentIds() {
    return readList(STORAGE_KEYS.recent);
  }

  function addRecent(id) {
    const recent = getRecentIds().filter((recentId) => recentId !== id);
    recent.unshift(id);
    writeList(STORAGE_KEYS.recent, recent.slice(0, RECENT_LIMIT));
  }

  // Veride artık bulunmayan ya da tekrar eden tarifleri favorilerden ve son bakılanlardan temizler
  // (yoksa menüdeki sayı, sayfada görünen tarif sayısından fazla olurdu).
  function removeUnknownIds(data) {
    const known = (id) => data.recipes.some((recipe) => recipe.id === id);
    [STORAGE_KEYS.favorites, STORAGE_KEYS.recent].forEach((key) => {
      const list = readList(key);
      const cleaned = [...new Set(list)].filter(known); // Set: aynı tarif iki kez kayıtlıysa bir kez kalır
      if (cleaned.length !== list.length) writeList(key, cleaned);
    });
    updateFavoriteBadges();
  }

  // Menüdeki "Favorilerim" yanındaki sayıyı günceller.
  function updateFavoriteBadges() {
    const count = getFavoriteIds().length;
    document.querySelectorAll('[data-fav-count]').forEach((badge) => {
      badge.textContent = count;
      badge.hidden = count === 0;
    });
  }

  /* ---------------------------------------------------------------------
     5. Tarif kartı
     --------------------------------------------------------------------- */

  function createFavoriteButton(recipe) {
    const button = createElement('button', {
      className: 'fav-button',
      attributes: { type: 'button' }
    }, [createIcon('heart')]);

    function refresh() {
      const active = isFavorite(recipe.id);
      // Durum etiketten anlaşılır ("... favorilerden çıkar"), bu yüzden aria-pressed kullanılmaz
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-label', active
        ? recipe.name + ' favorilerden çıkar'
        : recipe.name + ' favorilere ekle');
    }

    button.addEventListener('click', () => {
      const added = toggleFavorite(recipe.id);
      refresh();
      button.classList.remove('is-popping');
      void button.offsetWidth; // animasyonu yeniden başlatmak için
      button.classList.add('is-popping');
      showToast(added ? 'Favorilere eklendi' : 'Favorilerden çıkarıldı');
    });
    // Filtre değişip kart ekrandan kalkınca dinleyici de kaldırılır
    function onFavoritesChange() {
      if (button.isConnected) refresh();
      else document.removeEventListener('favorites:change', onFavoritesChange);
    }
    document.addEventListener('favorites:change', onFavoritesChange);
    refresh();
    return button;
  }

  function createMetaList(recipe) {
    const items = [
      ['clock', formatTime(recipe.time)],
      ['users', recipe.servings + ' kişilik'],
      ['gauge', recipe.difficulty]
    ];
    return createElement('ul', { className: 'meta-list' }, items.map(([icon, text]) =>
      createElement('li', {}, [createIcon(icon), document.createTextNode(text)])
    ));
  }

  function createRecipeCard(recipe, data, index = 0) {
    const category = findCategoryByName(data, recipe.category);
    const link = createElement('a', {
      text: recipe.name,
      attributes: { href: 'tarif.html?id=' + encodeURIComponent(recipe.id) }
    });

    const card = createElement('article', { className: 'recipe-card' }, [
      createElement('div', { className: 'recipe-card-media' }, [
        createElement('img', {
          attributes: {
            src: recipe.image,
            alt: recipe.imageAlt,
            loading: 'lazy',
            width: '600',
            height: '450'
          }
        }),
        createFavoriteButton(recipe)
      ]),
      createElement('div', { className: 'recipe-card-body' }, [
        createElement('span', { className: 'category-label', text: recipe.category }),
        createElement('h3', { className: 'recipe-card-title' }, [link]),
        createElement('p', { className: 'recipe-card-summary', text: recipe.summary }),
        createMetaList(recipe)
      ])
    ]);

    if (category) card.style.setProperty('--cat-color', 'var(--cat-' + category.slug + ')');
    card.style.animationDelay = Math.min(index, 8) * 50 + 'ms';
    return card;
  }

  function renderCards(container, recipes, data) {
    const cards = recipes.map((recipe, index) => createRecipeCard(recipe, data, index));
    container.replaceChildren(...cards);
  }

  /* ---------------------------------------------------------------------
     6. Yükleniyor / hata / boş durumları
     --------------------------------------------------------------------- */

  function renderSkeletons(container, count) {
    const items = [];
    for (let i = 0; i < count; i++) {
      items.push(createElement('div', { className: 'skeleton', attributes: { 'aria-hidden': 'true' } }));
    }
    container.replaceChildren(...items);
    container.setAttribute('aria-busy', 'true');
  }

  function renderLoading(container, message) {
    container.replaceChildren(createElement('div', { className: 'status', attributes: { role: 'status' } }, [
      createElement('div', { className: 'spinner', attributes: { 'aria-hidden': 'true' } }),
      createElement('p', { text: message || 'Yükleniyor…' })
    ]));
  }

  // type: "error" veya "empty". action: { text, handler } ya da { text, href }
  // headingTag: başlığın etiketi; sayfanın tek başlığıysa "h1" verilir
  function renderStatus(container, { type = 'empty', title, message, action, headingTag = 'p' }) {
    const box = createElement('div', {
      className: 'status' + (type === 'error' ? ' status--error' : ''),
      attributes: { role: type === 'error' ? 'alert' : 'status' }
    });
    if (title) box.append(createElement(headingTag, { className: 'status-title', text: title }));
    if (message) box.append(createElement('p', { text: message }));
    if (action) {
      let control;
      if (action.href) {
        control = createElement('a', { className: 'btn', text: action.text, attributes: { href: action.href } });
      } else {
        control = createElement('button', { className: 'btn', text: action.text, attributes: { type: 'button' } });
        control.addEventListener('click', action.handler);
      }
      box.append(createElement('p', {}, [control]));
    }
    container.removeAttribute('aria-busy');
    container.replaceChildren(box);
  }

  function renderDataError(container, retry, headingTag) {
    // Dosyaya çift tıklanarak açıldıysa (file://) tarayıcı data.json'u okutmaz; tekrar denemek işe yaramaz
    if (location.protocol === 'file:') {
      const pageName = location.pathname.split('/').pop() || 'index.html';
      renderStatus(container, {
        type: 'error',
        headingTag,
        title: 'Site dosyadan açıldı',
        message: 'Tarayıcılar, bilgisayardan açılan sayfalarda data.json dosyasının fetch ile okunmasına güvenlik nedeniyle izin vermez. Sitenin yayındaki adresini açın ya da proje klasörünü bir yerel sunucuyla (ör. VS Code Live Server) çalıştırın.',
        action: { text: 'Bu sayfayı yayındaki sitede aç', href: LIVE_SITE_URL + pageName + location.search }
      });
      return;
    }
    renderStatus(container, {
      type: 'error',
      headingTag,
      title: 'Tarifler yüklenemedi',
      message: 'Tarif verisi (data.json) yüklenemedi. İnternet bağlantınızı kontrol edip tekrar deneyin; siteyi bilgisayarınızda açıyorsanız bir yerel sunucu (ör. Live Server) kullanın.',
      action: { text: 'Tekrar dene', handler: retry }
    });
  }

  /* ---------------------------------------------------------------------
     7. Bildirim (toast)
     --------------------------------------------------------------------- */

  let toastTimer = null;
  // Ekran okuyucuların ilk bildirimi de okuması için kutu sayfa açılırken (boş olarak) eklenir
  function createToast() {
    if (document.getElementById('toast')) return;
    document.body.append(createElement('div', { className: 'toast', attributes: { id: 'toast', role: 'status', 'aria-live': 'polite' } }));
  }

  function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2200);
  }

  /* ---------------------------------------------------------------------
     8. Ortak arayüz: mobil menü, tema, yukarı çık düğmesi
     --------------------------------------------------------------------- */

  function initMobileMenu() {
    const toggle = document.getElementById('menu-toggle');
    const nav = document.getElementById('main-nav');
    if (!toggle || !nav) return;

    function setMenuOpen(open) {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Menüyü kapat' : 'Menüyü aç');
    }

    toggle.addEventListener('click', () => setMenuOpen(!nav.classList.contains('is-open')));

    // Menü dışına tıklanınca veya Esc'ye basılınca kapat
    document.addEventListener('click', (event) => {
      if (!nav.contains(event.target) && !toggle.contains(event.target)) setMenuOpen(false);
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && nav.classList.contains('is-open')) {
        setMenuOpen(false);
        toggle.focus();
      }
    });
  }

  function initThemeToggle() {
    const button = document.getElementById('theme-toggle');
    if (!button) return;
    const root = document.documentElement;

    function refresh() {
      const dark = root.classList.contains('dark');
      button.setAttribute('aria-label', dark ? 'Açık temaya geç' : 'Koyu temaya geç');
    }

    button.addEventListener('click', () => {
      const dark = root.classList.toggle('dark');
      try { localStorage.setItem(STORAGE_KEYS.theme, dark ? 'dark' : 'light'); } catch (error) { /* yoksay */ }
      refresh();
    });
    // Geri tuşuyla önbellekten dönülen sayfada başka sayfada seçilen temayı uygula
    window.addEventListener('pageshow', (event) => {
      if (!event.persisted) return;
      let saved = null;
      try { saved = localStorage.getItem(STORAGE_KEYS.theme); } catch (error) { /* yoksay */ }
      if (saved) root.classList.toggle('dark', saved === 'dark');
      refresh();
    });
    refresh();
  }

  function initBackToTop() {
    const button = document.getElementById('back-to-top');
    if (!button) return;
    window.addEventListener('scroll', () => {
      button.classList.toggle('is-visible', window.scrollY > 600);
    }, { passive: true });
    button.addEventListener('click', () => window.scrollTo({ top: 0, behavior: scrollBehavior() }));
  }

  function initCommon() {
    initMobileMenu();
    initThemeToggle();
    initBackToTop();
    createToast();
    updateFavoriteBadges();
    document.addEventListener('favorites:change', updateFavoriteBadges);
    // Başka sekmede favori değişirse bu sekmeyi de güncelle
    window.addEventListener('storage', (event) => {
      if (event.key === STORAGE_KEYS.favorites) document.dispatchEvent(new CustomEvent('favorites:change'));
    });
    // Geri tuşuyla önbellekten (bfcache) dönülen sayfada favoriler eski kalmasın
    window.addEventListener('pageshow', (event) => {
      if (event.persisted) document.dispatchEvent(new CustomEvent('favorites:change'));
    });
    const year = document.getElementById('current-year');
    if (year) year.textContent = new Date().getFullYear();
  }

  initCommon(); // betik </body> öncesinde yüklendiği için DOM hazırdır

  window.SD = {
    createElement, createIcon, isSafeUrl,
    loadData, findRecipe, findCategoryByName, findCategoryBySlug, normalizeText,
    formatTime, formatAmount,
    getFavoriteIds, isFavorite, toggleFavorite, clearFavorites, getRecentIds, addRecent,
    createMetaList, renderCards, renderSkeletons, renderLoading, renderStatus, renderDataError,
    showToast, scrollBehavior
  };
})();
