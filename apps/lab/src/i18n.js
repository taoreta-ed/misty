/**
 * Spanish / English texts. The initial language is set by the inline script in index.html
 * (`?lang=` → saved choice → browser language).
 *
 * Markup declares what to translate:
 *   data-i18n="key"                      text content
 *   data-i18n-html="key"                 text with inline markup (lab copy only, never user input)
 *   data-i18n-attr="label:key;title:key" attributes
 */
import { LOCALES } from './locales.js';

const STORAGE_KEY = 'misty-lab-lang';
const SELECTOR = '[data-i18n], [data-i18n-html], [data-i18n-attr]';
const root = document.documentElement;
const listeners = new Set();
const missing = new Set();

const attributesOf = (el) => (el.dataset.i18nAttr ?? '').split(';').filter(Boolean).map((pair) => pair.split(':'));

const elementsIn = (scope) => [...(scope.matches?.(SELECTOR) ? [scope] : []), ...scope.querySelectorAll(SELECTOR)];

/** The HTML is the source of the Spanish copy: keep it before anything overwrites it. */
function harvestSpanish() {
  const es = LOCALES.es;
  for (const el of elementsIn(document)) {
    if (el.dataset.i18n) es[el.dataset.i18n] ??= el.textContent.trim().replace(/\s+/g, ' ');
    if (el.dataset.i18nHtml) es[el.dataset.i18nHtml] ??= el.innerHTML.trim().replace(/\s+/g, ' ');
    for (const [name, key] of attributesOf(el)) es[key] ??= el.getAttribute(name);
  }
}

export function t(key) {
  const text = LOCALES[root.lang]?.[key];
  if (text === undefined && !missing.has(key)) {
    missing.add(key);
    console.warn(`Misty lab: missing "${root.lang}" text for "${key}"`);
  }
  return text ?? LOCALES.es[key] ?? key;
}

/** Translates `scope` and everything inside it. Call it on elements created from JavaScript. */
export function translate(scope = document) {
  for (const el of elementsIn(scope)) {
    if (el.dataset.i18n) el.textContent = t(el.dataset.i18n);
    if (el.dataset.i18nHtml) el.innerHTML = t(el.dataset.i18nHtml);
    for (const [name, key] of attributesOf(el)) el.setAttribute(name, t(key));
  }
}

/** Points an element at another text, now and in later language changes. */
export function setText(el, key) {
  el.dataset.i18n = key;
  el.textContent = t(key);
}

export const onLanguageChange = (listener) => listeners.add(listener);

export function initI18n({ around = (change) => change() } = {}) {
  const buttons = [...document.querySelectorAll('[data-lang]')];

  const markActive = () => {
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.lang === root.lang));
  };

  function choose(lang) {
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      /* storage blocked: the choice just does not persist */
    }
    // A shared ?lang= link would win over the new choice on reload.
    const url = new URL(location.href);
    if (url.searchParams.has('lang')) {
      url.searchParams.delete('lang');
      history.replaceState(null, '', url);
    }
    if (lang === root.lang) return;
    around(() => {
      root.lang = lang;
      translate();
      markActive();
      listeners.forEach((listener) => listener(lang));
    });
  }

  harvestSpanish();
  if (root.lang !== 'es') translate();
  delete root.dataset.translating;
  markActive();
  buttons.forEach((b) => b.addEventListener('click', () => choose(b.dataset.lang)));
}
