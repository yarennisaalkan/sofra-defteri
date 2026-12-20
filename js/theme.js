/* Kayıtlı tema tercihini sayfa çizilmeden önce uygular (beyaz yanıp sönmeyi önler).
   Tercih yoksa işletim sisteminin açık/koyu ayarına uyulur. */
(function applySavedTheme() {
  let savedTheme = null;
  try {
    savedTheme = localStorage.getItem('sd-theme');
  } catch (error) {
    // localStorage kapalı olabilir; varsayılan temayla devam edilir
  }
  const systemPrefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  if (savedTheme === 'dark' || (savedTheme === null && systemPrefersDark)) {
    document.documentElement.classList.add('dark');
  }
})();
