import { describe, expect, it } from './mini.js';
import { daySegments, hasOverlapsOn } from '../js/dominio/blocks.js';
import { occupiedTargets, planCopy } from '../js/dominio/copy.js';
import { applyOps } from '../js/dominio/ops.js';
import { block, counter, dataWith, h } from './helpers.js';
const A = '2026-05-04';
const B = '2026-05-05';
const C = '2026-05-06';
const list = (data, date) => Object.values(data.days[date] ?? {})
    .sort((x, y) => x.start - y.start)
    .map((b) => [b.name, b.start, b.duration]);
describe('copiar un día', () => {
    const data = dataWith({
        [A]: [block('trabajo', h(9), h(8)), block('cena', h(20), 60)],
        [C]: [block('médico', h(10), 60)],
    });
    it('detecta qué destinos tienen bloques', () => {
        expect(occupiedTargets(data, A, [A, B, C])).toEqual([C]);
    });
    it('reemplazar deja el destino igual que el origen', () => {
        const plan = planCopy(data, A, [B, C], 'replace', counter());
        const next = applyOps(data, plan.ops);
        expect(list(next, C)).toEqual(list(data, A));
        expect(list(next, B)).toEqual(list(data, A));
        expect(plan).toMatchObject({ added: 4, trimmed: 0, skipped: 0 });
        expect(list(next, A)).toEqual(list(data, A));
    });
    it('rellenar huecos conserva lo existente y parte el bloque', () => {
        const plan = planCopy(data, A, [C], 'fill', counter());
        const next = applyOps(data, plan.ops);
        expect(list(next, C)).toEqual([
            ['trabajo', h(9), 60],
            ['médico', h(10), 60],
            ['trabajo', h(11), h(6)],
            ['cena', h(20), 60],
        ]);
        expect(plan.trimmed).toBe(1);
        expect(hasOverlapsOn(next.days, C)).toBe(false);
    });
    it('cancelar no produce escrituras (ningún plan se ejecuta)', () => {
        const before = JSON.stringify(data);
        planCopy(data, A, [C], 'replace', counter());
        expect(JSON.stringify(data)).toBe(before);
    });
    it('copia bloques nocturnos a días consecutivos sin solapes', () => {
        const nights = dataWith({ [A]: [block('dormir', h(23), h(8))], [C]: [block('pronto', h(5), 60)] });
        const next = applyOps(nights, planCopy(nights, A, [B, C], 'replace', counter()).ops);
        expect(daySegments(next.days, C).map((s) => [s.from, s.to])).toEqual([[0, h(7)], [h(23), 1440]]);
    });
    it('recorta lo que chocaría con un día contiguo que no es destino', () => {
        const next = dataWith({ [A]: [block('pronto', h(5), h(3))], [B]: [], '2026-05-07': [], [C]: [] });
        const withPrevious = applyOps(next, [{ type: 'setDay', date: B, blocks: [block('noche', h(23), h(7))] }]);
        const plan = planCopy(withPrevious, A, [C], 'replace', counter());
        expect(list(applyOps(withPrevious, plan.ops), C)).toEqual([['pronto', h(6), h(2)]]);
        expect(plan.trimmed).toBe(1);
    });
});
