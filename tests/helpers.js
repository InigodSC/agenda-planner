import { applyOps } from '../js/dominio/ops.js';
import { emptyData } from '../js/dominio/types.js';
export const block = (id, start, duration, extra = {}) => ({
    id, start, duration, name: id, notes: '', categoryId: null, color: null, emoji: null, textColor: null, textSize: 13, ...extra,
});
export const h = (hours, minutes = 0) => hours * 60 + minutes;
export const dataWith = (days) => applyOps(emptyData(), Object.entries(days).map(([date, blocks]) => ({ type: 'setDay', date, blocks })));
export const counter = () => {
    let n = 0;
    return () => `new${++n}`;
};
