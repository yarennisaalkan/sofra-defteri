/* Ana sayfa: istatistikler, kategoriler, günün tarifi, tatlılar,
   hızlı tarifler ve son bakılan tarifler (localStorage). */
(function () {
  'use strict';
  const SD = window.SD;

  const categoryGrid = document.getElementById('category-grid');
  const dailyBox = document.getElementById('daily-recipe');
  const dessertGrid = document.getElementById('dessert-grid');
  const quickGrid = document.getElementById('quick-grid');
  const recentSection = document.getElementById('recent-section');
  const recentGrid = document.getElementById('recent-grid');

  function renderStats(data) {
    const values = {
      recipes: data.recipes.length,
      categories: data.categories.length
    };
    document.querySelectorAll('[data-stat]').forEach((element) => {
      element.textContent = values[element.dataset.stat];
    });
  }

  function renderCategories(data) {
    const tiles = data.categories.map((category) => {
      const count = data.recipes.filter((recipe) => recipe.category === category.name).length;
      // Kapak fotoğrafı hangi tarife aitse onun açıklaması alt metni olur
      const coverRecipe = data.recipes.find((recipe) => recipe.image === category.cover);
      const coverAlt = coverRecipe ? coverRecipe.imageAlt : category.name + ' kategorisinden bir yemek';
      return SD.createElement('a', {
        className: 'category-card',
        attributes: { href: 'tarifler.html?kategori=' + category.slug }
      }, [
        SD.createElement('img', { attributes: { src: category.cover, alt: coverAlt, loading: 'lazy', width: '400', height: '533' } }),
        SD.createElement('span', { className: 'category-card-body' }, [
          SD.createElement('strong', { text: category.name }),
          SD.createElement('span', { text: count + ' tarif' })
        ])
      ]);
    });
    categoryGrid.replaceChildren(...tiles);
  }

  // Aynı gün içinde herkes aynı tarifi görür; ertesi gün değişir.
  function pickDailyRecipe(recipes) {
    const today = new Date();
    const startOfYear = new Date(today.getFullYear(), 0, 0);
    const dayOfYear = Math.floor((today - startOfYear) / 86400000);
    return recipes[dayOfYear % recipes.length];
  }

  function renderDailyRecipe(data) {
    const recipe = pickDailyRecipe(data.recipes);
    const link = 'tarif.html?id=' + encodeURIComponent(recipe.id);
    dailyBox.replaceChildren(SD.createElement('article', { className: 'feature' }, [
      SD.createElement('div', { className: 'feature-media' }, [
        SD.createElement('img', { attributes: { src: recipe.image, alt: recipe.imageAlt, loading: 'lazy', width: '900', height: '675' } })
      ]),
      SD.createElement('div', { className: 'feature-body' }, [
        SD.createElement('span', { className: 'category-label', text: recipe.category }),
        SD.createElement('h3', { text: recipe.name }),
        SD.createElement('p', { text: recipe.summary }),
        SD.createMetaList(recipe),
        SD.createElement('a', { className: 'btn', text: 'Tarife git', attributes: { href: link } })
      ])
    ]));
  }

  function renderRecent(data) {
    const recentRecipes = SD.getRecentIds()
      .map((id) => SD.findRecipe(data, id))
      .filter(Boolean);
    recentSection.hidden = recentRecipes.length === 0;
    if (recentRecipes.length) SD.renderCards(recentGrid, recentRecipes, data);
  }

  // Veri gelmezse içi boş kalacak bölümler (günün tarifi, tatlılar, hızlı tarifler)
  const dataSections = [dailyBox, dessertGrid, quickGrid].map((element) => element.closest('section'));

  let loadedData = null;

  async function init() {
    dataSections.forEach((section) => { section.hidden = false; });
    [dessertGrid, quickGrid].forEach((grid) => SD.renderSkeletons(grid, 4));
    SD.renderSkeletons(categoryGrid, 6);

    try {
      const data = await SD.loadData();
      loadedData = data;
      renderStats(data);
      renderCategories(data);
      renderDailyRecipe(data);

      const desserts = data.recipes.filter((recipe) => recipe.category === 'Tatlılar').slice(0, 4);
      SD.renderCards(dessertGrid, desserts, data);

      const quickRecipes = data.recipes
        .filter((recipe) => recipe.time <= 30)
        .sort((a, b) => a.time - b.time)
        .slice(0, 4);
      SD.renderCards(quickGrid, quickRecipes, data);

      renderRecent(data);
      [categoryGrid, dessertGrid, quickGrid].forEach((grid) => grid.removeAttribute('aria-busy'));
    } catch (error) {
      SD.renderDataError(categoryGrid, init);
      [dessertGrid, quickGrid].forEach((grid) => grid.removeAttribute('aria-busy'));
      dataSections.forEach((section) => { section.hidden = true; }); // hata mesajı kategorilerde gösterilir
    }
  }

  // Geri tuşuyla dönüldüğünde az önce bakılan tarif "Son baktığınız tarifler"de görünsün
  window.addEventListener('pageshow', (event) => {
    if (event.persisted && loadedData) renderRecent(loadedData);
  });

  init();
})();
