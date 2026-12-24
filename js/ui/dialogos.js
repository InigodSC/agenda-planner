import { contrastColor, DEFAULT_COLOR, deleteCategoryOps, displayName, PALETTE, shade } from '../dominio/appearance.js';
import { parseBackup, planImport, serializeBackup } from '../dominio/backup.js';
import { findConflicts } from '../dominio/blocks.js';
import { hasSomethingToCopy, occupiedTargets, planCopy } from '../dominio/copy.js';
import { newId } from '../dominio/ids.js';
import { DAY, formatDate, formatDuration, formatTime, mod, parseDateKey, parseTime, todayKey } from '../dominio/time.js';
import { MAX_EMOJI, MAX_NAME, MAX_NOTES, MAX_TEXT, MIN_TEXT } from '../dominio/validate.js';
import { el, openModal } from './dom.js';
import { monthPicker } from './calendario.js';

const EMOJIS = ['😴', '🍳', '💻', '📚', '🏃', '🍽️', '🚌', '🧘', '🎮', '🧹', '🛒', '☕'];

const swatches = (current, pick) => {
  const custom = el('input', { type: 'color', 'aria-label': 'Color personalizado', value: current, oninput: (e) => pick(e.target.value, false) });
  const row = el('div', { class: 'swatches' },
    PALETTE.map((color) => el('button', {
      type: 'button', style: `background:${shade(color)}`, 'data-color': color, 'aria-label': `Color ${color}`, 'aria-pressed': color === current,
      onclick: () => pick(color, true),
    })),
    custom);
  row.show = (value) => {
    custom.value = value;
    row.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.color === value));
  };
  return row;
};

const confirmDialog = (title, message, label, run) => {
  const modal = openModal(title);
  modal.set(el('p', {}, message), el('div', { class: 'actions' },
    el('span', { class: 'spacer' }),
    el('button', { onclick: modal.close }, 'Cancelar'),
    el('button', { class: 'danger', onclick: () => { modal.close(); run(); } }, label)));
};
export const confirmDelete = (name, run) => confirmDialog('Borrar bloque', `¿Borrar «${name}»?`, 'Borrar', run);

export function blockForm({ date, block: initial, isNew, getDays, categories, onSave, onDuplicate, onDelete }) {
  const block = { ...initial };
  const modal = openModal(isNew ? 'Nuevo bloque' : 'Editar bloque');
  const category = () => (block.categoryId ? categories[block.categoryId] : undefined);
  const color = () => block.color ?? category()?.color ?? DEFAULT_COLOR;

  const name = el('input', { value: block.name, maxlength: MAX_NAME, placeholder: category()?.name ?? 'Nombre' });
  const from = el('input', { type: 'time', required: '', value: formatTime(block.start), oninput: () => refresh() });
  const to = el('input', { type: 'time', required: '', value: formatTime(block.start + block.duration), oninput: () => refresh() });
  const length = el('p', { class: 'muted' });
  const error = el('p', { class: 'error', role: 'alert' });
  const colors = swatches(color(), (value) => { block.color = value; refresh(); });
  const emoji = el('input', { 'aria-label': 'Otro emoji', maxlength: MAX_EMOJI, oninput: (e) => { block.emoji = e.target.value; } });
  const textColor = el('input', { type: 'color', oninput: (e) => { block.textColor = e.target.value; } });
  const sizeText = el('span');
  const size = el('input', { type: 'range', min: MIN_TEXT, max: MAX_TEXT, value: block.textSize, oninput: (e) => { block.textSize = Number(e.target.value); refresh(); } });
  const select = el('select', {
    value: category()?.id ?? '',
    onchange: (e) => { Object.assign(block, { categoryId: e.target.value || null, color: null, emoji: null }); refresh(); },
  },
    el('option', { value: '' }, 'Sin categoría'),
    Object.values(categories).map((c) => el('option', { value: c.id }, `${c.emoji} ${c.name}`.trim())));

  const times = () => {
    const start = parseTime(from.value);
    const end = parseTime(to.value);
    return start === null || end === null ? null : { start, duration: mod(end - start) || DAY };
  };
  function refresh() {
    const t = times();
    length.textContent = t ? `Duración: ${formatDuration(t.duration)}${t.start + t.duration > DAY ? ' · termina al día siguiente' : ''}` : '';
    colors.show(color());
    emoji.value = block.emoji ?? category()?.emoji ?? '';
    textColor.value = block.textColor ?? contrastColor(shade(color()));
    sizeText.textContent = `Tamaño: ${block.textSize} px`;
    name.placeholder = category()?.name ?? 'Nombre';
  }
  const submit = (event) => {
    event.preventDefault();
    const t = times();
    if (!t) { error.textContent = 'Indica la hora de inicio y de fin.'; return; }
    const next = { ...block, name: name.value.trim(), ...t };
    const conflict = findConflicts(getDays(), date, next)[0];
    if (conflict) {
      error.textContent = `Se solapa con «${displayName(conflict.block, categories)}» (${formatTime(conflict.start)}–${formatTime(conflict.end)}).`;
      return;
    }
    modal.close();
    onSave(next);
  };
  const link = (text, run) => el('button', { type: 'button', class: 'link', onclick: () => { run(); refresh(); } }, text);

  modal.set(el('form', { onsubmit: submit },
    el('p', { class: 'muted' }, `Empieza el ${formatDate(date, { weekday: 'long', day: 'numeric', month: 'long' })}`),
    el('label', {}, 'Nombre', name),
    el('div', { class: 'row' }, el('label', {}, 'Inicio', from), el('label', {}, 'Fin', to)),
    length,
    el('label', {}, 'Categoría', select),
    el('fieldset', {}, el('legend', {}, 'Color del bloque'), colors, link('Color de la categoría o por defecto', () => { block.color = null; })),
    el('fieldset', {}, el('legend', {}, 'Emoji'),
      el('div', { class: 'emojis' }, EMOJIS.map((e) => el('button', { type: 'button', onclick: () => { block.emoji = e; refresh(); } }, e)), emoji),
      link('Quitar o usar el de la categoría', () => { block.emoji = category() ? null : ''; })),
    el('fieldset', {}, el('legend', {}, 'Texto'),
      el('div', { class: 'row' }, el('label', {}, 'Color', textColor), el('label', {}, sizeText, size)),
      link('Color de texto automático', () => { block.textColor = null; })),
    el('label', {}, 'Notas', el('textarea', { rows: 3, maxlength: MAX_NOTES, value: block.notes, oninput: (e) => { block.notes = e.target.value; } })),
    error,
    el('div', { class: 'actions' },
      !isNew && el('button', { type: 'button', class: 'danger', onclick: () => { modal.close(); onDelete(); } }, 'Borrar'),
      !isNew && el('button', { type: 'button', onclick: () => { modal.close(); onDuplicate(); } }, 'Duplicar'),
      el('span', { class: 'spacer' }),
      el('button', { type: 'button', onclick: modal.close }, 'Cancelar'),
      el('button', { class: 'primary' }, 'Guardar'))));
  refresh();
}

export function copyDialog({ source, getData, apply, notify }) {
  const modal = openModal(`Copiar el ${formatDate(source, { day: 'numeric', month: 'long' })}`);
  if (!hasSomethingToCopy(getData(), source)) {
    modal.set(el('p', {}, 'Este día no tiene bloques que empiecen en él, así que no hay nada que copiar.'));
    return;
  }
  const targets = new Set();
  let view = parseDateKey(source);
  const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;

  const run = (mode) => {
    const plan = planCopy(getData(), source, [...targets], mode, newId);
    apply(plan.ops);
    const notes = [plan.trimmed && `${plan.trimmed} recortados para no solaparse`, plan.skipped && `${plan.skipped} sin sitio`].filter(Boolean);
    notify(`${count(plan.added, 'bloque copiado', 'bloques copiados')} a ${count(targets.size, 'fecha', 'fechas')}${notes.length ? ` (${notes.join(', ')})` : ''}.`);
    modal.close();
  };
  const ask = (occupied) => modal.set(
    el('p', {}, `Ya hay bloques en: ${occupied.map((d) => formatDate(d, { day: 'numeric', month: 'short' })).join(', ')}. ¿Qué hago?`),
    el('p', { class: 'muted' }, '«Reemplazar» borra los bloques de esas fechas. «Rellenar huecos» los conserva y copia solo en el tiempo libre.'),
    el('div', { class: 'actions' },
      el('button', { class: 'danger', onclick: () => run('replace') }, 'Reemplazar'),
      el('button', { class: 'primary', onclick: () => run('fill') }, 'Rellenar huecos'),
      el('button', { onclick: modal.close }, 'Cancelar')));
  const draw = () => {
    const data = getData();
    modal.set(
      el('p', { class: 'muted' }, 'Toca las fechas de destino.'),
      monthPicker({
        ...view,
        today: todayKey(),
        onMonth: (year, month) => { view = { year, month }; draw(); },
        onPick: (date) => { if (!targets.delete(date)) targets.add(date); draw(); },
        isSelected: (d) => targets.has(d),
        isDisabled: (d) => d === source,
        marks: (d) => el('span', { class: 'dots' }, Object.keys(data.days[d] ?? {}).length > 0 && el('i')),
      }),
      el('div', { class: 'actions' },
        el('span', { class: 'spacer' }),
        el('button', { onclick: modal.close }, 'Cancelar'),
        el('button', {
          class: 'primary', disabled: targets.size === 0,
          onclick: () => {
            const occupied = occupiedTargets(getData(), source, [...targets]);
            if (occupied.length) ask(occupied);
            else run('fill');
          },
        }, `Copiar a ${targets.size}`)));
  };
  draw();
}

export function categoryManager({ getData, apply }) {
  const modal = openModal('Categorías');
  const blank = () => ({ id: newId(), name: '', emoji: '', color: PALETTE[0] });
  let draft = blank();
  const draw = () => {
    const data = getData();
    const editing = draft.id in data.categories;
    const list = Object.values(data.categories).sort((a, b) => a.name.localeCompare(b.name));
    const colors = swatches(draft.color, (value, redraw) => { draft.color = value; if (redraw) colors.show(value); });
    const save = (event) => {
      event.preventDefault();
      if (!draft.name.trim()) return;
      apply([{ type: 'putCategory', category: { ...draft, name: draft.name.trim() } }]);
      draft = blank();
      draw();
    };
    modal.set(
      list.length === 0 && el('p', { class: 'muted' }, 'Todavía no hay categorías.'),
      el('ul', { class: 'blocks' }, list.map((c) => el('li', {}, el('div', { class: 'item' },
        el('span', { class: 'dot', style: `background:${shade(c.color)}` }),
        el('span', { class: 'grow' }, `${c.emoji} ${c.name}`.trim()),
        el('button', { onclick: () => { draft = { ...c }; draw(); } }, 'Editar'),
        el('button', {
          class: 'danger',
          onclick: () => confirmDialog('Borrar categoría', `¿Borrar «${c.name}»? Sus bloques conservarán el color y el emoji.`, 'Borrar', () => {
            apply(deleteCategoryOps(getData(), c.id));
            if (draft.id === c.id) draft = blank();
            draw();
          }),
        }, 'Borrar'))))),
      el('form', { onsubmit: save },
        el('h3', {}, editing ? 'Editar categoría' : 'Nueva categoría'),
        el('div', { class: 'row' },
          el('label', {}, 'Nombre', el('input', { required: '', maxlength: MAX_NAME, value: draft.name, oninput: (e) => { draft.name = e.target.value; } })),
          el('label', { class: 'narrow' }, 'Emoji', el('input', { maxlength: MAX_EMOJI, value: draft.emoji, oninput: (e) => { draft.emoji = e.target.value; } }))),
        colors,
        el('div', { class: 'actions' },
          el('span', { class: 'spacer' }),
          editing && el('button', { type: 'button', onclick: () => { draft = blank(); draw(); } }, 'Cancelar'),
          el('button', { class: 'primary' }, editing ? 'Guardar' : 'Crear'))));
  };
  draw();
}

export function settingsDialog({ getData, openThemes, offline, apply, notify }) {
  const modal = openModal('Ajustes');
  const errors = el('ul', { class: 'error', role: 'alert' });
  const exported = el('div');
  const pending = el('div');
  const showErrors = (list) => errors.replaceChildren(...list.map((e) => el('li', {}, e)));

  const exportJson = () => {
    const text = serializeBackup(getData());
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    el('a', { href: url, download: `rueda-diaria-${todayKey()}.json` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    // En iframes (Notion) la descarga puede estar bloqueada: se ofrece también copiar.
    exported.replaceChildren(
      el('textarea', { rows: 4, readOnly: true, value: text, 'aria-label': 'JSON exportado' }),
      el('button', {
        onclick: () => navigator.clipboard.writeText(text).then(
          () => notify('JSON copiado.'),
          () => notify('No se pudo copiar. Selecciona el texto a mano.')),
      }, 'Copiar al portapapeles'));
  };

  const readFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    pending.replaceChildren();
    if (file.size > 5 * 1024 * 1024) return showErrors(['El archivo supera los 5 MB.']);
    const result = parseBackup(await file.text());
    showErrors(result.ok ? [] : result.errors);
    if (!result.ok) return;
    const backup = result.value;
    const run = (mode) => {
      const plan = planImport(getData(), backup, mode);
      if (!plan.ok) return showErrors(plan.errors);
      apply(plan.value);
      notify('Importación completada.');
      modal.close();
    };
    pending.replaceChildren(
      el('p', {}, `El archivo tiene ${Object.keys(backup.days).length} días y ${backup.categories.length} categorías.`),
      el('p', { class: 'muted' }, '«Combinar» sustituye solo las fechas incluidas. «Reemplazar todo» borra lo que no esté en el archivo.'),
      el('div', { class: 'actions' },
        el('button', { class: 'primary', onclick: () => run('merge') }, 'Combinar'),
        el('button', { class: 'danger', onclick: () => run('replace') }, 'Reemplazar todo'),
        el('button', { onclick: () => pending.replaceChildren() }, 'Cancelar')));
  };

  modal.set(
    el('h3', {}, 'Tema'),
    el('div', { class: 'actions' }, el('button', { onclick: () => { modal.close(); openThemes(); } }, '🎨 Editor de temas')),
    el('h3', {}, 'Copia de seguridad'),
    offline && el('p', { class: 'muted' }, 'Sin conexión: la exportación contiene solo lo que hay en este dispositivo.'),
    el('div', { class: 'actions' },
      el('button', { onclick: exportJson }, 'Exportar JSON'),
      el('label', { class: 'button' }, 'Importar JSON', el('input', { type: 'file', accept: 'application/json,.json', hidden: true, onchange: readFile }))),
    exported, errors, pending);
}
