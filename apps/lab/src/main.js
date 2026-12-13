import '@misty/tokens/css';
import '@misty/web';
import './lab.css';
import { initCalibrator } from './calibrator.js';

function initSceneSwitcher() {
  const buttons = document.querySelectorAll('[data-scene-btn]');
  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const scene = btn.dataset.sceneBtn;
      document.body.setAttribute('data-scene', scene);
      buttons.forEach((b) => {
        b.setAttribute('variant', b === btn ? 'primary' : 'glass');
      });
    });
  });
}

initSceneSwitcher();
initCalibrator();
