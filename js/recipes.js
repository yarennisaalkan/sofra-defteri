/* Tarifler sayfası: arama, kategori / süre / zorluk filtreleri ve sıralama.
   Seçimler adres çubuğuna da yazılır; böylece filtrelenmiş liste paylaşılabilir
   (ör. tarifler.html?kategori=tatlilar&sure=30). */
(function () {
  'use strict';
  const SD = window.SD;

  const grid = document.getElementById('recipe-grid');
  const resultCount = document.getElementById('result-count');
  const activeFilters = document.getElementById('active-filters');
  const searchInput = document.getElementById('ara');
  const sortSelect = document.getElementById('sort');
  const filterForm = document.getElementById('filter-form');
  const categoryOptions = document.getElementById('category-options');
  const filterPanel = document.getElementById('filters');
  const filterToggle = document.getElementById('filter-toggle');
  const pageTitle = document.getElementById('listing-title');
  const pageDescription = document.getElementById('listing-desc');
  const DEFAULT_DESCRIPTION = pageDescription.textContent;

  const TIME_LABELS = { 30: '30 dakika ve altı', 60: '1 saat ve altı', 61: '1 saatten uzun' };
  const SORT_VALUES = ['default', 'name', 'time-asc', 'time-desc'];

  // Sayfanın o anki filtre durumu
  const state = { query: '', category: '', time: '', difficulties: [], sort: 'default' };
  let data = null;
  let searchTimer = null;

  /* ----- Adres çubuğu <-> durum ----- */

  function readStateFromUrl() {
    const params = new URLSearchParams(window.location.search);
    state.query = (params.get('q') || '').slice(0, 50);
    state.category = params.get('kategori') || '';
    state.time = ['30', '60', '61'].includes(params.get('sure')) ? params.get('sure') : '';
    state.difficulties = (params.get('zorluk') || '').split(',').filter((level) => ['Kolay', 'Orta', 'Zor'].includes(level));
    state.sort = SORT_VALUES.includes(params.get('sirala')) ? params.get('sirala') : 'default';
  }

  function writeStateToUrl() {
    const params = new URLSearchParams();
    if (state.query) params.set('q', state.query);
    if (state.category) params.set('kategori', state.category);
    if (state.time) params.set('sure', state.time);
    if (state.difficulties.length) params.set('zorluk', state.difficulties.join(','));
    if (state.sort !== 'default') params.set('sirala', state.sort);
    const query = params.toString();
    history.replaceState(null, '', query ? '?' + query : window.location.pathname);
  }

  // Durumu form öğelerine yansıtır (sayfa açılışında ve çip silinince)
  function syncFormWithState() {
    searchInput.value = state.query;
    sortSelect.value = state.sort;
    filterForm.querySelectorAll('input[name="category"]').forEach((input) => { input.checked = input.value === state.category; });
    filterForm.querySelectorAll('input[name="time"]').forEach((input) => { input.checked = input.value === state.time; });
    filterForm.querySelectorAll('input[name="difficulty"]').forEach((input) => { input.checked = state.difficulties.includes(input.value); });
  }

  /* ----- Filtreleme ve sıralama ----- */

  function matchesSearch(recipe, query) {
    if (!query) return true;
    const searchable = [
      recipe.name, recipe.category, recipe.region, recipe.summary,
      recipe.ingredients.map((item) => item.name).join(' ')
    ].join(' ');
    const haystack = SD.normalizeText(searchable);
    // Her kelime tarifte geçmeli: "patlıcan kıyma" -> karnıyarık
    return SD.normalizeText(query).split(/\s+/).every((word) => haystack.includes(word));
  }

  function matchesTime(recipe) {
    if (state.time === '30') return recipe.time <= 30;
    if (state.time === '60') return recipe.time <= 60;
    if (state.time === '61') return recipe.time > 60;
    return true;
  }

  function getFilteredRecipes() {
    const category = SD.findCategoryBySlug(data, state.category);
    const results = data.recipes.filter((recipe) =>
      (!category || recipe.category === category.name) &&
      matchesTime(recipe) &&
      (state.difficulties.length === 0 || state.difficulties.includes(recipe.difficulty)) &&
      matchesSearch(recipe, state.query)
    );

    const sorters = {
      name: (a, b) => a.name.localeCompare(b.name, 'tr'),
      'time-asc': (a, b) => a.time - b.time,
      'time-desc': (a, b) => b.time - a.time
    };
    if (sorters[state.sort]) results.sort(sorters[state.sort]);
    return results;
  }

  /* ----- Ekrana yazma ----- */

  function createChip(label, onRemove) {
    const chip = SD.createElement('button', {
      className: 'filter-chip',
      attributes: { type: 'button', 'aria-label': label + ' filtresini kaldır' }
    }, [document.createTextNode(label), SD.createIcon('close')]);
    chip.addEventListener('click', () => { onRemove(); syncFormWithState(); update(); });
    return chip;
  }

  function renderActiveFilters() {
    const chips = [];
    const category = SD.findCategoryBySlug(data, state.category);
    if (state.query) chips.push(createChip('"' + state.query + '"', () => { state.query = ''; }));
    if (category) chips.push(createChip(category.name, () => { state.category = ''; }));
    if (state.time) chips.push(createChip(TIME_LABELS[state.time], () => { state.time = ''; }));
    state.difficulties.forEach((level) => {
      chips.push(createChip(level, () => { state.difficulties = state.difficulties.filter((item) => item !== level); }));
    });
    activeFilters.replaceChildren(...chips);
  }

  function update() {
    const results = getFilteredRecipes();
    const category = SD.findCategoryBySlug(data, state.category);

    pageTitle.textContent = category ? category.name : 'Tüm Tarifler';
    pageDescription.textContent = category ? category.description + '.' : DEFAULT_DESCRIPTION;
    document.title = (category ? category.name : 'Tüm Tarifler') + ' | Sofra Defteri';
    resultCount.textContent = results.length === data.recipes.length
      ? results.length + ' tarifin tamamı gösteriliyor'
      : results.length + ' tarif bulundu';

    renderActiveFilters();
    writeStateToUrl();

    if (results.length === 0) {
      SD.renderStatus(grid, {
        title: 'Aradığınız ölçütlere uyan tarif yok',
        message: 'Farklı bir kelime deneyin ya da birkaç filtreyi kaldırın.',
        action: { text: 'Tüm filtreleri temizle', handler: resetAll }
      });
      return;
    }
    SD.renderCards(grid, results, data);
  }

  function resetAll() {
    state.query = '';
    state.category = '';
    state.time = '';
    state.difficulties = [];
    state.sort = 'default';
    syncFormWithState();
    update();
  }

  function buildCategoryOptions() {
    const options = [{ slug: '', name: 'Tümü', count: data.recipes.length }].concat(
      data.categories.map((category) => ({
        slug: category.slug,
        name: category.name,
        count: data.recipes.filter((recipe) => recipe.category === category.name).length
      }))
    );
    const labels = options.map((option) => SD.createElement('label', { className: 'option' }, [
      SD.createElement('input', { attributes: { type: 'radio', name: 'category', value: option.slug } }),
      SD.createElement('span', { text: option.name }),
      SD.createElement('span', { className: 'count', text: String(option.count) })
    ]));
    categoryOptions.replaceChildren(...labels);
  }

  /* ----- Olaylar ----- */

  function bindEvents() {
    // Yazdıkça ara (kısa bir gecikmeyle, her tuşta değil)
    searchInput.addEventListener('input', () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        state.query = searchInput.value.trim();
        update();
      }, 250);
    });

    // Kategori, süre ve zorluk seçimleri
    filterForm.addEventListener('change', (event) => {
      const input = event.target;
      if (input.name === 'category') state.category = input.value;
      if (input.name === 'time') state.time = input.value;
      if (input.name === 'difficulty') {
        state.difficulties = Array.from(filterForm.querySelectorAll('input[name="difficulty"]:checked')).map((box) => box.value);
      }
      update();
    });

    // "Filtreleri temizle" düğmesi (type="reset")
    filterForm.addEventListener('reset', (event) => {
      event.preventDefault();
      // Yalnızca filtreleri temizler; arama kelimesi ve sıralama korunur
      state.category = '';
      state.time = '';
      state.difficulties = [];
      syncFormWithState();
      update();
    });

    sortSelect.addEventListener('change', () => {
      state.sort = sortSelect.value;
      update();
    });

    // Mobilde filtre panelini aç / kapat
    filterToggle.addEventListener('click', () => {
      const open = filterPanel.classList.toggle('is-open');
      filterToggle.setAttribute('aria-expanded', String(open));
      filterToggle.classList.toggle('is-active', open);
    });
  }

  const cameFromSearchIcon = window.location.hash === '#ara';

  async function init() {
    SD.renderSkeletons(grid, 6);
    resultCount.textContent = 'Tarifler yükleniyor…';
    try {
      data = await SD.loadData();
    } catch (error) {
      resultCount.textContent = '';
      SD.renderDataError(grid, init);
      return;
    }
    grid.removeAttribute('aria-busy');
    readStateFromUrl();
    if (!SD.findCategoryBySlug(data, state.category)) state.category = '';
    buildCategoryOptions();
    syncFormWithState();
    bindEvents();
    update();

    // Üst menüdeki arama simgesiyle gelindiyse arama kutusuna odaklan
    if (cameFromSearchIcon) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      searchInput.focus({ preventScroll: true });
    }
  }

  init();
})();
