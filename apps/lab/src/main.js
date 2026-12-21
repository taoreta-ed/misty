import '@misty-ds/tokens/css';
import '@misty-ds/tokens/fonts';
import '@misty-ds/web';
import './lab.css';
import { initCalibrator, PALETTE_STEPS } from './calibrator.js';
import { initNightSky } from './night-sky.js';
import { initTheme } from './theme.js';
import { initTints } from './tints.js';

const RAMPS = [
  { name: 'iris', label: 'Acento (iris)' },
  { name: 'gray', label: 'Neutro' },
  { name: 'blue', label: 'Info' },
  { name: 'green', label: 'Éxito' },
  { name: 'orange', label: 'Aviso' },
  { name: 'red', label: 'Peligro' },
];

function initSceneSwitcher() {
  const buttons = [...document.querySelectorAll('[data-scene-btn]')];
  const nightSky = initNightSky(document.getElementById('night-sky'));

  function setScene(scene) {
    document.body.dataset.scene = scene;
    nightSky.show(scene);
    buttons.forEach((b) => {
      const active = b.dataset.sceneBtn === scene;
      b.variant = active ? 'tinted' : 'glass';
      b.setAttribute('aria-pressed', String(active));
    });
  }

  buttons.forEach((btn) => btn.addEventListener('click', () => setScene(btn.dataset.sceneBtn)));

  return {
    /** Starry scenes only exist at night: light mode falls back to Misty Sky. */
    setTheme(theme) {
      const current = buttons.find((b) => b.dataset.sceneBtn === document.body.dataset.scene);
      if (theme === 'light' && current?.hasAttribute('data-dark-only')) setScene('sky');
    },
  };
}

/** Draws each 10-step ramp; hex labels are read back from the live CSS variables. */
function renderRamps() {
  const host = document.getElementById('ramps');
  const styles = getComputedStyle(document.documentElement);
  host.replaceChildren(
    ...RAMPS.map(({ name, label }) => {
      const row = document.createElement('div');
      row.className = 'ramp';
      const title = document.createElement('span');
      title.className = 'ramp-label';
      title.textContent = label;
      row.append(title);
      for (const step of PALETTE_STEPS) {
        const cssVar = `--misty-color-${name}-${step}`;
        const hex = styles.getPropertyValue(cssVar).trim().toUpperCase();
        const chip = document.createElement('div');
        chip.className = 'ramp-chip';
        chip.style.background = `var(${cssVar})`;
        chip.style.color = step >= 6 ? '#fff' : 'var(--misty-color-gray-10)';
        chip.title = `${cssVar}: ${hex}`;
        chip.innerHTML = `<b>${step}</b><small>${hex}</small>`;
        row.append(chip);
      }
      return row;
    }),
  );
}

function initFormDemo() {
  const form = document.getElementById('demo-form');
  const output = document.getElementById('form-output');

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const controls = [...form.elements].filter((el) => el.localName?.startsWith('misty-'));
    const invalid = controls.find((el) => el.checkValidity && !el.checkValidity());
    if (invalid) {
      output.textContent = `Formulario inválido: ${invalid.getAttribute('label') || invalid.localName} → ${invalid.validationMessage}`;
      invalid.focus();
      return;
    }
    const data = Object.fromEntries(new FormData(form));
    output.textContent = `FormData = ${JSON.stringify(data, null, 2)}`;
    console.info('Misty form submit', data);
  });

  form.addEventListener('reset', () => {
    output.textContent = 'Formulario restablecido.';
  });
}

const scenes = initSceneSwitcher();
initFormDemo();
const tints = initTints({ theme: document.documentElement.dataset.theme });
const calibrator = initCalibrator({
  tints,
  theme: document.documentElement.dataset.theme,
  onAccentChange: () => requestAnimationFrame(renderRamps),
});
initTheme({
  onChange(theme) {
    scenes.setTheme(theme);
    tints.setTheme(theme);
    calibrator.setTheme(theme);
  },
});
