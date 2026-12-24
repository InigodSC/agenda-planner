import { daySegments, placedAround, subtract } from './blocks.js';
import { applyOps } from './ops.js';
import { DAY, STEP } from './time.js';
const targetList = (source, targets) => [...new Set(targets)].filter((t) => t !== source).sort();
/** Fechas de destino que ya tienen bloques propios (hay que preguntar qué hacer). */
export const occupiedTargets = (data, source, targets) => targetList(source, targets).filter((t) => Object.keys(data.days[t] ?? {}).length > 0);
export const hasSomethingToCopy = (data, date) => daySegments(data.days, date).some((s) => s.date === date);
/**
 * Copia los bloques que EMPIEZAN en `source` (enteros, aunque crucen la medianoche).
 * - replace: borra los bloques propios de cada destino y pega la copia.
 * - fill: conserva lo existente y usa solo los huecos.
 * En ambos casos se recorta lo que chocaría con días contiguos.
 */
export const planCopy = (data, source, targets, mode, makeId) => {
    const dates = targetList(source, targets);
    const originals = Object.values(data.days[source] ?? {}).sort((a, b) => a.start - b.start);
    const clear = mode === 'replace' ? dates.map((date) => ({ type: 'setDay', date, blocks: [] })) : [];
    // Se vacían todos los destinos antes de pegar para que no estorben entre sí.
    let working = applyOps(data, clear);
    const inserted = {};
    let added = 0;
    let trimmed = 0;
    let skipped = 0;
    for (const date of dates) {
        inserted[date] = [];
        for (const original of originals) {
            const span = { start: original.start, end: original.start + original.duration };
            const minimum = Math.min(STEP, original.duration);
            const pieces = subtract(span, placedAround(working.days, date)).filter((p) => p.start < DAY && p.end - p.start >= minimum);
            if (pieces.length === 0) {
                skipped++;
                continue;
            }
            if (pieces.length > 1 || pieces[0].start !== span.start || pieces[0].end !== span.end)
                trimmed++;
            for (const piece of pieces) {
                const block = { ...original, id: makeId(), start: piece.start, duration: piece.end - piece.start };
                inserted[date].push(block);
                working = applyOps(working, [{ type: 'putBlock', date, block }]);
                added++;
            }
        }
    }
    const ops = mode === 'replace'
        ? dates.map((date) => ({ type: 'setDay', date, blocks: inserted[date] }))
        : dates.flatMap((date) => inserted[date].map((block) => ({ type: 'putBlock', date, block })));
    return { ops, added, trimmed, skipped };
};
