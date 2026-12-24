import { lookOf, setThemeColors } from '../js/dominio/appearance.js';
import { resolveTheme, THEMES, themeId } from '../js/dominio/temas.js';
import { parseSettings } from '../js/dominio/validate.js';
import { block } from './helpers.js';
import { describe, expect, it } from './mini.js';

describe('temas', () => {
  it('hay 6 claros y 6 oscuros, completos', () => {
    expect(THEMES.filter((t) => t.dark)).toHaveLength(6);
    expect(THEMES.filter((t) => !t.dark)).toHaveLength(6);
    const hex = /^#[0-9a-f]{6}$/;
    expect(THEMES.every((t) => t.blocks.length === 10 && [...t.blocks, ...Object.values(t.colors)].every((c) => hex.test(c)))).toBe(true);
  });
  it('convierte el antiguo claro/oscuro', () => {
    expect(themeId('light')).toBe('oceano');
    expect(themeId('dark')).toBe('noche');
    expect(themeId('otro')).toBeNull();
  });
  it('descarta colores no válidos', () => {
    expect(parseSettings({ theme: 'neon', colors: { accent: '#112233', bg: 'red', x: '#000000' } })).toEqual({ theme: 'neon', colors: { accent: '#112233' } });
    expect(resolveTheme({ theme: 'neon', colors: { accent: '#112233' } }).colors.accent).toBe('#112233');
  });
  it('adapta los colores de la paleta y respeta los propios', () => {
    setThemeColors(THEMES[0].blocks);
    expect(lookOf(block('a', 0, 60, { color: '#8e4ec6' }), {}).color).toBe(THEMES[0].blocks[7]);
    expect(lookOf(block('a', 0, 60, { color: '#123456' }), {}).color).toBe('#123456');
    setThemeColors(null);
    expect(lookOf(block('a', 0, 60, { color: '#8e4ec6' }), {}).color).toBe('#8e4ec6');
  });
});
