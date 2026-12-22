/* İletişim formu
   - Gönderimde JavaScript ile doğrulama (preventDefault)
   - Hata mesajı ilgili alanın hemen altında gösterilir
   - Yazılanlar localStorage'a taslak olarak kaydedilir, sayfa yenilense de kaybolmaz
   - Başarılı gönderimde kullanıcıya geri bildirim verilir */
(function () {
  'use strict';
  const SD = window.SD;

  const DRAFT_KEY = 'sd-contact-draft';
  const MESSAGE_MAX = 600;
  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  const form = document.getElementById('contact-form');
  const messageInput = document.getElementById('message');
  const charCounter = document.getElementById('char-counter');
  const draftNote = document.getElementById('draft-note');
  const successBox = document.getElementById('form-success');
  const successText = document.getElementById('form-success-text');
  const recipeSelect = document.getElementById('related-recipe');

  // Alan adı -> { input id'si, doğrulama kuralı }. Kural hata metni ya da '' döndürür.
  const fields = {
    fullName: {
      id: 'full-name',
      validate: (input) => {
        const value = input.value.trim();
        if (!value) return 'Lütfen adınızı ve soyadınızı yazın.';
        if (value.length < 3) return 'Ad soyad en az 3 karakter olmalı.';
        // \p{L}: her dilden harf (ç, ğ, é, ë ...); en az iki harf olmalı, "---" gibi girdiler kabul edilmez
        if (!/^[\p{L}' .-]+$/u.test(value) || (value.match(/\p{L}/gu) || []).length < 2) return 'Ad soyad yalnızca harflerden oluşmalı.';
        return '';
      }
    },
    email: {
      id: 'email',
      validate: (input) => {
        const value = input.value.trim();
        if (!value) return 'E-posta adresinizi yazın.';
        // Tarayıcının kendi e-posta kontrolü (type="email") ve alan adında uzantı zorunluluğu birlikte
        if (input.validity.typeMismatch || !EMAIL_PATTERN.test(value)) return 'Geçerli bir e-posta adresi girin (ör. ad@mail.com).';
        return '';
      }
    },
    subject: {
      id: 'subject',
      validate: (input) => (input.value ? '' : 'Lütfen bir konu seçin.')
    },
    relatedRecipe: {
      id: 'related-recipe',
      validate: () => '' // isteğe bağlı alan
    },
    message: {
      id: 'message',
      validate: (input) => {
        const length = input.value.trim().length;
        if (length === 0) return 'Mesaj alanı boş bırakılamaz.';
        if (length < 20) return 'Mesajınız en az 20 karakter olmalı (şu an ' + length + ').';
        if (length > MESSAGE_MAX) return 'Mesajınız en fazla ' + MESSAGE_MAX + ' karakter olabilir.';
        return '';
      }
    },
    consent: {
      id: 'consent',
      validate: (input) => (input.checked ? '' : 'Devam etmek için onay kutusunu işaretleyin.')
    }
  };

  function getInput(name) {
    return document.getElementById(fields[name].id);
  }

  // Hata metnini alanın altındaki <p> öğesine textContent ile yazar
  function showFieldState(name, errorMessage) {
    const input = getInput(name);
    const field = input.closest('.field');
    const errorElement = document.getElementById(fields[name].id + '-error');

    errorElement.textContent = errorMessage;
    field.classList.toggle('has-error', Boolean(errorMessage));
    field.classList.toggle('is-valid', !errorMessage && input.type !== 'checkbox' && input.value.trim() !== '');
    input.setAttribute('aria-invalid', String(Boolean(errorMessage)));
    if (errorMessage) input.setAttribute('aria-describedby', errorElement.id);
    else input.removeAttribute('aria-describedby');
  }

  function validateField(name) {
    const errorMessage = fields[name].validate(getInput(name));
    showFieldState(name, errorMessage);
    return errorMessage === '';
  }

  function clearFieldStates() {
    Object.keys(fields).forEach((name) => {
      showFieldState(name, '');
      getInput(name).closest('.field').classList.remove('is-valid');
    });
  }

  /* ----- Karakter sayacı ----- */

  // Doğrulamayla aynı sayıyı göstermek için baştaki ve sondaki boşluklar sayılmaz
  function updateCounter() {
    const length = messageInput.value.trim().length;
    charCounter.textContent = length + ' / ' + MESSAGE_MAX;
    charCounter.classList.toggle('is-limit', length > MESSAGE_MAX - 40);
  }

  /* ----- Taslak (localStorage) ----- */

  function saveDraft() {
    const draft = {};
    Object.keys(fields).forEach((name) => {
      const input = getInput(name);
      draft[name] = input.type === 'checkbox' ? input.checked : input.value;
    });
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
      const time = new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
      draftNote.textContent = 'Taslak kaydedildi · ' + time;
    } catch (error) {
      draftNote.textContent = 'Taslak bu tarayıcıda kaydedilemiyor.';
    }
  }

  function restoreDraft() {
    let draft = null;
    try {
      draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
    } catch (error) {
      draft = null;
    }
    if (!draft) return;
    Object.keys(fields).forEach((name) => {
      const input = getInput(name);
      if (input.type === 'checkbox') input.checked = draft[name] === true;
      else if (typeof draft[name] === 'string') input.value = draft[name];
    });
    draftNote.textContent = 'Önceki taslağınız geri yüklendi.';
  }

  function clearDraft() {
    try { localStorage.removeItem(DRAFT_KEY); } catch (error) { /* yoksay */ }
  }

  /* ----- İlgili tarif listesi (data.json'dan) ----- */

  async function fillRecipeOptions() {
    try {
      const data = await SD.loadData();
      const groups = data.categories.map((category) => {
        const group = SD.createElement('optgroup', { attributes: { label: category.name } });
        data.recipes
          .filter((recipe) => recipe.category === category.name)
          .forEach((recipe) => group.append(SD.createElement('option', { text: recipe.name, attributes: { value: recipe.id } })));
        return group;
      });
      recipeSelect.append(...groups);
    } catch (error) {
      document.getElementById('related-recipe-error').textContent = 'Tarif listesi yüklenemedi; bu alanı boş bırakabilirsiniz.';
    }
  }

  /* ----- Olaylar ----- */

  // Yazdıkça: taslağı kaydet, sayacı güncelle, hatası olan alanı yeniden kontrol et
  form.addEventListener('input', (event) => {
    updateCounter();
    saveDraft();
    successBox.hidden = true;
    const name = Object.keys(fields).find((key) => fields[key].id === event.target.id);
    if (name && event.target.closest('.field').classList.contains('has-error')) validateField(name);
  });

  // Seçim kutuları ve onay kutusu değişince
  form.addEventListener('change', (event) => {
    saveDraft();
    const name = Object.keys(fields).find((key) => fields[key].id === event.target.id);
    if (name && (event.target.tagName === 'SELECT' || event.target.type === 'checkbox')) validateField(name);
  });

  // Alandan çıkınca (doldurulmuşsa) doğrula
  Object.keys(fields).forEach((name) => {
    const input = getInput(name);
    input.addEventListener('blur', () => {
      if (input.type === 'checkbox') return; // onay kutusu "change" olayında doğrulanır
      if (input.value.trim() !== '' || input.closest('.field').classList.contains('has-error')) validateField(name);
    });
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault(); // sayfanın yenilenmesini engelle, önce doğrula

    const invalidNames = Object.keys(fields).filter((name) => !validateField(name));
    if (invalidNames.length > 0) {
      getInput(invalidNames[0]).focus();
      return;
    }

    const firstName = getInput('fullName').value.trim().split(' ')[0];
    const subjectText = getInput('subject').selectedOptions[0].textContent.toLocaleLowerCase('tr');
    successText.textContent = 'Teşekkürler ' + firstName + '! "' + subjectText + '" konulu mesajınız alındı.';
    successBox.hidden = false;

    form.reset();
    clearDraft();
    clearFieldStates();
    updateCounter();
    draftNote.textContent = 'Yazdıklarınız taslak olarak otomatik kaydedilir.';
    successBox.scrollIntoView({ behavior: SD.scrollBehavior(), block: 'nearest' });
  });

  async function init() {
    await fillRecipeOptions(); // taslaktaki tarif seçimi geri yüklenebilsin diye önce liste dolar
    restoreDraft();
    updateCounter();
  }

  init();
})();
