import '@misty-ds/tokens/css';
import '@misty-ds/tokens/fonts';
import '@misty-ds/web';
import '@misty-ds/web/backdrop';
import { version } from '@misty-ds/web/package.json';
import './site.css';
import './lab.css';
import { initCalibrator, PALETTE_STEPS } from './calibrator.js';
import { initCopyButtons } from './copy.js';
import { initGlassWindow } from './hero.js';
import { initI18n, onLanguageChange, t, translate } from './i18n.js';
import { keepPlace } from './keep-place.js';
import { initNav, initSceneMenu } from './nav.js';
import { initPanel } from './panel.js';
import { initThemeButton } from './theme.js';
import { initTints } from './tints.js';

const RAMPS = ['iris', 'gray', 'blue', 'green', 'orange', 'red'];

function initSceneSwitcher() {
  const buttons = [...document.querySelectorAll('[data-scene-btn]')];
  const backdrop = document.getElementById('backdrop');

  function setScene(scene) {
    document.body.dataset.scene = scene;
    backdrop.scene = scene;
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.sceneBtn === scene)));
  }

  buttons.forEach((btn) => btn.addEventListener('click', () => setScene(btn.dataset.sceneBtn)));

  setScene(document.body.dataset.scene); // the default scene is set in index.html
}

/** Draws each 10-step ramp; hex labels are read back from the live CSS variables. */
function renderRamps() {
  const host = document.getElementById('ramps');
  const styles = getComputedStyle(document.documentElement);
  host.replaceChildren(
    ...RAMPS.map((name) => {
      const row = document.createElement('div');
      row.className = 'ramp';
      const title = document.createElement('span');
      title.className = 'ramp-label';
      title.dataset.i18n = `ramp.${name}`;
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
  translate(host);
}

/** Own messages: the native ones follow the browser's language, not the page's. */
function validationKey({ localName, validity }) {
  if (validity.typeMismatch) return 'form.badEmail';
  return localName === 'misty-input' ? 'form.missing' : 'form.unchecked';
}

function initFormDemo() {
  const form = document.getElementById('demo-form');
  const output = document.getElementById('form-output');
  let message;
  // Kept as a function so the current message can be written again in the other language.
  const show = (next) => {
    message = next;
    output.textContent = message();
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const controls = [...form.elements].filter((el) => el.localName?.startsWith('misty-'));
    const invalid = controls.find((el) => el.checkValidity && !el.checkValidity());
    if (invalid) {
      show(() => `${t('form.invalid')}: ${invalid.getAttribute('label')} → ${t(validationKey(invalid))}`);
      invalid.focus();
      return;
    }
    const data = Object.fromEntries(new FormData(form));
    show(() => `FormData = ${JSON.stringify(data, null, 2)}`);
    console.info('Misty form submit', data);
  });

  form.addEventListener('reset', () => show(() => t('form.wasReset')));
  onLanguageChange(() => show(message));

  show(() => t('form.idle'));
}

/** Buttons with `data-opens` open that dialog. When it closes, its answer is shown next to them. */
function initDialogDemo() {
  const output = document.getElementById('dialog-output');
  let answer = null;
  const show = () => (output.textContent = answer === null ? t('dialog.idle') : `returnValue = ${JSON.stringify(answer)}`);

  for (const button of document.querySelectorAll('[data-opens]')) {
    const dialog = document.getElementById(button.dataset.opens);
    button.addEventListener('click', () => dialog.showModal());
    dialog.addEventListener('close', () => {
      answer = dialog.returnValue;
      show();
    });
  }
  onLanguageChange(show);
  show();
}

const { theme } = document.documentElement.dataset;

initI18n({ around: keepPlace });
document.getElementById('version').textContent = `v${version}`;

initSceneSwitcher();
initSceneMenu();
const panel = initPanel();
initNav({ onLabChange: panel.setInLab });
initFormDemo();
initDialogDemo();
initCopyButtons();

const tints = initTints({ theme });
const calibrator = initCalibrator({
  tints,
  theme,
  onAccentChange: () => requestAnimationFrame(renderRamps),
});
initGlassWindow();
initThemeButton({
  around: keepPlace,
  onChange(next) {
    tints.setTheme(next);
    calibrator.setTheme(next);
  },
});

if (new URLSearchParams(location.search).has('diagnostico')) {
  import('./diagnostics.js').then(({ initDiagnostics }) => initDiagnostics());
}
