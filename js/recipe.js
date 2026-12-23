/* Tarif detay sayfası (tarif.html?id=...):
   - data.json'dan tarifi bulur ve sayfayı doldurur
   - porsiyon değişince malzeme miktarlarını yeniden hesaplar
   - malzeme ve adımlar işaretlenebilir
   - Vikipedi REST API'sinden (anahtarsız, herkese açık) yemek hakkında bilgi çeker */
(function () {
  'use strict';
  const SD = window.SD;

  const WIKI_API = 'https://tr.wikipedia.org/api/rest_v1/page/summary/';
  const MIN_SERVINGS = 1;
  const MAX_SERVINGS = 20;
  // Bu birimlerdeki malzemeler bölünemez: "¼ diş sarımsak" yerine en az "½ diş" yazılır
  const COUNTABLE_UNITS = ['adet', 'diş', 'dal', 'dilim', 'paket', 'demet'];

  const statusBox = document.getElementById('recipe-status');
  const article = document.getElementById('recipe');
  const ingredientList = document.getElementById('ingredient-list');
  const stepList = document.getElementById('step-list');
  const servingsOutput = document.getElementById('servings-value');
  const minusButton = document.getElementById('servings-minus');
  const plusButton = document.getElementById('servings-plus');
  const favButton = document.getElementById('fav-toggle');
  const wikiContent = document.getElementById('wiki-content');

  let recipe = null;
  let servings = 4;
  const checkedIngredients = new Set(); // porsiyon değişince işaretler kaybolmasın

  function setText(id, text) {
    document.getElementById(id).textContent = text;
  }

  /* ----- Malzemeler ve porsiyon ----- */

  // Porsiyon değişince çok küçülen ya da büyüyen miktarı okunaklı bir ölçüye çevirir
  // (SSS'deki ölçüler: 1 su bardağı 200 ml, yemek kaşığı 15 ml, tatlı kaşığı 10 ml, çay kaşığı 5 ml)
  const SMALLER_UNIT = {
    'litre': ['su bardağı', 5],
    'kilogram': ['gram', 1000],
    'su bardağı': ['yemek kaşığı', 200 / 15],
    'yemek kaşığı': ['çay kaşığı', 3],
    'tatlı kaşığı': ['çay kaşığı', 2]
  };
  const LARGER_UNIT = { // [yeni birim, bölen, en az kaç olunca çevrilir]
    'çay kaşığı': ['yemek kaşığı', 3, 6],
    'tatlı kaşığı': ['yemek kaşığı', 1.5, 6],
    'yemek kaşığı': ['su bardağı', 200 / 15, 14],
    'gram': ['kilogram', 1000, 1000]
  };

  function toReadableUnit(amount, startUnit) {
    let value = amount;
    let unit = startUnit;
    while (value < 0.5 && SMALLER_UNIT[unit]) {
      value *= SMALLER_UNIT[unit][1];
      unit = SMALLER_UNIT[unit][0];
    }
    while (LARGER_UNIT[unit] && value >= LARGER_UNIT[unit][2]) {
      value /= LARGER_UNIT[unit][1];
      unit = LARGER_UNIT[unit][0];
    }
    if (unit === 'gram') value = Math.max(1, Math.round(value)); // "6 ¼ gram" yerine "6 gram"
    return { value, unit };
  }

  function renderIngredients() {
    const ratio = servings / recipe.servings;
    const items = recipe.ingredients.map((ingredient, index) => {
      const checkbox = SD.createElement('input', { attributes: { type: 'checkbox', id: 'ingredient-' + index } });
      checkbox.checked = checkedIngredients.has(index);
      checkbox.addEventListener('change', () => {
        if (checkbox.checked) checkedIngredients.add(index);
        else checkedIngredients.delete(index);
      });

      const text = SD.createElement('span');
      if (ingredient.amount !== null) {
        let value = ingredient.amount * ratio;
        let unit = ingredient.unit;
        if (COUNTABLE_UNITS.includes(unit)) value = Math.max(0.5, Math.round(value * 2) / 2);
        else if (ratio !== 1) ({ value, unit } = toReadableUnit(value, unit)); // tarifin kendi ölçüleri olduğu gibi kalır
        const amount = SD.formatAmount(value);
        text.append(SD.createElement('span', { className: 'amount', text: (amount + ' ' + unit).trim() }), document.createTextNode(' '));
      }
      text.append(document.createTextNode(ingredient.name));

      return SD.createElement('li', {}, [
        SD.createElement('label', { attributes: { for: 'ingredient-' + index } }, [checkbox, text])
      ]);
    });
    ingredientList.replaceChildren(...items);
    servingsOutput.textContent = servings + ' kişilik';
    const focused = document.activeElement;
    minusButton.disabled = servings <= MIN_SERVINGS;
    plusButton.disabled = servings >= MAX_SERVINGS;
    // Klavyeyle sınıra gelinince odak, devre dışı kalan düğmeyle birlikte kaybolmasın
    if (focused === minusButton && minusButton.disabled) plusButton.focus();
    if (focused === plusButton && plusButton.disabled) minusButton.focus();
  }

  function changeServings(difference) {
    servings = Math.min(MAX_SERVINGS, Math.max(MIN_SERVINGS, servings + difference));
    renderIngredients();
  }

  /* ----- Hazırlanış adımları ----- */

  function renderSteps() {
    const items = recipe.steps.map((step) => {
      // Adım metni bir düğmedir; fareyle, dokunarak ya da klavyeyle (Enter / Boşluk) işaretlenir
      const button = SD.createElement('button', {
        className: 'step-button',
        text: step,
        attributes: { type: 'button', 'aria-pressed': 'false' }
      });
      const item = SD.createElement('li', {}, [button]);
      button.addEventListener('click', () => {
        const done = item.classList.toggle('is-done');
        button.setAttribute('aria-pressed', String(done));
      });
      return item;
    });
    stepList.replaceChildren(...items);
  }

  /* ----- Favori, yazdır, paylaş ----- */

  function refreshFavoriteButton() {
    const active = SD.isFavorite(recipe.id);
    favButton.classList.toggle('is-active', active);
    favButton.classList.toggle('btn--ghost', active);
    favButton.querySelector('span').textContent = active ? 'Favorilerde' : 'Favorilere ekle';
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      SD.showToast('Tarif bağlantısı kopyalandı');
    } catch (error) {
      SD.showToast('Bağlantı kopyalanamadı; adres çubuğundan kopyalayabilirsiniz');
    }
  }

  /* ----- Vikipedi API'si ----- */

  function showNoWikiArticle() {
    wikiContent.replaceChildren(SD.createElement('p', { text: 'Vikipedi\'de bu yemek için ayrı bir madde bulunmuyor.' }));
  }

  async function loadWikipedia() {
    if (!recipe.wikiTitle) {
      showNoWikiArticle();
      return;
    }
    SD.renderLoading(wikiContent, 'Vikipedi\'den bilgi getiriliyor…');
    try {
      const response = await fetch(WIKI_API + encodeURIComponent(recipe.wikiTitle.replace(/ /g, '_')));
      if (response.status === 404) {
        showNoWikiArticle();
        return;
      }
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const summary = await response.json();
      if (summary.type === 'disambiguation' || !summary.extract) {
        showNoWikiArticle();
        return;
      }
      const pageUrl = summary.content_urls && summary.content_urls.desktop && summary.content_urls.desktop.page;
      const children = [SD.createElement('p', { text: summary.extract })];
      if (SD.isSafeUrl(pageUrl)) {
        children.push(SD.createElement('p', { className: 'source' }, [
          document.createTextNode('Kaynak: '),
          SD.createElement('a', { text: 'Vikipedi, ' + summary.title, attributes: { href: pageUrl, target: '_blank', rel: 'noopener' } }),
          document.createTextNode(' (CC BY-SA)')
        ]));
      }
      wikiContent.replaceChildren(...children);
    } catch (error) {
      SD.renderStatus(wikiContent, {
        type: 'error',
        message: 'Vikipedi bilgisine şu an ulaşılamadı. İnternet bağlantınızı kontrol edin.',
        action: { text: 'Tekrar dene', handler: loadWikipedia }
      });
    }
  }

  /* ----- Sayfayı doldurma ----- */

  function renderCredit() {
    const credit = recipe.imageCredit;
    const caption = document.getElementById('recipe-credit');
    if (!credit) return;
    const parts = [document.createTextNode('Fotoğraf: ' + credit.author + ' · ' + credit.license + ' · ')];
    if (SD.isSafeUrl(credit.source)) {
      parts.push(SD.createElement('a', { text: 'Wikimedia Commons', attributes: { href: credit.source, target: '_blank', rel: 'noopener' } }));
    } else {
      parts.push(document.createTextNode('Wikimedia Commons'));
    }
    caption.replaceChildren(...parts);
  }

  function renderRelated(data, category) {
    const related = data.recipes
      .filter((item) => item.category === recipe.category && item.id !== recipe.id)
      .slice(0, 3);
    SD.renderCards(document.getElementById('related-grid'), related, data);
    document.getElementById('related-link').setAttribute('href', 'tarifler.html?kategori=' + category.slug);
    document.getElementById('related-link').textContent = 'Tüm ' + category.name.toLocaleLowerCase('tr');
  }

  function renderRecipe(data) {
    const category = SD.findCategoryByName(data, recipe.category);
    const categoryUrl = 'tarifler.html?kategori=' + category.slug;

    document.title = recipe.name + ' tarifi | Sofra Defteri';
    setText('crumb-current', recipe.name);
    setText('crumb-category', category.name);
    document.getElementById('crumb-category').setAttribute('href', categoryUrl);

    const categoryLink = document.getElementById('recipe-category');
    categoryLink.textContent = category.name;
    categoryLink.setAttribute('href', categoryUrl);
    article.style.setProperty('--cat-color', 'var(--cat-' + category.slug + ')');

    setText('recipe-title', recipe.name);
    setText('recipe-summary', recipe.summary);
    setText('fact-time', SD.formatTime(recipe.time));
    // Islatma, bekletme gibi süreler hazırlık süresine dahil değildir; varsa ayrıca yazılır
    if (recipe.timeNote) {
      document.getElementById('fact-time').append(SD.createElement('small', { className: 'fact-note', text: ' + ' + recipe.timeNote }));
    }
    setText('fact-servings', recipe.servings + ' kişilik');
    setText('fact-difficulty', recipe.difficulty);
    setText('fact-region', recipe.region);
    setText('recipe-tip', recipe.tip);

    const image = document.getElementById('recipe-image');
    image.setAttribute('src', recipe.image);
    image.setAttribute('alt', recipe.imageAlt);
    renderCredit();

    servings = recipe.servings;
    renderIngredients();
    renderSteps();
    refreshFavoriteButton();
    renderRelated(data, category);

    statusBox.replaceChildren();
    article.hidden = false;
    SD.addRecent(recipe.id);
    loadWikipedia();
  }

  function bindEvents() {
    minusButton.addEventListener('click', () => changeServings(-1));
    plusButton.addEventListener('click', () => changeServings(1));
    favButton.addEventListener('click', () => {
      const added = SD.toggleFavorite(recipe.id);
      SD.showToast(added ? 'Favorilere eklendi' : 'Favorilerden çıkarıldı');
    });
    document.addEventListener('favorites:change', refreshFavoriteButton);
    document.getElementById('print-button').addEventListener('click', () => window.print());
    document.getElementById('share-button').addEventListener('click', copyLink);
  }

  async function init() {
    statusBox.classList.add('is-loading');
    SD.renderLoading(statusBox, 'Tarif yükleniyor…');
    let data;
    try {
      data = await SD.loadData();
    } catch (error) {
      statusBox.classList.remove('is-loading');
      SD.renderDataError(statusBox, init, 'h1'); // tarif açılmadığı için sayfanın tek başlığı
      return;
    }

    const id = new URLSearchParams(window.location.search).get('id');
    recipe = SD.findRecipe(data, id);
    statusBox.classList.remove('is-loading');
    if (!recipe) {
      document.title = 'Tarif bulunamadı | Sofra Defteri';
      article.remove(); // boş tarif şablonu gerekmez; sayfanın tek başlığı hata başlığı olur
      SD.renderStatus(statusBox, {
        type: 'error',
        headingTag: 'h1',
        title: 'Tarif bulunamadı',
        message: 'Aradığınız tarif kaldırılmış ya da bağlantı hatalı olabilir.',
        action: { text: 'Tüm tariflere göz at', href: 'tarifler.html' }
      });
      return;
    }
    bindEvents();
    renderRecipe(data);
  }

  init();
})();
