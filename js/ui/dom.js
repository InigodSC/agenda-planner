import { animate, stagger } from '../../vendor/anime.esm.min.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const PROPS = new Set(['value', 'checked', 'disabled', 'readOnly', 'hidden']);

/** Crea nodos sin innerHTML: el texto del usuario nunca se interpreta como HTML. */
const build = (node, attrs, children) => {
  for (const [name, value] of Object.entries(attrs)) {
    if (value === null || value === undefined) continue;
    if (name.startsWith('on')) node.addEventListener(name.slice(2), value);
    else if (PROPS.has(name)) node[name] = value;
    else if (value !== false || name.startsWith('aria-')) node.setAttribute(name, value);
  }
  // Los <select> necesitan sus opciones antes de fijar el valor.
  node.append(...children.flat(Infinity).filter((c) => c !== false && c !== null && c !== undefined));
  if (attrs.value !== undefined) node.value = attrs.value;
  return node;
};
export const el = (tag, attrs = {}, ...children) => build(document.createElement(tag), attrs, children);
export const svg = (tag, attrs = {}, ...children) => build(document.createElementNS(SVG_NS, tag), attrs, children);

const still = matchMedia('(prefers-reduced-motion: reduce)');
export const motion = (targets, params) => {
  if (still.matches || (targets.length === 0)) return;
  animate(targets, params);
};
export { stagger };

/** Diálogo nativo (confirm/alert pueden estar bloqueados dentro de un iframe). */
export const openModal = (title, onClose) => {
  const body = el('div');
  const dialog = el('dialog', { class: 'modal', 'aria-label': title },
    el('header', {}, el('h2', {}, title), el('button', { type: 'button', class: 'icon', 'aria-label': 'Cerrar', onclick: () => dialog.close() }, '✕')),
    body,
  );
  dialog.addEventListener('close', () => { dialog.remove(); onClose?.(); });
  dialog.addEventListener('pointerdown', (e) => { if (e.target === dialog) dialog.close(); });
  document.body.append(dialog);
  dialog.showModal();
  motion(dialog, { opacity: [0, 1], translateY: [24, 0], scale: [0.96, 1], duration: 320, ease: 'outCubic' });
  return {
    body,
    close: () => dialog.close(),
    set: (...children) => body.replaceChildren(...children.flat().filter(Boolean)),
  };
};

/** Flecha dibujada: queda centrada de verdad, sin depender de la tipografía. */
export const arrow = (direction) => svg('svg', { class: 'arrow', viewBox: '0 0 24 24', 'aria-hidden': 'true' },
  svg('path', { d: direction < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7' }));
