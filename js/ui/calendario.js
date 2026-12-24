import { formatDate, monthGrid, parseDateKey, toDateKey } from '../dominio/time.js';
import { arrow, el } from './dom.js';

const WEEKDAYS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const MONTHS = Array.from({ length: 12 }, (_, m) => formatDate(toDateKey(2000, m, 1), { month: 'long' }));

export function monthPicker({ year, month, today, onMonth, onPick, isSelected, isDisabled, marks, onToday, onClose }) {
  const move = (delta) => {
    const next = parseDateKey(toDateKey(year, month + delta, 1));
    onMonth(next.year, next.month);
  };
  const current = parseDateKey(today);
  const years = [...new Set([year, ...Array.from({ length: 16 }, (_, i) => current.year - 5 + i)])].sort((a, b) => a - b);

  return el('div', { class: 'month' },
    el('div', { class: 'month-nav' },
      el('button', { type: 'button', class: 'icon', 'aria-label': 'Mes anterior', onclick: () => move(-1) }, arrow(-1)),
      el('select', { 'aria-label': 'Mes', value: String(month), onchange: (e) => onMonth(year, Number(e.target.value)) },
        MONTHS.map((name, i) => el('option', { value: i }, name))),
      el('select', { 'aria-label': 'Año', value: String(year), onchange: (e) => onMonth(Number(e.target.value), month) },
        years.map((y) => el('option', { value: y }, String(y)))),
      el('button', { type: 'button', class: 'icon', 'aria-label': 'Mes siguiente', onclick: () => move(1) }, arrow(1)),
      // En el calendario principal abre el día de hoy; al elegir fechas solo vuelve al mes actual.
      onToday
        ? el('button', { type: 'button', class: 'primary', onclick: onToday }, 'Hoy')
        : el('button', { type: 'button', onclick: () => onMonth(current.year, current.month) }, 'Este mes'),
      onClose && el('button', { type: 'button', class: 'icon', 'aria-label': 'Cerrar calendario', title: 'Volver al día', onclick: onClose }, '✕')),
    el('div', { class: 'grid' },
      WEEKDAYS.map((d) => el('span', { class: 'weekday' }, d)),
      monthGrid(year, month).map((date) => {
        const d = parseDateKey(date);
        const classes = ['cell', d.month !== month && 'outside', date === today && 'today', isSelected?.(date) && 'picked'];
        return el('button', {
          type: 'button',
          class: classes.filter(Boolean).join(' '),
          disabled: isDisabled?.(date) ?? false,
          'aria-pressed': isSelected ? isSelected(date) : null,
          'aria-current': date === today ? 'date' : null,
          'aria-label': formatDate(date, { day: 'numeric', month: 'long', year: 'numeric' }),
          onclick: () => onPick(date),
        }, el('span', {}, String(d.day)), marks?.(date));
      })));
}
