import lightTokens from '@misty-ds/tokens/json';
import darkTokens from '@misty-ds/tokens/json/dark';
import { setText, translate } from './i18n.js';

const CSS_VAR = '--misty-glass-tint';
const DEFAULTS = { light: lightTokens.GlassTint.toUpperCase(), dark: darkTokens.GlassTint.toUpperCase() };

/** Names are keys in locales.js. */
const PRESETS = {
  light: [
    { name: 'tint.white', hex: '#FFFFFF' },
    { name: 'tint.whiteIris', hex: '#F7F7FF' },
    { name: 'tint.softIris', hex: '#EEEEFF' },
    { name: 'tint.ice', hex: '#F0F7FF' },
    { name: 'tint.warm', hex: '#FFFAF3' },
  ],
  dark: [
    { name: 'tint.indigo', hex: '#1B1F3A' },
    { name: 'tint.blueIndigo', hex: '#19223C' },
    { name: 'tint.deepIndigo', hex: '#1A2046' },
    { name: 'tint.violet', hex: '#1F1D36' },
    { name: 'tint.deepViolet', hex: '#231E4A' },
    { name: 'tint.slate', hex: '#1C2432' },
    { name: 'tint.neutral', hex: '#1E1E24' },
  ],
};

/** The compiled token always has a card, even if it is not one of the presets. */
const optionsFor = (theme) =>
  PRESETS[theme].some((o) => o.hex === DEFAULTS[theme])
    ? PRESETS[theme]
    : [{ name: 'tint.token', hex: DEFAULTS[theme] }, ...PRESETS[theme]];

/** Side-by-side glass tints. Applying one overrides `--misty-glass-tint` on the whole lab. */
export function initTints({ theme = 'light' } = {}) {
  const root = document.documentElement;
  const host = document.getElementById('tints');
  const custom = { light: '#E8EAFF', dark: '#202A55' };
  let selected = DEFAULTS[theme];
  let cards = [];

  /**
   * `data-theme` makes each card resolve the surfaces with its own tint. It also resets the
   * calibrator's overrides, which live on <html>, so those are copied back first.
   */
  function syncCard({ scope, hex }) {
    scope.style.cssText = root.style.cssText;
    scope.style.setProperty(CSS_VAR, hex);
  }

  function select(hex) {
    selected = hex;
    if (hex === DEFAULTS[theme]) root.style.removeProperty(CSS_VAR);
    else root.style.setProperty(CSS_VAR, hex);
    for (const card of cards) {
      const active = card === cards.find((c) => c.hex === selected);
      card.button.variant = active ? 'tinted' : 'glass';
      setText(card.button, active ? 'tint.applied' : 'tint.apply');
      card.button.setAttribute('aria-pressed', String(active));
    }
  }

  function createCard({ name, hex, isCustom = false }) {
    const scope = document.createElement('div');
    scope.dataset.theme = theme;
    scope.innerHTML = `
      <misty-surface elevation="2">
        <div class="card-stack">
          <div class="widget-head"><h4 data-i18n="${name}"></h4><code></code></div>
          <p class="muted" data-i18n="tint.sample"></p>
          <misty-surface elevation="3" padding="sm" class="tint-nested"><span class="muted" data-i18n="tint.nested"></span></misty-surface>
          <div class="tint-actions"><misty-button size="sm"></misty-button></div>
        </div>
      </misty-surface>`;
    const code = scope.querySelector('code');
    code.textContent = hex;
    const button = scope.querySelector('misty-button');
    const card = { scope, button, hex };
    button.addEventListener('click', () => select(card.hex));

    if (isCustom) {
      const picker = document.createElement('input');
      Object.assign(picker, { type: 'color', value: hex, className: 'color-picker' });
      picker.dataset.i18nAttr = 'aria-label:tint.customLabel';
      picker.addEventListener('input', () => {
        card.hex = custom[theme] = picker.value.toUpperCase();
        code.textContent = card.hex;
        syncCard(card);
        select(card.hex);
      });
      button.after(picker);
    } else if (hex === DEFAULTS[theme]) {
      const badge = document.createElement('misty-badge');
      badge.dataset.i18n = 'tint.current';
      button.after(badge);
    }
    translate(scope);
    syncCard(card);
    return card;
  }

  function render() {
    cards = [
      ...optionsFor(theme).map((option) => createCard(option)),
      createCard({ name: 'tint.custom', hex: custom[theme], isCustom: true }),
    ];
    host.replaceChildren(...cards.map((c) => c.scope));
    select(DEFAULTS[theme]);
  }

  render();
  new MutationObserver(() => cards.forEach(syncCard)).observe(root, { attributeFilter: ['style'] });

  return {
    /** Hex to export, or null while the token's own value is in use. */
    get override() {
      return selected === DEFAULTS[theme] ? null : selected;
    },
    reset: () => select(DEFAULTS[theme]),
    /** Light and dark tints are unrelated, so each theme starts from its own token. */
    setTheme(next) {
      theme = next;
      render();
    },
  };
}
