import { contrastColor } from '../dominio/appearance.js';
import { resolveTheme, THEMES } from '../dominio/temas.js';
import { el, motion, openModal, stagger } from './dom.js';

const LABELS = {
  accent: 'Acento', button1: 'Botón (inicio)', button2: 'Botón (fin)', bg: 'Fondo',
  spot1: 'Luz 1', spot2: 'Luz 2', spot3: 'Luz 3', spot4: 'Luz 4',
};

const mix = (a, b) => `#${[1, 3, 5].map((i) => Math.round((parseInt(a.slice(i, i + 2), 16) + parseInt(b.slice(i, i + 2), 16)) / 2).toString(16).padStart(2, '0')).join('')}`;

/** Pasa los colores del tema a variables CSS. */
export function paintTheme({ dark, colors }) {
  const root = document.documentElement;
  root.dataset.theme = dark ? 'dark' : 'light';
  for (const [name, value] of Object.entries(colors)) root.style.setProperty(`--t-${name}`, value);
  root.style.setProperty('--on-accent', contrastColor(colors.accent));
  root.style.setProperty('--on-button', contrastColor(mix(colors.button1, colors.button2)));
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', colors.bg);
}

const preview = ({ colors: c, blocks }) => el('span', {
  class: 'preview',
  style: `background: radial-gradient(70% 90% at 15% 0%, ${c.spot1}99, transparent), radial-gradient(80% 90% at 100% 100%, ${c.spot3}99, transparent), ${c.bg}`,
}, [8, 1, 3, 5, 7].map((i) => el('i', { style: `background:${blocks[i]}` })));

/** Editor de temas: 6 claros y 6 oscuros, con colores ajustables. */
export function themeDialog({ getSettings, apply }) {
  const modal = openModal('Editor de temas');
  const prefersDark = matchMedia('(prefers-color-scheme: dark)').matches;
  const current = () => resolveTheme(getSettings(), prefersDark);
  const save = (settings) => { apply([{ type: 'putSettings', settings }]); draw(); };

  function draw() {
    const active = current();
    const overrides = getSettings().colors ?? {};
    const keep = active.adapt ? {} : { adapt: false };
    const tiles = (dark) => el('div', { class: 'themes' }, THEMES.filter((t) => t.dark === dark).map((t) => el('button', {
      type: 'button', 'data-theme-id': t.id, 'aria-pressed': t.id === active.id,
      onclick: () => save({ theme: t.id, ...keep }),
    }, preview(t), el('span', {}, t.name))));

    const picker = (name) => el('label', { class: 'picker' }, el('input', {
      type: 'color', value: active.colors[name],
      // Vista previa al momento; se guarda al cerrar el selector.
      oninput: (e) => paintTheme({ ...active, colors: { ...active.colors, [name]: e.target.value } }),
      onchange: (e) => save({ theme: active.id, ...keep, colors: { ...overrides, [name]: e.target.value } }),
    }), LABELS[name]);

    const scroll = modal.body.parentElement.scrollTop;
    modal.set(
      el('h3', {}, 'Claros'), tiles(false),
      el('h3', {}, 'Oscuros'), tiles(true),
      el('h3', {}, `Personalizar «${active.name}»`),
      el('div', { class: 'pickers' }, Object.keys(LABELS).map(picker)),
      el('label', { class: 'check' }, el('input', {
        type: 'checkbox', checked: active.adapt,
        onchange: (e) => save({ theme: active.id, ...(e.target.checked ? {} : { adapt: false }), ...(Object.keys(overrides).length ? { colors: overrides } : {}) }),
      }), 'Colores de los bloques a juego con el tema'),
      el('div', { class: 'actions' },
        el('button', { type: 'button', disabled: Object.keys(overrides).length === 0, onclick: () => save({ theme: active.id, ...keep }) }, 'Restablecer colores'),
        el('span', { class: 'spacer' }),
        el('button', { type: 'button', class: 'primary', onclick: modal.close }, 'Listo')));
    modal.body.parentElement.scrollTop = scroll;
  }
  draw();
  motion(modal.body.querySelectorAll('.themes button'), { opacity: [0, 1], delay: stagger(30), duration: 300, ease: 'linear' });
}
