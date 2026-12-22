/* Favoriler sayfası: localStorage'da saklanan tarif kimliklerini
   data.json ile eşleştirip kart olarak listeler. */
(function () {
  'use strict';
  const SD = window.SD;

  const grid = document.getElementById('favorites-grid');
  const summary = document.getElementById('fav-summary');
  const clearButton = document.getElementById('clear-favorites');
  let data = null;

  // Klavyeyle kalbe basılıp kart kaldırılınca odak sayfanın başına düşmesin:
  // sıradaki kartın kalbine, liste boşaldıysa "Tariflere göz at" bağlantısına geçer.
  function restoreFocus(cardIndex) {
    const buttons = grid.querySelectorAll('.fav-button');
    const target = buttons[Math.min(cardIndex, buttons.length - 1)] || grid.querySelector('a');
    if (target) target.focus();
  }

  function render() {
    const focused = document.activeElement;
    const hadFocus = grid.contains(focused) || focused === clearButton;
    const cardIndex = [...grid.querySelectorAll('.fav-button')].indexOf(focused);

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
    } else {
      summary.textContent = favorites.length + ' kayıtlı tarif';
      SD.renderCards(grid, favorites, data);
    }
    if (hadFocus && !grid.contains(document.activeElement)) restoreFocus(Math.max(cardIndex, 0));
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
