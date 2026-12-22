/**
 * `?diagnostico`: shows what the browser reports, for phones we can only see in screenshots.
 * The swatches are all white in the code: the ones that look dark were repainted by the browser.
 */

const root = document.documentElement;

/** Computed background of a hidden element with this inline style. */
function computed(style) {
  const probe = document.createElement('div');
  probe.style.cssText = `display: none; ${style}`;
  document.head.append(probe);
  const color = getComputedStyle(probe).backgroundColor;
  probe.remove();
  return color.replace(/^rgba?\((.*)\)$/, '$1');
}

/** A CSS length in px, e.g. `100lvh`. */
function measure(length) {
  const ruler = document.createElement('div');
  ruler.style.cssText = `position: fixed; top: 0; visibility: hidden; height: ${length}`;
  document.body.append(ruler);
  const { height } = ruler.getBoundingClientRect();
  ruler.remove();
  return Math.round(height);
}

const SWATCHES = {
  normal: 'background-color: #fff',
  light: 'background-color: #fff; color-scheme: light',
  'only light': 'background-color: #fff; color-scheme: only light',
  dark: 'background-color: #fff; color-scheme: dark',
  gradiente: 'background-image: linear-gradient(#fff, #fff)',
};

function report() {
  const matches = (query) => (matchMedia(query).matches ? 'sí' : 'no');
  const backdrop = document.getElementById('backdrop').getBoundingClientRect();
  return [
    ['tema', `${root.dataset.theme}, guardado: ${localStorage.getItem('misty-lab-theme') ?? 'no'}`],
    ['botón de tema oculto', document.getElementById('theme-toggle').hidden ? 'sí' : 'no'],
    ['sistema oscuro', matches('(prefers-color-scheme: dark)')],
    ['colores forzados', matches('(forced-colors: active)')],
    ['canvas light', computed('color-scheme: light; background-color: canvas')],
    ['canvas only light', computed('color-scheme: only light; background-color: canvas')],
    ['blanco fijo', computed('background-color: #fff')],
    ['color de <html>', getComputedStyle(root).backgroundColor],
    ['ventana', `${innerWidth}×${innerHeight}, pantalla ${screen.width}×${screen.height}`],
    ['svh / lvh', `${measure('100svh')} / ${measure('100lvh')}`],
    ['zona segura', `${measure('env(safe-area-inset-top)')} arriba, ${measure('env(safe-area-inset-bottom)')} abajo`],
    ['fondo', `de ${Math.round(backdrop.top)} a ${Math.round(backdrop.bottom)}`],
    ['navegador', navigator.userAgent],
  ];
}

export function initDiagnostics() {
  const panel = document.createElement('div');
  panel.style.cssText = `position: fixed; left: 8px; right: 8px; top: 45%; transform: translateY(-50%); z-index: 50;
    padding: 10px; background: #fff; color: #000; border: 2px solid #888; font: 11px/1.45 monospace; overflow-wrap: anywhere;`;

  const swatches = document.createElement('div');
  swatches.style.cssText = 'display: flex; gap: 4px; margin-bottom: 8px; font-size: 9px;';
  const swatch = (name, el, style) => {
    const box = document.createElement('div');
    box.style.flex = '1';
    el.style.cssText = `display: block; box-sizing: border-box; width: 100%; height: 26px; border: 1px solid #888; ${style}`;
    box.append(el, name);
    swatches.append(box);
  };
  for (const [name, style] of Object.entries(SWATCHES)) swatch(name, document.createElement('div'), style);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  swatch('canvas', canvas, '');

  const lines = document.createElement('div');
  const render = () => {
    lines.replaceChildren(
      ...report().map(([name, value]) => {
        const line = document.createElement('div');
        line.textContent = `${name}: ${value}`;
        return line;
      }),
    );
  };
  panel.append(swatches, lines);
  document.body.append(panel);
  render();
  addEventListener('resize', render);
  new MutationObserver(render).observe(root, { attributeFilter: ['data-theme'] });
}
