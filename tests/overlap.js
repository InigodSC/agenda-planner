import { describe, expect, it } from './mini.js';
import { dragSpan, findConflicts, findSlot, freeGaps, placedAround, resolveStart } from '../js/dominio/blocks.js';
import { block, dataWith, h } from './helpers.js';
const D = '2026-03-10';
describe('solapes', () => {
    const { days } = dataWith({ [D]: [block('a', h(9), 60), block('b', h(12), 60)] });
    it('detecta un solape y permite bloques contiguos', () => {
        expect(findConflicts(days, D, block('x', h(9, 59), 30)).map((c) => c.block.id)).toEqual(['a']);
        expect(findConflicts(days, D, block('x', h(10), 120))).toEqual([]);
    });
    it('no choca consigo mismo al editarse', () => {
        expect(findConflicts(days, D, block('a', h(9, 30), 60))).toEqual([]);
    });
    const others = () => placedAround(days, D, 'a');
    const a = { start: h(9), end: h(10) };
    it('al mover se detiene en el borde del vecino, sin saltarlo', () => {
        expect(dragSpan(others(), a, 'move', 600)).toEqual({ start: h(11), end: h(12) });
    });
    it('al estirar se detiene en el borde del vecino', () => {
        expect(dragSpan(others(), a, 'end', 600)).toEqual({ start: h(9), end: h(12) });
    });
    it('usa pasos de 5 minutos', () => {
        expect(dragSpan(others(), a, 'move', 7)).toEqual({ start: h(9, 5), end: h(10, 5) });
    });
    it('un movimiento mínimo respeta una hora exacta al minuto', () => {
        const exact = { start: h(9, 2), end: h(9, 49) };
        expect(dragSpan([], exact, 'move', 1)).toEqual(exact);
    });
    it('no permite duraciones menores de 5 min al arrastrar', () => {
        expect(dragSpan(others(), a, 'end', -600).end).toBe(h(9, 5));
        expect(dragSpan(others(), a, 'start', 600).start).toBe(h(9, 55));
    });
    it('calcula los huecos', () => {
        expect(freeGaps(days, D)).toEqual([
            { start: 0, end: h(9) },
            { start: h(10), end: h(12) },
            { start: h(13), end: 1440 },
        ]);
    });
    it('busca el siguiente hueco libre', () => {
        expect(findSlot(days, D, 60, h(12))).toBe(h(13));
        // 24 h solo caben a partir de las 13:00, cruzando la medianoche
        expect(findSlot(days, D, 1440, 0)).toBe(h(13));
        expect(findSlot(dataWith({ [D]: [block('todo', 0, 1440)] }).days, D, 5, 0)).toBeNull();
        expect(resolveStart(D, -60)).toEqual({ date: '2026-03-09', start: h(23) });
    });
});
