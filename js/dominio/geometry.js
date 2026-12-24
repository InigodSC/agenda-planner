import { DAY, mod } from './time.js';
/** 0 min arriba, sentido horario. */
export const minuteToPoint = (cx, cy, radius, minute) => {
    const angle = (minute / DAY) * 2 * Math.PI;
    return { x: cx + radius * Math.sin(angle), y: cy - radius * Math.cos(angle) };
};
export const pointToMinute = (cx, cy, x, y) => mod((Math.atan2(x - cx, cy - y) / (2 * Math.PI)) * DAY);
/** Diferencia angular más corta, para acumular arrastres que cruzan las 0 h. */
export const minuteDelta = (from, to) => mod(to - from + DAY / 2) - DAY / 2;
export const sectorPath = (cx, cy, inner, outer, from, to) => {
    if (to - from >= DAY) {
        return `${sectorPath(cx, cy, inner, outer, 0, DAY / 2)} ${sectorPath(cx, cy, inner, outer, DAY / 2, DAY)}`;
    }
    const large = to - from > DAY / 2 ? 1 : 0;
    const a = minuteToPoint(cx, cy, outer, from);
    const b = minuteToPoint(cx, cy, outer, to);
    const c = minuteToPoint(cx, cy, inner, to);
    const d = minuteToPoint(cx, cy, inner, from);
    return `M${a.x} ${a.y}A${outer} ${outer} 0 ${large} 1 ${b.x} ${b.y}L${c.x} ${c.y}A${inner} ${inner} 0 ${large} 0 ${d.x} ${d.y}Z`;
};
