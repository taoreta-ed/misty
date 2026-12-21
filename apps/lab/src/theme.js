/** Light/dark switch. The initial value is set by the inline script in index.html. */

const STORAGE_KEY = 'misty-lab-theme';
const NAMES = { light: 'Light', dark: 'Dark' };

const readSaved = () => {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null; // storage blocked: the choice just does not persist
  }
};

const save = (theme) => {
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    /* see readSaved */
  }
};

export function initTheme({ onChange } = {}) {
  const root = document.documentElement;
  const button = document.getElementById('theme-toggle');
  const buttonLabel = document.getElementById('theme-toggle-label');
  const name = document.getElementById('theme-name');

  function render(theme) {
    const label = theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';
    buttonLabel.textContent = label;
    button.title = label;
    name.textContent = NAMES[theme];
  }

  function apply(theme) {
    if (root.dataset.theme === theme) return;
    root.dataset.theme = theme;
    render(theme);
    onChange?.(theme);
  }

  button.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    save(next);
    apply(next);
  });

  // Follow the system until the user picks a theme.
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    if (!readSaved()) apply(e.matches ? 'dark' : 'light');
  });

  render(root.dataset.theme);
}
