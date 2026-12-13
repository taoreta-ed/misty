const SLIDERS = [
  {
    id: 'opacity',
    label: 'Opacidad del cristal',
    cssVar: '--misty-glass-opacity-base',
    min: 0.45,
    max: 0.92,
    step: 0.01,
    unit: '',
    defaultValue: 0.74,
  },
  {
    id: 'blur',
    label: 'Blur (esmerilado)',
    cssVar: '--misty-glass-blur',
    min: 4,
    max: 32,
    step: 1,
    unit: 'px',
    defaultValue: 18,
  },
  {
    id: 'saturate',
    label: 'Saturación de fondo',
    cssVar: '--misty-glass-saturate',
    min: 100,
    max: 200,
    step: 5,
    unit: '%',
    defaultValue: 145,
  },
  {
    id: 'specular',
    label: 'Brillo especular Aero',
    cssVar: '--misty-glass-specular-opacity',
    min: 0.2,
    max: 1.0,
    step: 0.05,
    unit: '',
    defaultValue: 0.85,
  },
  {
    id: 'radius',
    label: 'Radio de esquinas',
    cssVar: '--misty-radius-md',
    min: 4,
    max: 20,
    step: 1,
    unit: 'px',
    defaultValue: 12,
  },
  {
    id: 'shadow',
    label: 'Intensidad sombra Material',
    cssVar: '--misty-glass-shadow-strength',
    min: 0.4,
    max: 1.8,
    step: 0.1,
    unit: 'x',
    formatValue: (val) => `${val}`,
    cssValue: (val) => `${val}`,
    defaultValue: 1,
  },
];

const DEFAULT_ACCENT = '#0E78D5';

function hexToRgbTriplet(hex) {
  const clean = hex.replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean;
  const num = parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `${r}, ${g}, ${b}`;
}

export function initCalibrator() {
  const root = document.documentElement;
  const container = document.getElementById('calibrator-sliders');
  const accentHexLabel = document.getElementById('accent-hex');
  const accentPicker = document.getElementById('accent-picker');
  const copyStatus = document.getElementById('copy-status');
  const inputs = new Map();

  function setSliderVar(def, rawVal) {
    const cssVal = def.cssValue ? def.cssValue(rawVal) : `${rawVal}${def.unit}`;
    root.style.setProperty(def.cssVar, cssVal);
  }

  for (const def of SLIDERS) {
    const item = document.createElement('div');
    item.className = 'slider-item';

    const header = document.createElement('div');
    header.className = 'slider-header';

    const label = document.createElement('span');
    label.textContent = def.label;

    const readout = document.createElement('code');
    readout.textContent = def.formatValue
      ? `${def.formatValue(def.defaultValue)}${def.unit}`
      : `${def.defaultValue}${def.unit}`;

    header.append(label, readout);

    const input = document.createElement('input');
    input.type = 'range';
    input.min = String(def.min);
    input.max = String(def.max);
    input.step = String(def.step);
    input.value = String(def.defaultValue);
    input.setAttribute('aria-label', def.label);

    input.addEventListener('input', () => {
      const val = input.value;
      readout.textContent = `${val}${def.unit}`;
      setSliderVar(def, val);
    });

    item.append(header, input);
    container.appendChild(item);
    inputs.set(def.id, { def, input, readout });
  }

  function applyAccent(hex) {
    const normalized = hex.toUpperCase();
    const rgb = hexToRgbTriplet(normalized);
    root.style.setProperty('--misty-accent-base', normalized);
    root.style.setProperty('--misty-accent-rgb', rgb);
    accentHexLabel.textContent = normalized;
    accentPicker.value = normalized;
  }

  document.querySelectorAll('[data-accent]').forEach((btn) => {
    btn.addEventListener('click', () => {
      applyAccent(btn.dataset.accent);
    });
  });

  accentPicker.addEventListener('input', () => {
    applyAccent(accentPicker.value);
  });

  document.getElementById('btn-reset').addEventListener('click', () => {
    for (const { def, input, readout } of inputs.values()) {
      input.value = String(def.defaultValue);
      readout.textContent = `${def.defaultValue}${def.unit}`;
      setSliderVar(def, def.defaultValue);
    }
    applyAccent(DEFAULT_ACCENT);
    copyStatus.textContent = 'Valores restaurados.';
    setTimeout(() => { copyStatus.textContent = ''; }, 2000);
  });

  document.getElementById('btn-copy').addEventListener('click', async () => {
    const snapshot = {};
    for (const { def, input } of inputs.values()) {
      snapshot[def.cssVar] = def.cssValue
        ? def.cssValue(input.value)
        : `${input.value}${def.unit}`;
    }
    snapshot['--misty-accent-base'] = accentHexLabel.textContent;
    snapshot['--misty-accent-rgb'] = hexToRgbTriplet(accentHexLabel.textContent);

    const text = JSON.stringify(snapshot, null, 2);
    try {
      await navigator.clipboard.writeText(text);
      copyStatus.textContent = 'Tokens copiados al portapapeles.';
    } catch {
      copyStatus.textContent = 'Listo en consola (clipboard no disponible).';
      console.info('Misty calibrated tokens:\n', text);
    }
    setTimeout(() => { copyStatus.textContent = ''; }, 2500);
  });
}
