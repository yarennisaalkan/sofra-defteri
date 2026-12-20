/* Favoriler sayfası: localStorage'da saklanan tarif kimliklerini
   data.json ile eşleştirip kart olarak listeler. */
(function () {
  'use strict';
  const SD = window.SD;

  const grid = document.getElementById('favorites-grid');
  const summary = document.getElementById('fav-summary');
  const clearButton = document.getElementById('clear-favorites');
  let data = null;

  function render() {
    const favorites = SD.getFavoriteIds()
      .map((id) => SD.findRecipe(data, id))
      .filter(Boolean); // silinmiş tarifleri atla

    clearButton.hidden = favorites.length === 0;

    if (favorites.length === 0) {
      summary.textContent = '';
      SD.renderStatus(grid, {
        title: 'Henüz favori tarifiniz yok',
        message: 'Beğendiğiniz tariflerin fotoğrafındaki kalp simgesine dokunun, burada listelensin.',
        action: { text: 'Tariflere göz at', href: 'tarifler.html' }
      });
      return;
    }
    summary.textContent = favorites.length + ' kayıtlı tarif';
    SD.renderCards(grid, favorites, data);
  }

  async function init() {
    SD.renderSkeletons(grid, 4);
    try {
      data = await SD.loadData();
    } catch (error) {
      SD.renderDataError(grid, init);
      return;
    }
    grid.removeAttribute('aria-busy');
    render();
  }

  clearButton.addEventListener('click', () => {
    if (window.confirm('Tüm favori tarifler listeden kaldırılsın mı?')) {
      SD.clearFavorites();
      SD.showToast('Favori listesi temizlendi');
    }
  });

  // Kalp ile bir tarif çıkarılınca liste hemen güncellenir
  document.addEventListener('favorites:change', () => { if (data) render(); });

  init();
})();
