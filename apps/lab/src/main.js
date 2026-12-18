import '@misty-ds/tokens/css';
import '@misty-ds/tokens/fonts';
import '@misty-ds/web';
import './lab.css';
import { initCalibrator, PALETTE_STEPS } from './calibrator.js';

const RAMPS = [
  { name: 'iris', label: 'Acento (iris)' },
  { name: 'gray', label: 'Neutro' },
  { name: 'blue', label: 'Info' },
  { name: 'green', label: 'Éxito' },
  { name: 'orange', label: 'Aviso' },
  { name: 'red', label: 'Peligro' },
];

function initSceneSwitcher() {
  const buttons = document.querySelectorAll('[data-scene-btn]');
  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      document.body.dataset.scene = btn.dataset.sceneBtn;
      buttons.forEach((b) => {
        const active = b === btn;
        b.variant = active ? 'tinted' : 'glass';
        b.setAttribute('aria-pressed', String(active));
      });
    });
  });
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
        chip.style.color = step >= 6 ? '#fff' : 'var(--misty-text-1)';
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

initSceneSwitcher();
initFormDemo();
initCalibrator({ onAccentChange: () => requestAnimationFrame(renderRamps) });
