import { describe, expect, it } from './mini.js';
import { parseBackup, planImport, serializeBackup } from '../js/dominio/backup.js';
import { applyOps } from '../js/dominio/ops.js';
import { emptyData } from '../js/dominio/types.js';
import { block, dataWith, h } from './helpers.js';
const A = '2026-07-01';
const B = '2026-07-02';
const file = (days, extra = {}) => JSON.stringify({ format: 'rueda-diaria', version: 1, days, categories: [], settings: {}, ...extra });
const parsed = (text) => {
    const result = parseBackup(text);
    if (!result.ok)
        throw new Error(result.errors.join());
    return result.value;
};
describe('exportar e importar', () => {
    const source = applyOps(dataWith({ [A]: [block('x', h(23), 120, { notes: 'n', emoji: '😴', color: '#ff0000' })] }), [
        { type: 'putCategory', category: { id: 'c1', name: 'Ocio', color: '#00ff00', emoji: '🎮' } },
        { type: 'putSettings', settings: { theme: 'noche', colors: { accent: '#112233' }, adapt: false } },
    ]);
    it('ida y vuelta sin pérdidas', () => {
        const plan = planImport(emptyData(), parsed(serializeBackup(source)), 'replace');
        expect(plan.ok).toBe(true);
        if (plan.ok)
            expect(applyOps(emptyData(), plan.value)).toEqual(source);
    });
    it.each([
        ['no es JSON', '{'],
        ['otro formato', '{"a":1}'],
        ['fecha inexistente', file({ '2026-02-30': [] })],
        ['bloque fuera de rango', file({ [A]: [block('x', 1440, 10)] })],
        ['color no válido', file({ [A]: [block('x', 0, 10, { color: 'red' })] })],
        ['solape dentro del día', file({ [A]: [block('x', 0, 60), block('y', 30, 60)] })],
        ['solape a través de medianoche', file({ [A]: [block('x', h(23), 120)], [B]: [block('y', 0, 60)] })],
        ['identificador reservado', file({ [A]: [block('__proto__', 0, 10)] })],
        ['identificador repetido', file({ [A]: [block('x', 0, 10)], [B]: [block('x', 0, 10)] })],
    ])('rechaza: %s', (_name, text) => {
        expect(parseBackup(text).ok).toBe(false);
    });
    const current = dataWith({ [A]: [block('viejo', 0, 60)], [B]: [block('otro', 0, 60)] });
    it('combinar solo sustituye las fechas del archivo', () => {
        const plan = planImport(current, parsed(file({ [A]: [block('nuevo', h(5), 60)] })), 'merge');
        if (!plan.ok)
            throw new Error();
        const next = applyOps(current, plan.value);
        expect(Object.keys(next.days[A])).toEqual(['nuevo']);
        expect(Object.keys(next.days[B])).toEqual(['otro']);
    });
    it('reemplazar todo borra el resto', () => {
        const plan = planImport(current, parsed(file({ [A]: [] })), 'replace');
        if (!plan.ok)
            throw new Error();
        expect(applyOps(current, plan.value).days[B]).toBeUndefined();
    });
    it('combinar rechaza un solape con un día conservado', () => {
        const backup = parsed(file({ [A]: [block('noche', h(23), 120)] }));
        expect(planImport(current, backup, 'merge').ok).toBe(false);
        expect(planImport(current, backup, 'replace').ok).toBe(true);
    });
});
