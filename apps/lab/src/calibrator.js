import lightTokens from '@misty-ds/tokens/json';
import darkTokens from '@misty-ds/tokens/json/dark';
import { generatePalette } from '@misty-ds/tokens/palette';
import { t, translate } from './i18n.js';

const px = (v) => parseFloat(v);
const TOKENS = { light: lightTokens, dark: darkTokens };
const DEFAULT_ACCENT = lightTokens.ColorIris6.toUpperCase();

/**
 * Live controls. Defaults are read from the compiled tokens of the active theme, so the lab
 * never drifts from the source of truth. `apply` hands each CSS variable to a setter.
 * Labels are the `calibrator.<id>` texts in locales.js.
 */
const SLIDERS = [
  {
    id: 'opacity',
    min: 0.2,
    max: 0.9,
    step: 0.01,
    read: (t) => t.GlassOpacity,
    format: (v) => v.toFixed(2),
    apply: (v, set) => set('--misty-glass-opacity', v),
    token: ['glass', 'opacity'],
  },
  {
    id: 'nested',
    min: 0.2,
    max: 1,
    step: 0.05,
    read: (t) => t.GlassNested,
    format: (v) => `${Math.round(v * 100)}%`,
    apply: (v, set) => set('--misty-glass-nested', v),
    token: ['glass', 'nested'],
  },
  {
    id: 'blur',
    min: 0,
    max: 32,
    step: 1,
    read: (t) => px(t.GlassBlur),
    unit: 'px',
    format: (v) => `${v}px`,
    apply: (v, set) => set('--misty-glass-blur', `${v}px`),
    token: ['glass', 'blur'],
  },
  {
    id: 'saturate',
    min: 100,
    max: 200,
    step: 5,
    read: (t) => px(t.GlassSaturate),
    unit: '%',
    format: (v) => `${v}%`,
    apply: (v, set) => set('--misty-glass-saturate', `${v}%`),
    token: ['glass', 'saturate'],
  },
  {
    id: 'edge',
    min: 0,
    max: 1,
    step: 0.05,
    read: (t) => t.GlassEdge,
    format: (v) => v.toFixed(2),
    apply: (v, set) => set('--misty-glass-edge', v),
    token: ['glass', 'edge'],
  },
  {
    id: 'specular',
    min: 0,
    max: 1,
    step: 0.05,
    read: (t) => t.GlassSpecular,
    format: (v) => v.toFixed(2),
    apply: (v, set) => set('--misty-glass-specular', v),
    token: ['glass', 'specular'],
  },
  {
    id: 'shadow',
    min: 0,
    max: 2,
    step: 0.1,
    read: (t) => t.GlassShadowStrength,
    format: (v) => `${v.toFixed(1)}×`,
    apply: (v, set) => set('--misty-glass-shadow-strength', v),
    token: ['glass', 'shadow-strength'],
  },
  {
    id: 'badgeBorder',
    min: 1,
    max: 3,
    step: 1, // browsers floor fractional border widths, so only whole pixels are meaningful
    read: (t) => px(t.BadgeBorderWidth),
    unit: 'px',
    format: (v) => `${v}px`,
    apply: (v, set) => set('--misty-badge-border-width', `${v}px`),
    token: ['badge', 'border-width'],
  },
  {
    id: 'radius',
    min: 0,
    max: 16,
    step: 1,
    read: (t) => px(t.RadiusMd),
    format: (v) => `${v}px`,
    // One knob scales the whole radius family, keeping the sm < md < lg rhythm.
    radii: (v) => ({ sm: Math.round(v * 0.75), md: v, lg: v * 2 }),
    apply(v, set) {
      for (const [k, r] of Object.entries(this.radii(v))) set(`--misty-radius-${k}`, `${r}px`);
    },
  },
];

const SWITCHES = [
  {
    id: 'panelOutline',
    cssVar: '--misty-glass-outline',
    read: (t) => t.GlassOutline !== 0,
    token: ['glass', 'outline'],
  },
  {
    id: 'badgeOutline',
    cssVar: '--misty-badge-outline',
    read: (t) => t.BadgeOutline !== 0,
    token: ['badge', 'outline'],
  },
];

const PALETTE_STEPS = Array.from({ length: 10 }, (_, i) => i + 1);

export function initCalibrator({ theme = 'light', tints, onAccentChange } = {}) {
  const root = document.documentElement;
  const set = (name, value) => root.style.setProperty(name, String(value));
  // A control at its default leaves no inline override, so the theme stylesheet stays in charge.
  const clear = (name) => root.style.removeProperty(name);
  const defaultOf = (def) => def.read(TOKENS[theme]);

  const container = document.getElementById('calibrator-sliders');
  const accentHex = document.getElementById('accent-hex');
  const accentPicker = document.getElementById('accent-picker');
  const accentRamp = document.getElementById('accent-ramp');
  const status = document.getElementById('copy-status');
  const state = new Map();
  let accent = DEFAULT_ACCENT;

  function flash(message) {
    status.textContent = message;
    clearTimeout(flash.timer);
    flash.timer = setTimeout(() => (status.textContent = ''), 2500);
  }

  function setSlider(def, value) {
    const entry = state.get(def.id);
    entry.value = value;
    for (const input of entry.inputs) input.value = String(value);
    for (const readout of entry.readouts) readout.textContent = def.format(value);
    entry.touched = value !== defaultOf(def);
    def.apply(value, entry.touched ? set : clear);
  }

  for (const def of SLIDERS) {
    const item = document.createElement('label');
    item.className = 'slider-item';
    item.innerHTML = `<span class="slider-header"><span></span><code></code></span><input type="range" />`;
    item.querySelector('.slider-header span').dataset.i18n = `calibrator.${def.id}`;
    translate(item);
    container.appendChild(item);

    // Other sliders on the page (the welcome window) can drive the same setting.
    const inputs = [item.querySelector('input'), ...document.querySelectorAll(`[data-calibrate="${def.id}"]`)];
    const readouts = [item.querySelector('code'), ...document.querySelectorAll(`[data-calibrate-value="${def.id}"]`)];
    state.set(def.id, { inputs, readouts });
    for (const input of inputs) {
      Object.assign(input, { min: def.min, max: def.max, step: def.step });
      input.addEventListener('input', () => setSlider(def, Number(input.value)));
    }
    setSlider(def, defaultOf(def));
  }

  // On/off material options: switches rather than sliders. Each maps to a 1/0 token.
  const switches = SWITCHES.map((def) => {
    const toggle = document.querySelector(`[data-switch="${def.id}"]`);
    const entry = { def, toggle, touched: false };
    entry.apply = (on) => {
      toggle.checked = on;
      entry.touched = on !== defaultOf(def);
      if (entry.touched) set(def.cssVar, on ? 1 : 0);
      else clear(def.cssVar);
    };
    toggle.addEventListener('change', () => entry.apply(toggle.checked));
    entry.apply(defaultOf(def));
    return entry;
  });

  function applyAccent(hex) {
    accent = hex.toUpperCase();
    const ramp = generatePalette(accent);
    ramp.forEach((c, i) => set(`--misty-color-iris-${i + 1}`, c));
    accentHex.textContent = accent;
    accentPicker.value = accent;
    accentRamp.replaceChildren(
      ...ramp.map((c) => {
        const chip = document.createElement('span');
        chip.style.background = c;
        return chip;
      }),
    );
    document.querySelectorAll('[data-accent]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.accent.toUpperCase() === accent));
    });
    onAccentChange?.(accent);
  }

  document.querySelectorAll('[data-accent]').forEach((btn) => {
    btn.addEventListener('click', () => applyAccent(btn.dataset.accent));
  });
  accentPicker.addEventListener('input', () => applyAccent(accentPicker.value));

  document.getElementById('btn-reset').addEventListener('click', () => {
    for (const def of SLIDERS) setSlider(def, defaultOf(def));
    for (const { def, apply } of switches) apply(defaultOf(def));
    tints?.reset();
    applyAccent(DEFAULT_ACCENT);
    flash(t('calibrator.restored'));
  });

  document.getElementById('btn-copy').addEventListener('click', async () => {
    const snapshot = {
      $description: t(theme === 'dark' ? 'calibrator.darkNote' : 'calibrator.lightNote'),
      glass: {},
      radius: {},
    };
    for (const def of SLIDERS) {
      const { value } = state.get(def.id);
      if (def.token) {
        const [group, key] = def.token;
        snapshot[group] ??= {};
        snapshot[group][key] = { $value: def.unit ? `${value}${def.unit}` : value };
      } else if (def.radii) {
        for (const [k, r] of Object.entries(def.radii(value))) snapshot.radius[k] = { $value: `${r}px` };
      }
    }
    for (const { def, toggle } of switches) {
      const [group, key] = def.token;
      snapshot[group] ??= {};
      snapshot[group][key] = { $value: toggle.checked ? 1 : 0 };
    }
    // Exported only when changed: the light token is a reference to the palette's white.
    if (tints?.override) snapshot.glass.tint = { $value: tints.override };
    snapshot.$palette = {
      $description: t('calibrator.paletteNote'),
      iris: accent,
    };

    const text = JSON.stringify(snapshot, null, 2);
    try {
      await navigator.clipboard.writeText(text);
      flash(t('calibrator.copied'));
    } catch {
      console.info('Misty calibrated tokens:\n', text);
      flash(t('calibrator.noClipboard'));
    }
  });

  applyAccent(DEFAULT_ACCENT);

  return {
    /** Untouched controls move to the new theme's defaults; calibrated ones keep their value. */
    setTheme(next) {
      theme = next;
      for (const def of SLIDERS) {
        const { touched, value } = state.get(def.id);
        setSlider(def, touched ? value : defaultOf(def));
      }
      for (const { def, toggle, touched, apply } of switches) apply(touched ? toggle.checked : defaultOf(def));
    },
  };
}

export { PALETTE_STEPS };
