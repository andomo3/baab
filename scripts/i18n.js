/* i18n: the site's language, string lookup and the language transition.

   Strings live in scripts/strings.js, by language and then by key. The markup
   says what is translatable:
     data-i18n="key"                 the element's text (it holds only that text)
     data-i18n-attr="attr:key;..."   attribute values, such as aria-label and alt
   The current language is set on <html lang>, so CSS can use :lang().

   A string that wraps to a different number of lines in each language would
   shift the page as it changes. Wrap its live text in a box marked
   data-i18n-reserve="key": hidden copies in every language share the box's
   grid cell and set its height to the tallest, and the live text is laid over
   that cell without adding to it. */
(function () {
  'use strict';

  const LANGS = ['en', 'sw', 'es', 'ru'];
  const STRINGS = window.I18N_STRINGS || { en: {} };
  const TODO = 'TODO';
  const STORE_KEY = 'baab.lang';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const listeners = [];
  let current = 'en';
  let chosen = false; // the visitor picked a language, now or on an earlier visit
  // A string in a language. A TODO (or a missing string) falls back to English.
  function t(key, lang = current) {
    const value = (STRINGS[lang] || {})[key];
    if (value && value !== TODO) return value;
    const english = STRINGS.en[key];
    return english === undefined ? key : english;
  }

  // The keys a language has not translated yet.
  function missing(lang) {
    return Object.keys(STRINGS.en).filter((key) => {
      const value = (STRINGS[lang] || {})[key];
      return !value || value === TODO;
    });
  }

  function applyAttributes(root) {
    root.querySelectorAll('[data-i18n-attr]').forEach((el) => {
      el.dataset.i18nAttr.split(';').forEach((pair) => {
        const [attr, key] = pair.split(':').map((s) => s.trim());
        if (attr && key) el.setAttribute(attr, t(key));
      });
    });
  }

  // Writes the current language into every translatable string under root, at
  // once. Also for markup built later (the project case studies).
  function apply(root = document) {
    root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    applyAttributes(root);
  }

  function reserve(box) {
    LANGS.forEach((lang) => {
      const copy = document.createElement('span');
      copy.className = 'i18n-copy';
      copy.lang = lang;
      copy.setAttribute('aria-hidden', 'true');
      copy.textContent = t(box.dataset.i18nReserve, lang);
      box.appendChild(copy);
    });
  }

  function readSaved() {
    try {
      const saved = localStorage.getItem(STORE_KEY);
      return LANGS.includes(saved) ? saved : null;
    } catch (e) {
      return null;
    }
  }

  function remember(lang) {
    try { localStorage.setItem(STORE_KEY, lang); } catch (e) { /* storage blocked: the choice lasts for this visit only */ }
  }

  // Switches the site to a language. explicit marks a choice the visitor made:
  // it is remembered for the next visit.
  function set(next, { explicit = false } = {}) {
    if (!LANGS.includes(next)) return;
    if (explicit) { chosen = true; remember(next); }
    if (next === current) return;
    const previous = current;
    current = next;
    document.documentElement.lang = next;
    apply();
    if (!reducedMotion.matches) {
      document.querySelectorAll('.hero__text, .nav-links, .mob-nav').forEach(el => {
        el.animate([{ opacity: 0.3, transform: 'translateY(5px)' },
                    { opacity: 1, transform: 'none' }], { duration: 300, easing: 'ease-out' });
      });
    }
    listeners.forEach((fn) => fn(next, previous));
  }

  document.querySelectorAll('[data-i18n-reserve]').forEach(reserve);

  const saved = readSaved();
  if (saved) {
    chosen = true;
    current = saved;
    document.documentElement.lang = saved;
    if (saved !== 'en') apply(); // the markup is English
  }

  window.i18n = {
    languages: LANGS,
    lang: () => current,
    chosen: () => chosen,
    t,
    set,
    apply,
    missing,
    onChange: (fn) => { listeners.push(fn); },
  };
})();
