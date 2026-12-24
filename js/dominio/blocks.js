import { addDays, DAY, mod, STEP } from './time.js';
const WINDOW = 3;
/** Parte mínima de un bloque que debe seguir visible en el día al arrastrarlo. */
const VISIBLE = STEP;
export const placedAround = (days, anchor, excludeId) => {
    const result = [];
    for (let offset = -WINDOW; offset <= WINDOW; offset++) {
        const date = addDays(anchor, offset);
        for (const block of Object.values(days[date] ?? {})) {
            if (block.id === excludeId)
                continue;
            const start = offset * DAY + block.start;
            result.push({ block, date, start, end: start + block.duration });
        }
    }
    return result.sort((a, b) => a.start - b.start || a.block.id.localeCompare(b.block.id));
};
export const overlaps = (a, b) => a.start < b.end && b.start < a.end;
/** Bloques que chocarían con `block` si empezase en `date`. */
export const findConflicts = (days, date, block) => {
    const span = { start: block.start, end: block.start + block.duration };
    return placedAround(days, date, block.id).filter((other) => overlaps(span, other));
};
/** Tramos visibles en un día, incluida la continuación del día anterior. */
export const daySegments = (days, date) => placedAround(days, date)
    .filter((p) => p.start < DAY && p.end > 0)
    .map((p) => ({ ...p, from: Math.max(0, p.start), to: Math.min(DAY, p.end) }));
export const hasOverlapsOn = (days, date) => {
    let end = 0;
    for (const s of daySegments(days, date)) {
        if (s.from < end)
            return true;
        end = Math.max(end, s.to);
    }
    return false;
};
/** Resta a `span` los intervalos ocupados y devuelve los trozos libres. */
export const subtract = (span, busy) => {
    const pieces = [];
    let cursor = span.start;
    for (const b of [...busy].sort((a, c) => a.start - c.start)) {
        if (b.end <= cursor || b.start >= span.end)
            continue;
        if (b.start > cursor)
            pieces.push({ start: cursor, end: b.start });
        cursor = Math.max(cursor, b.end);
    }
    if (cursor < span.end)
        pieces.push({ start: cursor, end: span.end });
    return pieces;
};
export const freeGaps = (days, date) => subtract({ start: 0, end: DAY }, daySegments(days, date));
/** Límites de los vecinos entre los que puede moverse un tramo. */
export const neighbourLimits = (others, span) => {
    let lo = -Infinity;
    let hi = Infinity;
    for (const o of others) {
        if (o.end <= span.start)
            lo = Math.max(lo, o.end);
        if (o.start >= span.end)
            hi = Math.min(hi, o.start);
    }
    return { lo, hi };
};
export const snap = (minute) => Math.round(minute / STEP) * STEP;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
/** Aplica el desplazamiento en pasos de 5 min; un desplazamiento mínimo no altera valores exactos. */
const shifted = (original, delta) => (Math.round(delta / STEP) === 0 ? original : snap(original + delta));
/** Nuevo tramo tras arrastrar `delta` minutos. Se detiene en el borde de los vecinos. */
export const dragSpan = (others, original, mode, delta) => {
    const { lo, hi } = neighbourLimits(others, original);
    const length = original.end - original.start;
    if (mode === 'move') {
        const min = Math.max(lo, Math.min(original.start, VISIBLE - length));
        const max = Math.min(hi - length, Math.max(original.start, DAY - VISIBLE));
        const start = clamp(shifted(original.start, delta), min, max);
        return { start, end: start + length };
    }
    if (mode === 'end') {
        const min = Math.min(original.end, Math.max(original.start + STEP, VISIBLE));
        const max = Math.min(hi, original.start + DAY);
        return { start: original.start, end: clamp(shifted(original.end, delta), min, max) };
    }
    const min = Math.max(lo, original.end - DAY);
    const max = Math.max(original.start, Math.min(original.end - STEP, DAY - VISIBLE));
    return { start: clamp(shifted(original.start, delta), min, max), end: original.end };
};
/** Convierte un inicio relativo en (día, minuto). */
export const resolveStart = (anchor, relative) => ({
    date: addDays(anchor, Math.floor(relative / DAY)),
    start: mod(relative),
});
/** Primer inicio libre del día para una duración, buscando a partir de `preferred`. */
export const findSlot = (days, date, duration, preferred = 0) => {
    const busy = placedAround(days, date);
    const candidates = [preferred, 0, ...busy.map((b) => b.end)].filter((c) => c >= 0 && c < DAY);
    const ordered = [
        ...candidates.filter((c) => c >= preferred).sort((a, b) => a - b),
        ...candidates.filter((c) => c < preferred).sort((a, b) => a - b),
    ];
    return ordered.find((start) => !busy.some((b) => overlaps({ start, end: start + duration }, b))) ?? null;
};
