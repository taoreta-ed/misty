import tokens from '@misty-ds/tokens/json';
import { generatePalette } from '@misty-ds/tokens/palette';

const px = (v) => parseFloat(v);
const DEFAULT_ACCENT = tokens.ColorIris6.toUpperCase();

/**
 * Live controls. Defaults come from the compiled tokens, so the lab never drifts
 * from the source of truth. `apply` writes CSS variables on :root.
 */
const SLIDERS = [
  {
    id: 'opacity',
    label: 'Opacidad del cristal',
    min: 0.2,
    max: 0.9,
    step: 0.01,
    defaultValue: tokens.GlassOpacity,
    format: (v) => v.toFixed(2),
    apply: (v, set) => set('--misty-glass-opacity', v),
    token: ['glass', 'opacity'],
  },
  {
    id: 'nested',
    label: 'Opacidad de capas anidadas',
    min: 0.2,
    max: 1,
    step: 0.05,
    defaultValue: tokens.GlassNested,
    format: (v) => `${Math.round(v * 100)}%`,
    apply: (v, set) => set('--misty-glass-nested', v),
    token: ['glass', 'nested'],
  },
  {
    id: 'blur',
    label: 'Blur (esmerilado)',
    min: 0,
    max: 32,
    step: 1,
    defaultValue: px(tokens.GlassBlur),
    unit: 'px',
    format: (v) => `${v}px`,
    apply: (v, set) => set('--misty-glass-blur', `${v}px`),
    token: ['glass', 'blur'],
  },
  {
    id: 'saturate',
    label: 'Saturación del fondo',
    min: 100,
    max: 200,
    step: 5,
    defaultValue: px(tokens.GlassSaturate),
    unit: '%',
    format: (v) => `${v}%`,
    apply: (v, set) => set('--misty-glass-saturate', `${v}%`),
    token: ['glass', 'saturate'],
  },
  {
    id: 'edge',
    label: 'Borde de cristal',
    min: 0,
    max: 1,
    step: 0.05,
    defaultValue: tokens.GlassEdge,
    format: (v) => v.toFixed(2),
    apply: (v, set) => set('--misty-glass-edge', v),
    token: ['glass', 'edge'],
  },
  {
    id: 'specular',
    label: 'Brillo especular Aero',
    min: 0,
    max: 1,
    step: 0.05,
    defaultValue: tokens.GlassSpecular,
    format: (v) => v.toFixed(2),
    apply: (v, set) => set('--misty-glass-specular', v),
    token: ['glass', 'specular'],
  },
  {
    id: 'shadow',
    label: 'Intensidad de sombra',
    min: 0,
    max: 2,
    step: 0.1,
    defaultValue: tokens.GlassShadowStrength,
    format: (v) => `${v.toFixed(1)}×`,
    apply: (v, set) => set('--misty-glass-shadow-strength', v),
    token: ['glass', 'shadow-strength'],
  },
  {
    id: 'badgeBorder',
    label: 'Grosor borde de badges',
    min: 1,
    max: 3,
    step: 1, // browsers floor fractional border widths, so only whole pixels are meaningful
    defaultValue: px(tokens.BadgeBorderWidth),
    unit: 'px',
    format: (v) => `${v}px`,
    apply: (v, set) => set('--misty-badge-border-width', `${v}px`),
    token: ['badge', 'border-width'],
  },
  {
    id: 'radius',
    label: 'Radio de esquinas',
    min: 0,
    max: 16,
    step: 1,
    defaultValue: px(tokens.RadiusMd),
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
    defaultValue: tokens.GlassOutline !== 0,
    token: ['glass', 'outline'],
  },
  {
    id: 'badgeOutline',
    cssVar: '--misty-badge-outline',
    defaultValue: tokens.BadgeOutline !== 0,
    token: ['badge', 'outline'],
  },
];

const PALETTE_STEPS = Array.from({ length: 10 }, (_, i) => i + 1);

export function initCalibrator({ onAccentChange } = {}) {
  const root = document.documentElement;
  const set = (name, value) => root.style.setProperty(name, String(value));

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
    entry.input.value = String(value);
    entry.readout.textContent = def.format(value);
    def.apply(value, set);
  }

  for (const def of SLIDERS) {
    const item = document.createElement('label');
    item.className = 'slider-item';
    item.innerHTML = `<span class="slider-header"><span></span><code></code></span><input type="range" />`;
    item.querySelector('.slider-header span').textContent = def.label;

    const input = item.querySelector('input');
    Object.assign(input, { min: def.min, max: def.max, step: def.step });
    const readout = item.querySelector('code');

    state.set(def.id, { input, readout, value: def.defaultValue });
    input.addEventListener('input', () => setSlider(def, Number(input.value)));
    container.appendChild(item);
    setSlider(def, def.defaultValue);
  }

  // On/off material options: switches rather than sliders. Each maps to a 1/0 token.
  const switches = SWITCHES.map((def) => {
    const toggle = document.querySelector(`[data-switch="${def.id}"]`);
    const apply = (on) => {
      toggle.checked = on;
      set(def.cssVar, on ? 1 : 0);
    };
    toggle.addEventListener('change', () => apply(toggle.checked));
    apply(def.defaultValue);
    return { def, toggle, apply };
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
    for (const def of SLIDERS) setSlider(def, def.defaultValue);
    for (const { def, apply } of switches) apply(def.defaultValue);
    applyAccent(DEFAULT_ACCENT);
    flash('Valores restaurados.');
  });

  document.getElementById('btn-copy').addEventListener('click', async () => {
    const snapshot = { glass: {}, radius: {} };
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
    snapshot.$palette = {
      $description: 'Pon este color como base de "iris" en packages/tokens/scripts/build-palettes.mjs',
      iris: accent,
    };

    const text = JSON.stringify(snapshot, null, 2);
    try {
      await navigator.clipboard.writeText(text);
      flash('Tokens copiados al portapapeles (formato DTCG).');
    } catch {
      console.info('Misty calibrated tokens:\n', text);
      flash('Portapapeles no disponible: revisa la consola.');
    }
  });

  applyAccent(DEFAULT_ACCENT);
}

export { PALETTE_STEPS };
