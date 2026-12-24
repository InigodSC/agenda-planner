import { findConflicts } from './blocks.js';
import { applyOps } from './ops.js';
import { formatTime, isDateKey } from './time.js';
import { isObject, parseBlock, parseCategory, parseSettings } from './validate.js';
const FORMAT = 'rueda-diaria';
const VERSION = 1;
export const serializeBackup = (data, now = new Date()) => {
    const days = Object.fromEntries(Object.entries(data.days)
        .filter(([, blocks]) => Object.keys(blocks).length > 0)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, blocks]) => [date, Object.values(blocks).sort((a, b) => a.start - b.start)]));
    return JSON.stringify({
        format: FORMAT,
        version: VERSION,
        exportedAt: now.toISOString(),
        days,
        categories: Object.values(data.categories),
        settings: data.settings,
    }, null, 2);
};
const overlapErrors = (data, dates, ids) => {
    const errors = [];
    for (const date of dates) {
        for (const block of Object.values(data.days[date] ?? {})) {
            if (ids.has(block.id) && findConflicts(data.days, date, block).length > 0) {
                errors.push(`${date} ${formatTime(block.start)}: «${block.name}» se solapa con otro bloque.`);
            }
        }
    }
    return errors;
};
export const parseBackup = (text) => {
    const fail = (...errors) => ({ ok: false, errors });
    let raw;
    try {
        raw = JSON.parse(text);
    }
    catch {
        return fail('El archivo no es un JSON válido.');
    }
    if (!isObject(raw) || raw.format !== FORMAT)
        return fail('El archivo no es una exportación de Agenda Planner.');
    if (raw.version !== VERSION)
        return fail(`Versión de archivo no compatible: ${String(raw.version)}.`);
    if (!isObject(raw.days) || !Array.isArray(raw.categories))
        return fail('Faltan los días o las categorías.');
    const errors = [];
    const days = {};
    const ids = new Set();
    for (const [date, list] of Object.entries(raw.days)) {
        if (!isDateKey(date)) {
            errors.push(`Fecha no válida: ${date}.`);
            continue;
        }
        if (!Array.isArray(list)) {
            errors.push(`${date}: la lista de bloques no es válida.`);
            continue;
        }
        days[date] = [];
        list.forEach((item, index) => {
            const block = parseBlock(item);
            if (!block)
                errors.push(`${date}: el bloque n.º ${index + 1} no es válido.`);
            else if (ids.has(block.id))
                errors.push(`${date}: identificador repetido (${block.id}).`);
            else {
                ids.add(block.id);
                days[date].push(block);
            }
        });
    }
    const categories = [];
    raw.categories.forEach((item, index) => {
        const category = parseCategory(item);
        if (category)
            categories.push(category);
        else
            errors.push(`La categoría n.º ${index + 1} no es válida.`);
    });
    if (errors.length === 0) {
        const data = applyOps({ days: {}, categories: {}, settings: { theme: null } }, Object.entries(days).map(([date, blocks]) => ({ type: 'setDay', date, blocks })));
        errors.push(...overlapErrors(data, Object.keys(days), ids));
    }
    if (errors.length > 0)
        return fail(...errors.slice(0, 10));
    return { ok: true, value: { days, categories, settings: parseSettings(raw.settings) } };
};
/**
 * - merge: las fechas del archivo sustituyen a las mismas fechas; el resto se conserva.
 * - replace: los datos quedan exactamente como en el archivo.
 */
export const planImport = (current, backup, mode) => {
    const ops = [];
    if (mode === 'replace') {
        for (const date of Object.keys(current.days))
            if (!(date in backup.days))
                ops.push({ type: 'deleteDay', date });
        const keep = new Set(backup.categories.map((c) => c.id));
        for (const id of Object.keys(current.categories))
            if (!keep.has(id))
                ops.push({ type: 'deleteCategory', id });
    }
    for (const [date, blocks] of Object.entries(backup.days))
        ops.push({ type: 'setDay', date, blocks });
    for (const category of backup.categories)
        ops.push({ type: 'putCategory', category });
    if (backup.settings.theme)
        ops.push({ type: 'putSettings', settings: backup.settings });
    const ids = new Set(Object.values(backup.days).flatMap((blocks) => blocks.map((b) => b.id)));
    const errors = overlapErrors(applyOps(current, ops), Object.keys(backup.days), ids);
    return errors.length > 0 ? { ok: false, errors: errors.slice(0, 10) } : { ok: true, value: ops };
};
