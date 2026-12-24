import { THEMES, themeId } from './temas.js';
const COLOR_NAMES = Object.keys(THEMES[0].colors);
import { DAY } from './time.js';
export const MAX_NAME = 80;
export const MAX_NOTES = 2000;
export const MAX_EMOJI = 16;
export const MIN_TEXT = 10;
export const MAX_TEXT = 24;
export const DEFAULT_TEXT = 13;
const isObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
const isInt = (v, min, max) => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
const isColor = (v) => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v);
const isText = (v, max) => typeof v === 'string' && v.length <= max;
export const isId = (v) => typeof v === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(v) && !/^__.*__$/.test(v);
/** Devuelve un bloque limpio o null si los datos no son válidos. */
export const parseBlock = (raw) => {
    if (!isObject(raw))
        return null;
    const { id, start, duration, name, notes = '', categoryId = null, color = null, emoji = null, textColor = null } = raw;
    const textSize = raw.textSize ?? DEFAULT_TEXT;
    if (!isId(id) || !isInt(start, 0, DAY - 1) || !isInt(duration, 1, DAY))
        return null;
    if (!isText(name, MAX_NAME) || !isText(notes, MAX_NOTES) || !isInt(textSize, MIN_TEXT, MAX_TEXT))
        return null;
    if (categoryId !== null && !isId(categoryId))
        return null;
    if (color !== null && !isColor(color))
        return null;
    if (textColor !== null && !isColor(textColor))
        return null;
    if (emoji !== null && !isText(emoji, MAX_EMOJI))
        return null;
    return { id, start, duration, name, notes, categoryId, color, emoji, textColor, textSize };
};
export const parseCategory = (raw) => {
    if (!isObject(raw))
        return null;
    const { id, name, color, emoji = '' } = raw;
    if (!isId(id) || !isText(name, MAX_NAME) || !isColor(color) || !isText(emoji, MAX_EMOJI))
        return null;
    return { id, name, color, emoji };
};
export const parseSettings = (raw) => {
    const settings = { theme: isObject(raw) ? themeId(raw.theme) : null };
    if (!isObject(raw)) return settings;
    const colors = Object.entries(isObject(raw.colors) ? raw.colors : {})
        .filter(([name, value]) => COLOR_NAMES.includes(name) && isColor(value));
    if (colors.length) settings.colors = Object.fromEntries(colors);
    if (raw.adapt === false) settings.adapt = false;
    return settings;
};
export { isObject };
