export const DAY = 1440;
export const STEP = 5;
const pad = (n) => String(n).padStart(2, '0');
export const toDateKey = (year, month, day) => {
    const d = new Date(Date.UTC(year, month, day));
    return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
};
export const parseDateKey = (key) => {
    const [y, m, d] = key.split('-').map(Number);
    return { year: y, month: m - 1, day: d };
};
export const isDateKey = (value) => {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value))
        return false;
    const { year, month, day } = parseDateKey(value);
    return year >= 1900 && year <= 2200 && toDateKey(year, month, day) === value;
};
export const addDays = (key, amount) => {
    const { year, month, day } = parseDateKey(key);
    return toDateKey(year, month, day + amount);
};
/** Fecha local del dispositivo. */
export const todayKey = (now = new Date()) => toDateKey(now.getFullYear(), now.getMonth(), now.getDate());
export const minuteOfDay = (now = new Date()) => now.getHours() * 60 + now.getMinutes();
export const mod = (value, n = DAY) => ((value % n) + n) % n;
export const formatTime = (minute) => {
    const m = mod(minute);
    return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
};
export const parseTime = (text) => {
    const match = /^(\d{1,2}):(\d{2})/.exec(text);
    if (!match)
        return null;
    const h = Number(match[1]);
    const m = Number(match[2]);
    return h < 24 && m < 60 ? h * 60 + m : null;
};
export const formatDuration = (minutes) => {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    if (h === 0)
        return `${m} min`;
    return m === 0 ? `${h} h` : `${h} h ${m} min`;
};
/** Cuadrícula de 6 semanas (lunes a domingo) del mes indicado. */
export const monthGrid = (year, month) => {
    const weekday = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
    return Array.from({ length: 42 }, (_, i) => toDateKey(year, month, 1 - weekday + i));
};
export const formatDate = (key, options) => {
    const { year, month, day } = parseDateKey(key);
    return new Intl.DateTimeFormat('es-ES', { ...options, timeZone: 'UTC' }).format(Date.UTC(year, month, day));
};
