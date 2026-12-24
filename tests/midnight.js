import { describe, expect, it } from './mini.js';
import { daySegments, dragSpan, findConflicts, findSlot, freeGaps, placedAround } from '../js/dominio/blocks.js';
import { minuteDelta } from '../js/dominio/geometry.js';
import { block, dataWith, h } from './helpers.js';
const MON = '2026-12-28';
const TUE = '2026-12-29';
const night = block('noche', h(23), h(8));
describe('medianoche', () => {
    const { days } = dataWith({ [MON]: [night] });
    it('se ve en los dos días', () => {
        expect(daySegments(days, MON).map((s) => [s.from, s.to])).toEqual([[h(23), 1440]]);
        expect(daySegments(days, TUE).map((s) => [s.from, s.to, s.date])).toEqual([[0, h(7), MON]]);
    });
    it('la continuación ocupa el día siguiente', () => {
        expect(findConflicts(days, TUE, block('x', h(6), 60))).toHaveLength(1);
        expect(findConflicts(days, TUE, block('x', h(7), 60))).toHaveLength(0);
        expect(freeGaps(days, TUE)).toEqual([{ start: h(7), end: 1440 }]);
        expect(findSlot(days, TUE, 60, 0)).toBe(h(7));
    });
    it('un bloque nocturno choca con la mañana del día siguiente', () => {
        const later = dataWith({ [TUE]: [block('gym', h(6), 60)] }).days;
        expect(findConflicts(later, MON, night).map((c) => c.block.id)).toEqual(['gym']);
    });
    it('funciona al cambiar de año', () => {
        const year = dataWith({ '2026-12-31': [night] }).days;
        expect(daySegments(year, '2027-01-01')).toHaveLength(1);
    });
    it('desde el día siguiente se puede estirar el fin, con tope en el vecino', () => {
        const data = dataWith({ [MON]: [night], [TUE]: [block('gym', h(8), 60)] }).days;
        const [first] = daySegments(data, TUE);
        expect(dragSpan(placedAround(data, TUE, 'noche'), first, 'end', 300)).toEqual({ start: -60, end: h(8) });
    });
    it('el arrastre angular acumula al cruzar las 0 h', () => {
        expect(minuteDelta(h(23, 50), h(0, 10))).toBe(20);
        expect(minuteDelta(h(0, 10), h(23, 50))).toBe(-20);
    });
    it('un bloque de 24 h es válido', () => {
        const full = dataWith({ [MON]: [block('todo', 0, 1440)] }).days;
        expect(freeGaps(full, MON)).toEqual([]);
        expect(daySegments(full, TUE)).toEqual([]);
    });
});
