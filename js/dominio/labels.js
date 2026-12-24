import { DAY } from './time.js';
/** ¿Cabe una línea de texto radial dentro del sector? */
export const fitsInside = (minutes, radius, fontSize) => (minutes / DAY) * 2 * Math.PI * radius >= fontSize * 1.15;
export const truncate = (text, maxPx, fontSize) => {
    const chars = Math.floor(maxPx / (fontSize * 0.56));
    const glyphs = Array.from(text);
    if (glyphs.length <= chars)
        return text;
    return chars <= 1 ? '' : `${glyphs.slice(0, chars - 1).join('').trimEnd()}…`;
};
/**
 * Reparte etiquetas en una columna vertical sin que se pisen, lo más cerca posible
 * de su posición deseada. Las que no caben se devuelven en `hidden`.
 */
export const layoutColumn = (items, top, bottom) => {
    const sorted = [...items].sort((a, b) => a.desired - b.desired);
    const kept = [];
    const hidden = [];
    let used = 0;
    for (const item of sorted) {
        if (used + item.height <= bottom - top) {
            kept.push(item);
            used += item.height;
        }
        else
            hidden.push(item.id);
    }
    const centers = [];
    let edge = top;
    for (const item of kept) {
        const y = Math.max(item.desired, edge + item.height / 2);
        centers.push(y);
        edge = y + item.height / 2;
    }
    edge = bottom;
    for (let i = kept.length - 1; i >= 0; i--) {
        const item = kept[i];
        centers[i] = Math.min(centers[i], edge - item.height / 2);
        edge = centers[i] - item.height / 2;
    }
    return { placed: kept.map((item, i) => ({ id: item.id, y: centers[i], height: item.height })), hidden };
};
