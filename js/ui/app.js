import { readLocal, writeLocal } from '../datos/almacen.js';
import { displayName, lookOf, setThemeColors } from '../dominio/appearance.js';
import { daySegments, dragSpan, findConflicts, findSlot, hasOverlapsOn, placedAround, resolveStart } from '../dominio/blocks.js';
import { newId } from '../dominio/ids.js';
import { addDays, formatDate, formatDuration, formatTime, minuteOfDay, parseDateKey, STEP, todayKey } from '../dominio/time.js';
import { DEFAULT_TEXT, parseSettings } from '../dominio/validate.js';
import { monthPicker } from './calendario.js';
import { blockForm, categoryManager, confirmDelete, copyDialog, settingsDialog } from './dialogos.js';
import { arrow, el, motion, stagger } from './dom.js';
import { createWheel } from './rueda.js';
import { paintTheme, themeDialog } from './temas.js';
import { resolveTheme } from '../dominio/temas.js';

const STATUS = { loading: 'Cargando…', synced: 'Sincronizado', saving: 'Guardando…', offline: 'Sin conexión', demo: 'Modo demo' };
const THEME_SLOT = 'rueda.theme';

/** Monta la aplicación en `root` y devuelve una función para desmontarla. */
export function startApp(root, { repository, onDenied }) {
  let data = null;
  let status = 'loading';
  let view = 'day';
  let date = todayKey();
  let month = parseDateKey(date);
  let selectedId = null;
  let shownToday = date;
  let toastTimer;

  const apply = (ops) => repository.apply(ops);

  const wheel = createWheel(
    () => ({
      date, days: data.days, categories: data.categories, selectedId,
      nowMinute: date === todayKey() ? minuteOfDay() : null,
    }),
    {
      select: (id) => { if (id !== selectedId) { selectedId = id; renderDay(); } },
      open: (id) => edit(id),
      change: (placed, span) => change(placed, span),
      create: (start, duration) => create(start, duration),
    },
  );

  // --- acciones ---
  const segments = () => daySegments(data.days, date);
  const find = (id) => segments().find((s) => s.block.id === id);

  function change(placed, span) {
    const target = resolveStart(date, span.start);
    const block = { ...placed.block, start: target.start, duration: span.end - span.start };
    // Los datos pueden haber cambiado durante el gesto (otro dispositivo): se vuelve a comprobar.
    if (findConflicts(data.days, target.date, block).length) {
      notify('No se ha movido: chocaría con otro bloque.');
      return renderDay();
    }
    const ops = [{ type: 'putBlock', date: target.date, block }];
    if (target.date !== placed.date) ops.unshift({ type: 'deleteBlock', date: placed.date, id: block.id });
    apply(ops);
  }
  function form(formDate, block, isNew) {
    blockForm({
      date: formDate, block, isNew, getDays: () => data.days, categories: data.categories,
      onSave: (next) => { selectedId = next.id; apply([{ type: 'putBlock', date: formDate, block: next }]); },
      onDuplicate: () => { const p = find(block.id); if (p) duplicate(p); },
      onDelete: () => { const p = find(block.id); if (p) remove(p); },
    });
  }
  function edit(id) {
    const placed = find(id);
    if (placed) form(placed.date, placed.block, false);
  }
  function create(start, duration) {
    form(date, { id: newId(), start, duration, name: '', notes: '', categoryId: null, color: null, emoji: null, textColor: null, textSize: DEFAULT_TEXT }, true);
  }
  function createFirstFree() {
    const preferred = date === todayKey() ? Math.ceil(minuteOfDay() / STEP) * STEP : 8 * 60;
    for (const duration of [60, 30, 15, 5, 1]) {
      const start = findSlot(data.days, date, duration, preferred);
      if (start !== null) return create(start, duration);
    }
    notify('El día está completo.');
  }
  function duplicate(placed) {
    const start = findSlot(data.days, date, placed.block.duration, Math.max(0, placed.end));
    if (start === null) return notify('No hay un hueco suficiente para duplicarlo en este día.');
    const block = { ...placed.block, id: newId(), start };
    selectedId = block.id;
    apply([{ type: 'putBlock', date, block }]);
    notify(`Duplicado a las ${formatTime(start)}.`);
  }
  function remove(placed) {
    confirmDelete(displayName(placed.block, data.categories), () => {
      selectedId = null;
      apply([{ type: 'deleteBlock', date: placed.date, id: placed.block.id }]);
    });
  }
  function goTo(next) {
    date = next;
    month = parseDateKey(next);
    selectedId = null;
    render();
    wheel.intro();
    animateList();
  }

  // --- estructura fija ---
  function show(name) {
    if (view === name) return;
    view = name;
    month = parseDateKey(date);
    render();
    if (name === 'day') { wheel.intro(); animateList(); }
    else motion(calendar.querySelectorAll('.cell'), { scale: [0.85, 1], delay: stagger(8), duration: 300, ease: 'outBack' });
  }
  const sync = el('span', { role: 'status' });
  const tool = (label, icon, open) => el('button', { class: 'icon', 'aria-label': label, title: label, onclick: () => data && open() }, icon);
  const title = el('button', { class: 'date-title', title: 'Abrir calendario', 'aria-haspopup': 'true', onclick: () => data && show('calendar') });
  const dateNav = el('div', { class: 'date-nav' },
    el('button', { class: 'icon', 'aria-label': 'Día anterior', onclick: () => goTo(addDays(date, -1)) }, arrow(-1)),
    el('h1', {}, title),
    el('button', { class: 'icon', 'aria-label': 'Día siguiente', onclick: () => goTo(addDays(date, 1)) }, arrow(1)));
  const list = el('ul', { class: 'blocks' });
  const notice = el('div');
  const day = el('div', { class: 'day' },
    wheel.node,
    el('section', { class: 'panel' },
      el('div', { class: 'toolbar' },
        el('button', { class: 'primary', onclick: createFirstFree }, '＋ Bloque'),
        el('button', { onclick: () => copyDialog({ source: date, getData: () => data, apply, notify }) }, 'Copiar día')),
      notice, list));
  const calendar = el('div', { class: 'calendar' });
  const banner = el('div');
  const toast = el('div', { class: 'toast', role: 'status', hidden: true });
  const loading = el('p', { class: 'loading' }, 'Cargando tus datos…');

  root.replaceChildren(el('div', { class: 'app' },
    el('header', { class: 'top' },
      el('strong', { class: 'brand' }, 'Agenda Planner'),
      dateNav,
      sync,
      el('div', { class: 'tools' },
        tool('Categorías', '🏷️', () => categoryManager({ getData: () => data, apply })),
        tool('Ajustes', '⚙️', () => settingsDialog({ getData: () => data, openThemes, offline: status === 'offline', apply, notify })))),
    banner, loading, day, calendar, toast));

  // --- pintado ---
  function notify(message) {
    toast.textContent = message;
    toast.hidden = false;
    motion(toast, { opacity: [0, 1], translateY: [20, 0], duration: 300, ease: 'outCubic' });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 5000);
  }
  // Se recuerda el último tema en el dispositivo para no parpadear al abrir.
  const cached = () => { try { return parseSettings(JSON.parse(readLocal(THEME_SLOT))); } catch { return null; } };
  const settings = () => data?.settings ?? cached();
  function applyTheme() {
    const current = resolveTheme(settings(), matchMedia('(prefers-color-scheme: dark)').matches);
    paintTheme(current);
    setThemeColors(current.adapt ? current.blocks : null);
    if (data?.settings.theme) writeLocal(THEME_SLOT, JSON.stringify(data.settings));
  }
  const openThemes = () => themeDialog({ getSettings: () => data.settings, apply });
  function animateList() {
    motion(list.children, { opacity: [0, 1], translateX: [16, 0], delay: stagger(35), duration: 350, ease: 'outCubic' });
  }

  function renderDay() {
    const label = formatDate(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    title.replaceChildren(el('span', {}, label[0].toUpperCase() + label.slice(1)), ...(date === todayKey() ? [el('em', {}, 'hoy')] : []));
    wheel.render();
    const items = segments();
    notice.replaceChildren(...[
      hasOverlapsOn(data.days, date) && el('p', { class: 'error' }, 'Hay bloques solapados (probablemente editados sin conexión en dos dispositivos). Ajusta sus horas.'),
      items.length === 0 && el('p', { class: 'muted' }, 'Sin bloques. Arrastra sobre la zona gris de la rueda o pulsa «＋ Bloque».'),
    ].filter(Boolean));
    list.replaceChildren(...items.map((s) => {
      const look = lookOf(s.block, data.categories);
      const active = s.block.id === selectedId;
      return el('li', { class: active ? 'selected' : '', style: `--tone:${look.color}` },
        el('button', {
          class: 'item',
          onclick: () => { if (active) edit(s.block.id); else { selectedId = s.block.id; renderDay(); } },
        },
          el('span', { class: 'badge' }, look.emoji || '•'),
          el('span', { class: 'grow' },
            el('strong', {}, displayName(s.block, data.categories)),
            el('small', {}, `${formatTime(s.start)}–${formatTime(s.end)} · ${formatDuration(s.end - s.start)}${s.start < 0 ? ' · viene de ayer' : ''}${s.end > 1440 ? ' · sigue mañana' : ''}`),
            s.block.notes && el('small', { class: 'notes' }, s.block.notes))),
        active && el('div', { class: 'actions' },
          el('button', { onclick: () => edit(s.block.id) }, 'Editar'),
          el('button', { onclick: () => duplicate(s) }, 'Duplicar'),
          el('button', { class: 'danger', onclick: () => remove(s) }, 'Borrar')));
    }));
  }
  function renderCalendar() {
    calendar.replaceChildren(monthPicker({
      ...month,
      today: todayKey(),
      onMonth: (year, m) => { month = { year, month: m }; renderCalendar(); },
      onPick: (picked) => { view = 'day'; goTo(picked); },
      onToday: () => { view = 'day'; goTo(todayKey()); },
      onClose: () => show('day'),
      marks: (d) => {
        const colors = daySegments(data.days, d).map((s) => lookOf(s.block, data.categories).color);
        return el('span', { class: 'dots' }, colors.slice(0, 4).map((c) => el('i', { style: `background:${c}` })), colors.length > 4 && el('b', {}, '+'));
      },
    }));
  }
  function render() {
    applyTheme();
    sync.className = `sync ${status}`;
    sync.title = STATUS[status];
    sync.replaceChildren(el('i'), el('span', {}, STATUS[status]));
    loading.hidden = data !== null;
    day.hidden = !data || view !== 'day';
    dateNav.hidden = view !== 'day';
    calendar.hidden = !data || view !== 'calendar';
    if (!data) return;
    if (view === 'day') renderDay();
    else renderCalendar();
  }

  // Teclado: flechas mueven, Mayús+flechas redimensionan, Supr borra.
  const onKey = (event) => {
    if (view !== 'day' || !selectedId || document.querySelector('dialog[open]') || event.target.closest?.('input, textarea, select')) return;
    const selected = find(selectedId);
    if (!selected) return;
    const direction = ['ArrowRight', 'ArrowDown'].includes(event.key) ? 1 : ['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : 0;
    if (event.key === 'Delete') remove(selected);
    else if (direction) {
      event.preventDefault();
      const span = dragSpan(placedAround(data.days, date, selected.block.id), selected, event.shiftKey ? 'end' : 'move', direction * STEP);
      if (span.start !== selected.start || span.end !== selected.end) change(selected, span);
    }
  };
  window.addEventListener('keydown', onKey);

  const clock = setInterval(() => {
    if (!data) return;
    // Si se estaba viendo "hoy" y pasa la medianoche, seguir en hoy.
    const now = todayKey();
    if (now !== shownToday) {
      if (date === shownToday) date = now;
      shownToday = now;
      render();
    } else if (view === 'day') wheel.render();
  }, 10_000);

  render();
  let firstData = true;
  const unsubscribe = repository.subscribe(
    (snapshot) => {
      data = snapshot.data;
      status = snapshot.status;
      render();
      if (firstData) { firstData = false; animateList(); }
    },
    (error) => {
      if (error === 'denied') onDenied?.();
      else banner.replaceChildren(el('p', { class: 'banner', role: 'alert' }, error === 'write' ? 'No se pudo guardar un cambio.' : 'No se pudieron leer los datos. Recarga la página.'));
    },
  );

  return () => {
    unsubscribe();
    clearInterval(clock);
    window.removeEventListener('keydown', onKey);
    document.querySelectorAll('dialog').forEach((d) => d.remove());
    root.replaceChildren();
  };
}
