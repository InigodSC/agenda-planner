/**
 * Temas del estilo cristal. `blocks` sustituye, en el mismo orden, a los colores de PALETTE:
 * índigo, turquesa, verde, ámbar, naranja, rojo, rosa, morado, azul y gris.
 */
const theme = (id, name, dark, bg, accent, button, spots, blocks) => ({
  id, name, dark, blocks: blocks.split(' '),
  colors: { bg, accent, button1: button[0], button2: button[1], spot1: spots[0], spot2: spots[1], spot3: spots[2], spot4: spots[3] },
});

export const THEMES = [
  theme('oceano', 'Océano', false, '#f6fbff', '#0369a1', ['#0369a1', '#0f766e'], ['#38bdf8', '#2dd4bf', '#3b82f6', '#a5f3fc'],
    '#8ea2f0 #5fd3c4 #9fdc8a #ffd166 #ffa45c #ff8589 #f29ac6 #a596ea #63b8f5 #a9b8c6'),
  theme('atardecer', 'Atardecer', false, '#fffaf6', '#c2410c', ['#c2410c', '#be185d'], ['#fb7185', '#fbbf24', '#f97316', '#f0abfc'],
    '#97a0ee #6fccc0 #b5d77a #ffc94d #ff9a56 #f8737a #f28cc0 #b58ad8 #7fb6ee #c4ada3'),
  theme('bosque', 'Bosque', false, '#f8fbf6', '#2f6b32', ['#166534', '#4d7c0f'], ['#86efac', '#d9f99d', '#34d399', '#fde68a'],
    '#90a4d4 #66c2a5 #a6cf6f #f0c95a #e59c62 #e07a6f #dd9bb3 #ad97c9 #7db7d6 #adb5a3'),
  theme('lavanda', 'Lavanda', false, '#fbf9ff', '#6d28d9', ['#6d28d9', '#a21caf'], ['#c4b5fd', '#f9a8d4', '#a5b4fc', '#ddd6fe'],
    '#98a6f5 #82d3d0 #b4dc9c #ffd479 #ffb085 #f8899d #f4a1d6 #b796f2 #8cc4fa #b9b3c9'),
  theme('menta', 'Menta y coral', false, '#f5fdfa', '#0f766e', ['#0f766e', '#be123c'], ['#99f6e4', '#fda4af', '#5eead4', '#fecdd3'],
    '#8c9cf0 #4fd1c0 #a8e063 #ffd04f #ffa270 #ff8496 #f79bd0 #b49cf0 #6ec3f4 #a8bdb8'),
  theme('pastel', 'Pastel arcoíris', false, '#fdfcff', '#4f46e5', ['#f9a8d4', '#93c5fd'], ['#fbcfe8', '#fde68a', '#bfdbfe', '#bbf7d0'],
    '#b3bdfa #9fe6dc #b9ecb0 #ffe08a #ffc59a #ffadad #fbb8dd #cdb8f8 #aad4ff #cfd2da'),

  theme('noche', 'Noche', true, '#0d1020', '#9aa8ff', ['#4f46e5', '#0e7490'], ['#4f46e5', '#0ea5e9', '#7c3aed', '#be185d'],
    '#5b6ee1 #159a8c #3f9b55 #c98a10 #d4621c #d6455d #bd4591 #8a52cc #1f86d1 #6b7289'),
  theme('neon', 'Neón', true, '#08070f', '#e879f9', ['#c026d3', '#0891b2'], ['#d946ef', '#22d3ee', '#7c3aed', '#a3e635'],
    '#4f46e5 #0d9488 #4d9a12 #ca8a04 #ea580c #e11d48 #db2777 #9333ea #0891b2 #64748b'),
  theme('aurora', 'Aurora', true, '#06141a', '#34d399', ['#047857', '#0369a1'], ['#10b981', '#22d3ee', '#3b82f6', '#8b5cf6'],
    '#6366f1 #0f9d8f #16a34a #d97706 #e0621a #e11d63 #c43d8f #8b5cf6 #0284c7 #5f7481'),
  theme('grafito', 'Grafito y lima', true, '#111316', '#bef264', ['#bef264', '#84cc16'], ['#475569', '#65a30d', '#334155', '#4b5563'],
    '#6b7fd7 #2aa198 #84b81f #d4a017 #d9772e #d65a5a #c4679b #9579c9 #4a93c9 #717a86'),
  theme('cereza', 'Cereza', true, '#16070d', '#fb7185', ['#be123c', '#86198f'], ['#e11d48', '#be185d', '#7f1d1d', '#86198f'],
    '#5867c9 #12877d #4d8f45 #c78a14 #d2601f #e11d48 #c6347a #8e44ad #2876c4 #7d6670'),
  theme('cafe', 'Café', true, '#16100b', '#f0b45a', ['#b45309', '#78350f'], ['#b45309', '#a16207', '#7c2d12', '#57534e'],
    '#66749f #3d8b7d #6f8f4e #bd8a1e #c06a2e #b4493f #ad5a74 #85639a #4a7fa5 #80746a'),
];

/** Valores antiguos de "tema claro/oscuro". */
const ALIASES = { light: 'oceano', dark: 'noche' };

export const themeId = (value) => {
  const id = ALIASES[value] ?? value;
  return THEMES.some((t) => t.id === id) ? id : null;
};

/** Tema efectivo: el elegido (o uno según el sistema) más los colores personalizados. */
export const resolveTheme = (settings, prefersDark = false) => {
  const id = themeId(settings?.theme) ?? (prefersDark ? 'noche' : 'oceano');
  const base = THEMES.find((t) => t.id === id);
  return { ...base, colors: { ...base.colors, ...settings?.colors }, adapt: settings?.adapt !== false };
};
