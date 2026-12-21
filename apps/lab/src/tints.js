import lightTokens from '@misty-ds/tokens/json';
import darkTokens from '@misty-ds/tokens/json/dark';

const CSS_VAR = '--misty-glass-tint';
const DEFAULTS = { light: lightTokens.GlassTint.toUpperCase(), dark: darkTokens.GlassTint.toUpperCase() };

const PRESETS = {
  light: [
    { name: 'Blanco', hex: '#FFFFFF' },
    { name: 'Blanco iris', hex: '#F7F7FF' },
    { name: 'Iris suave', hex: '#EEEEFF' },
    { name: 'Hielo', hex: '#F0F7FF' },
    { name: 'Cálido', hex: '#FFFAF3' },
  ],
  dark: [
    { name: 'Índigo', hex: '#1B1F3A' },
    { name: 'Índigo azulado', hex: '#19223C' },
    { name: 'Índigo intenso', hex: '#1A2046' },
    { name: 'Violeta', hex: '#1F1D36' },
    { name: 'Violeta intenso', hex: '#231E4A' },
    { name: 'Pizarra', hex: '#1C2432' },
    { name: 'Neutro', hex: '#1E1E24' },
  ],
};

/** The compiled token always has a card, even if it is not one of the presets. */
const optionsFor = (theme) =>
  PRESETS[theme].some((o) => o.hex === DEFAULTS[theme])
    ? PRESETS[theme]
    : [{ name: 'Token actual', hex: DEFAULTS[theme] }, ...PRESETS[theme]];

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
      card.button.textContent = active ? 'Aplicado' : 'Aplicar';
      card.button.setAttribute('aria-pressed', String(active));
    }
  }

  function createCard({ name, hex, isCustom = false }) {
    const scope = document.createElement('div');
    scope.dataset.theme = theme;
    scope.innerHTML = `
      <misty-surface elevation="2">
        <div class="card-stack">
          <div class="widget-head"><h3></h3><code></code></div>
          <p class="muted">Texto secundario sobre el cristal.</p>
          <misty-surface elevation="3" padding="sm" class="tint-nested"><span class="muted">Capa anidada</span></misty-surface>
          <div class="tint-actions"><misty-button size="sm"></misty-button></div>
        </div>
      </misty-surface>`;
    scope.querySelector('h3').textContent = name;
    const code = scope.querySelector('code');
    code.textContent = hex;
    const button = scope.querySelector('misty-button');
    const card = { scope, button, hex };
    button.addEventListener('click', () => select(card.hex));

    if (isCustom) {
      const picker = document.createElement('input');
      Object.assign(picker, { type: 'color', value: hex, className: 'color-picker' });
      picker.setAttribute('aria-label', 'Tinte personalizado');
      picker.addEventListener('input', () => {
        card.hex = custom[theme] = picker.value.toUpperCase();
        code.textContent = card.hex;
        syncCard(card);
        select(card.hex);
      });
      button.after(picker);
    } else if (hex === DEFAULTS[theme]) {
      const badge = document.createElement('misty-badge');
      badge.textContent = 'Actual';
      button.after(badge);
    }
    syncCard(card);
    return card;
  }

  function render() {
    cards = [
      ...optionsFor(theme).map((option) => createCard(option)),
      createCard({ name: 'Personalizado', hex: custom[theme], isCustom: true }),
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
