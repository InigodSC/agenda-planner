import { describe, expect, it } from './mini.js';
import { deleteCategoryOps, lookOf } from '../js/dominio/appearance.js';
import { sectorPath } from '../js/dominio/geometry.js';
import { keyFromHash, keyFromText, isValidKey } from '../js/dominio/key.js';
import { layoutColumn } from '../js/dominio/labels.js';
import { applyOps } from '../js/dominio/ops.js';
import { monthGrid, parseTime } from '../js/dominio/time.js';
import { block, dataWith } from './helpers.js';
describe('clave', () => {
    const key = 'a'.repeat(43);
    it('se lee del fragmento o de un enlace pegado', () => {
        expect(keyFromHash(`#k=${key}`)).toBe(key);
        expect(keyFromText(`https://x.github.io/r/#k=${key}`)).toBe(key);
        expect(keyFromText(key)).toBe(key);
    });
    it('rechaza claves cortas o con caracteres peligrosos', () => {
        for (const bad of ['', 'corta', 'CLAVE_LARGA', `${key}/x`, null])
            expect(isValidKey(bad)).toBe(false);
    });
});
describe('etiquetas', () => {
    it('no se solapan ni salen de la columna', () => {
        const items = Array.from({ length: 12 }, (_, i) => ({ id: `${i}`, desired: 100 + i, height: 28 }));
        const { placed, hidden } = layoutColumn(items, 0, 280);
        expect(placed).toHaveLength(10);
        expect(hidden).toHaveLength(2);
        placed.forEach((p, i) => {
            expect(p.y - 14).toBeGreaterThanOrEqual(0);
            expect(p.y + 14).toBeLessThanOrEqual(280);
            if (i)
                expect(p.y - placed[i - 1].y).toBeGreaterThanOrEqual(28);
        });
    });
});
describe('categorías', () => {
    const category = { id: 'c', name: 'Deporte', color: '#112233', emoji: '🏃' };
    const data = applyOps(dataWith({ '2026-01-01': [block('b', 0, 60, { categoryId: 'c' })] }), [{ type: 'putCategory', category }]);
    const read = (d) => d.days['2026-01-01'].b;
    it('los bloques heredan los cambios', () => {
        const changed = applyOps(data, [{ type: 'putCategory', category: { ...category, color: '#445566' } }]);
        expect(lookOf(read(changed), changed.categories).color).toBe('#445566');
    });
    it('al borrarla conservan su aspecto', () => {
        const next = applyOps(data, deleteCategoryOps(data, 'c'));
        expect(read(next)).toMatchObject({ categoryId: null, color: '#112233', emoji: '🏃' });
    });
});
describe('utilidades', () => {
    it('rejilla mensual de lunes a domingo', () => {
        const grid = monthGrid(2026, 11);
        expect(grid).toHaveLength(42);
        expect(grid[0]).toBe('2026-11-30');
    });
    it('hora manual al minuto', () => {
        expect(parseTime('07:43')).toBe(463);
        expect(parseTime('24:00')).toBeNull();
    });
    it('el sector de 24 h se dibuja en dos mitades', () => {
        expect(sectorPath(0, 0, 1, 2, 0, 1440).match(/M/g)).toHaveLength(2);
    });
});
