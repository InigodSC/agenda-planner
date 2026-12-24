import { displayName, lookOf } from '../dominio/appearance.js';
import { daySegments, dragSpan, freeGaps, placedAround, snap } from '../dominio/blocks.js';
import { minuteDelta, minuteToPoint, pointToMinute, sectorPath } from '../dominio/geometry.js';
import { fitsInside, layoutColumn, truncate } from '../dominio/labels.js';
import { DAY, formatDate, formatDuration, formatTime } from '../dominio/time.js';
import { el, motion, stagger, svg } from './dom.js';

const DRAG_THRESHOLD = 6;

/**
 * Rueda SVG de 24 h. `getState()` devuelve { date, days, categories, nowMinute, selectedId };
 * los gestos se comunican con `actions`.
 */
export function createWheel(getState, actions) {
  const root = svg('svg', { role: 'group', 'aria-label': 'Rueda de 24 horas' });
  const node = el('div', { class: 'wheel' }, root);
  let gesture = null;
  let preview = null; // { id, span }
  let geometry = null;

  function render() {
    const width = node.clientWidth;
    const height = node.clientHeight;
    if (!width || !height) return; // oculta o sin datos todavía
    const { date, days, categories, nowMinute, selectedId } = getState();
    const focused = root.contains(document.activeElement) ? document.activeElement.dataset.id : null;

    const segments = daySegments(days, date).map((segment) => {
      if (preview?.id !== segment.block.id) return segment;
      const { start, end } = preview.span;
      return { ...segment, start, end, from: Math.max(0, start), to: Math.min(DAY, end) };
    });
    const nameOf = (s) => `${lookOf(s.block, categories).emoji} ${displayName(s.block, categories)}`.trim();

    const cy = height / 2;
    const radiusFor = (left, right) => Math.max(40, Math.min(cy - 28, (width - 52 - left - right) / 2));
    const innerFor = (outer) => outer * (outer < 140 ? 0.4 : 0.5);
    const isSmall = (s, outer) => {
      const inner = innerFor(outer);
      const size = s.block.textSize;
      const arc = ((s.to - s.from) / DAY) * 2 * Math.PI * (inner + (outer - inner) * 0.35);
      if (!fitsInside(s.to - s.from, inner + (outer - inner) * 0.35, size)) return true;
      const nameChars = Math.min(Array.from(nameOf(s)).length, 5);
      const duration = formatDuration(s.end - s.start);
      const needed = arc >= size * 2.3 ? Math.max(nameChars, duration.length * 0.85) : nameChars + duration.length + 3;
      return needed * size * 0.56 > outer - inner - 8;
    };
    const onRight = (s) => (s.from + s.to) / 2 < DAY / 2;
    const full = radiusFor(0, 0);
    const columnWidth = Math.max(78, Math.min(150, width * 0.18));
    const calloutSize = (s) => Math.min(s.block.textSize, width < 500 ? 11.5 : 16);
    const left = segments.some((s) => !onRight(s) && isSmall(s, full)) ? columnWidth : 0;
    const right = segments.some((s) => onRight(s) && isSmall(s, full)) ? columnWidth : 0;
    const R = radiusFor(left, right);
    const r = innerFor(R);
    const cx = (width + left - right) / 2;
    geometry = { cx, cy, r, R };

    const parts = [svg('circle', { class: 'halo', cx, cy, r: R + 3 }), svg('path', { class: 'ring', d: sectorPath(cx, cy, r, R, 0, DAY) })];

    // En ruedas pequeñas el disco central apretaría el texto.
    if (r >= 70) parts.push(svg('circle', { class: 'hub', cx, cy, r: r - 10 }));

    const hourFont = Math.max(9, Math.min(12, R / 15));
    for (let hour = 0; hour < 24; hour++) {
      const major = hour % 6 === 0;
      const a = minuteToPoint(cx, cy, R - (major ? 9 : 5), hour * 60);
      const b = minuteToPoint(cx, cy, R, hour * 60);
      const t = minuteToPoint(cx, cy, R + 13, hour * 60);
      parts.push(svg('g', { class: `hour${major ? ' major' : ''}` },
        svg('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y }),
        svg('text', { x: t.x, y: t.y, 'font-size': hourFont }, String(hour))));
    }

    for (const s of segments.filter((x) => x.to > x.from)) {
      const look = lookOf(s.block, categories);
      const name = nameOf(s);
      const duration = formatDuration(s.end - s.start);
      const size = s.block.textSize;
      const middle = (s.from + s.to) / 2;
      const point = minuteToPoint(cx, cy, (r + R) / 2, middle);
      const angle = (middle / DAY) * 360;
      const group = svg('g', { class: 'slice' },
        svg('path', {
          class: `sector${s.block.id === selectedId ? ' selected' : ''}`,
          d: sectorPath(cx, cy, r, R, s.from, s.to),
          fill: look.color,
          'data-role': 'move',
          'data-id': s.block.id,
          tabindex: 0,
          role: 'button',
          'aria-label': `${name}, ${formatTime(s.start)} a ${formatTime(s.end)}, ${duration}`,
          onfocus: () => { if (getState().selectedId !== s.block.id && !gesture) actions.select(s.block.id); },
          onkeydown: (e) => { if (e.key === 'Enter') actions.open(s.block.id); },
        }, svg('title', {}, `${name} · ${formatTime(s.start)}–${formatTime(s.end)} · ${duration}`)),
      );
      if (!isSmall(s, R)) {
        const room = R - r - 8;
        const arc = ((s.to - s.from) / DAY) * 2 * Math.PI * (r + (R - r) * 0.35);
        const suffix = ` · ${duration}`;
        const label = svg('text', {
          class: 'label',
          transform: `translate(${point.x} ${point.y}) rotate(${angle < 180 ? angle - 90 : angle + 90})`,
          'font-size': size,
          fill: look.textColor,
        });
        if (arc >= size * 2.3) {
          label.append(
            svg('tspan', { x: 0, dy: '-0.55em' }, truncate(name, room, size)),
            svg('tspan', { x: 0, dy: '1.15em', 'font-size': size * 0.85 }, truncate(duration, room, size * 0.85)),
          );
        } else label.textContent = `${truncate(name, room - suffix.length * size * 0.56, size)}${truncate(suffix, room, size)}`;
        group.append(label);
      }
      parts.push(group);
    }

    // Brillo de cristal por encima de toda la corona.
    const stop = (offset, opacity) => svg('stop', { offset, 'stop-color': '#fff', 'stop-opacity': opacity });
    parts.push(
      svg('defs', {}, svg('linearGradient', { id: 'gloss', x1: 0.15, y1: 0, x2: 0.75, y2: 1 },
        stop(0, 0.55), stop(0.45, 0.04), stop(0.7, 0), stop(1, 0.22))),
      svg('path', { class: 'gloss', d: sectorPath(cx, cy, r, R, 0, DAY), fill: 'url(#gloss)' }));

    if (preview && preview.id === null && preview.span.end > preview.span.start) {
      parts.push(svg('path', { class: 'ghost', d: sectorPath(cx, cy, r, R, preview.span.start, preview.span.end) }));
    }

    // Etiquetas externas de los sectores pequeños, en dos columnas sin solapes.
    const small = segments.filter((s) => s.to > s.from && isSmall(s, R));
    for (const side of [1, -1]) {
      const members = small.filter((s) => onRight(s) === (side === 1));
      const items = members.map((s) => ({
        id: s.block.id,
        desired: minuteToPoint(cx, cy, R + 26, (s.from + s.to) / 2).y,
        height: calloutSize(s) * 2 + 6,
      }));
      const { placed, hidden } = layoutColumn(items, 4, height - 4);
      const group = svg('g', { class: 'callouts' });
      for (const { id, y } of placed) {
        const s = members.find((m) => m.block.id === id);
        const size = calloutSize(s);
        const middle = (s.from + s.to) / 2;
        const a = minuteToPoint(cx, cy, R - 2, middle);
        const b = minuteToPoint(cx, cy, R + 22, middle);
        const x = cx + side * (R + 26);
        const room = (side === 1 ? width - cx : cx) - R - 32;
        group.append(svg('g', { 'data-role': 'move', 'data-id': id },
          svg('polyline', { points: `${a.x},${a.y} ${b.x},${b.y} ${x},${y}`, stroke: lookOf(s.block, categories).color }),
          svg('text', { x: x + side * 3, y, 'font-size': size, class: side === 1 ? 'left' : 'right' },
            svg('tspan', { x: x + side * 3, dy: '-0.15em' }, truncate(nameOf(s), room, size)),
            svg('tspan', { x: x + side * 3, dy: '1.1em', class: 'muted', 'font-size': size * 0.85 }, formatDuration(s.end - s.start)))));
      }
      if (hidden.length) {
        group.append(svg('text', { class: `muted ${side === 1 ? 'right' : 'left'}`, x: side === 1 ? width - 4 : 4, y: height - 8, 'font-size': 11 }, `+${hidden.length} en la lista`));
      }
      parts.push(group);
    }

    if (nowMinute !== null) {
      const a = minuteToPoint(cx, cy, r - 4, nowMinute);
      const b = minuteToPoint(cx, cy, R + 5, nowMinute);
      parts.push(svg('g', { class: 'needle' },
        svg('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y }),
        svg('circle', { cx: b.x, cy: b.y, r: 5 })));
    }

    // Tiradores: el de inicio por dentro y el de fin por fuera, para que nunca coincidan.
    const selected = segments.find((s) => s.block.id === selectedId);
    if (selected) {
      const handles = [
        ['start', selected.start >= 0, selected.from, r, 'Cambiar inicio'],
        ['end', selected.end <= DAY, selected.to, R, 'Cambiar fin'],
      ];
      for (const [role, visible, at, radius, label] of handles) {
        if (!visible) continue;
        const p = minuteToPoint(cx, cy, radius, at);
        parts.push(svg('g', { class: 'handle', 'data-role': role, 'data-id': selected.block.id, 'aria-label': label },
          svg('circle', { class: 'hit', cx: p.x, cy: p.y, r: 20 }),
          svg('circle', { class: 'knob', cx: p.x, cy: p.y, r: 9 })));
      }
    }

    const current = nowMinute === null ? null : segments.find((s) => nowMinute >= s.from && nowMinute < s.to);
    const planned = segments.reduce((sum, s) => sum + (s.to - s.from), 0);
    let title = nowMinute === null ? formatDate(date, { day: 'numeric', month: 'short' }) : formatTime(nowMinute);
    let subtitle = nowMinute === null ? `${formatDuration(planned)} planificadas` : current ? nameOf(current) : 'Libre';
    if (preview) {
      title = formatTime(preview.span.start);
      subtitle = `${formatTime(preview.span.end)} · ${formatDuration(preview.span.end - preview.span.start)}`;
    }
    const sub = Math.max(10, Math.min(16, r * 0.15));
    parts.push(svg('g', { class: 'center' },
      svg('text', { x: cx, y: cy - r * 0.08, 'font-size': Math.max(14, r * 0.38), class: 'big' }, title),
      svg('text', { x: cx, y: cy + r * 0.3, 'font-size': sub, class: 'muted' }, truncate(subtitle, r * 1.7, sub))));

    root.setAttribute('width', width);
    root.setAttribute('height', height);
    root.replaceChildren(...parts);
    if (focused) root.querySelector(`.sector[data-id="${focused}"]`)?.focus({ preventScroll: true });
  }

  /** Entrada animada al cambiar de día o de vista. */
  function intro() {
    motion(root.querySelectorAll('.slice'), { opacity: [0, 1], delay: stagger(45), duration: 420, ease: 'outQuad' });
    motion(root.querySelectorAll('.callouts, .needle'), { opacity: [0, 1], delay: 250, duration: 400, ease: 'linear' });
    // Sin giro: desplazaría las horas si se empieza a arrastrar durante la animación.
    motion(node, { scale: [0.94, 1], duration: 450, ease: 'outExpo' });
  }

  const local = (event) => {
    const box = root.getBoundingClientRect();
    // Se corrige la escala por si la animación de entrada aún no ha terminado.
    const scale = root.clientWidth || Number(root.getAttribute('width'));
    const k = box.width ? scale / box.width : 1;
    return { x: (event.clientX - box.left) * k, y: (event.clientY - box.top) * k };
  };

  root.addEventListener('pointerdown', (event) => {
    if (gesture || event.button !== 0 || !geometry) return;
    const { date, days, selectedId } = getState();
    const { cx, cy, r, R } = geometry;
    const { x, y } = local(event);
    const minute = pointToMinute(cx, cy, x, y);
    const target = event.target.closest('[data-role]');
    let drag;
    let span;
    if (target) {
      const placed = daySegments(days, date).find((s) => s.block.id === target.dataset.id);
      if (!placed) return;
      drag = { kind: 'block', mode: target.dataset.role, placed, others: placedAround(days, date, placed.block.id) };
      span = { start: placed.start, end: placed.end };
    } else {
      const distance = Math.hypot(x - cx, y - cy);
      const gap = freeGaps(days, date).find((g) => minute >= g.start && minute < g.end);
      if (distance < r - 6 || distance > R + 6 || !gap) return actions.select(null);
      const anchor = Math.max(gap.start, Math.min(gap.end - 1, snap(minute)));
      drag = { kind: 'create', anchor, gap };
      span = { start: anchor, end: anchor };
    }
    root.setPointerCapture(event.pointerId);
    const wasSelected = drag.kind === 'block' && drag.placed.block.id === selectedId;
    gesture = { drag, pointerId: event.pointerId, x, y, last: minute, delta: 0, moved: false, span, wasSelected };
    event.preventDefault();
  });

  root.addEventListener('pointermove', (event) => {
    const g = gesture;
    if (!g || g.pointerId !== event.pointerId) return;
    const { x, y } = local(event);
    const minute = pointToMinute(geometry.cx, geometry.cy, x, y);
    g.delta += minuteDelta(g.last, minute);
    g.last = minute;
    if (!g.moved && Math.hypot(x - g.x, y - g.y) < DRAG_THRESHOLD) return;
    g.moved = true;
    if (g.drag.kind === 'block') {
      g.span = dragSpan(g.drag.others, g.drag.placed, g.drag.mode, g.delta);
      preview = { id: g.drag.placed.block.id, span: g.span };
    } else {
      const { anchor, gap } = g.drag;
      const to = Math.max(gap.start, Math.min(gap.end, snap(anchor + g.delta)));
      g.span = { start: Math.min(anchor, to), end: Math.max(anchor, to) };
      preview = { id: null, span: g.span };
    }
    render();
  });

  const finish = (event, commit) => {
    const g = gesture;
    if (!g || g.pointerId !== event.pointerId) return;
    gesture = null;
    preview = null;
    render();
    if (!commit) return;
    const { drag, span, moved } = g;
    if (drag.kind === 'block') {
      const id = drag.placed.block.id;
      if (moved) {
        actions.select(id);
        if (span.start !== drag.placed.start || span.end !== drag.placed.end) actions.change(drag.placed, span);
      } else if (g.wasSelected) actions.open(id);
      else actions.select(id);
    } else {
      const length = span.end - span.start;
      if (moved && length > 0) actions.create(span.start, length);
      else actions.create(drag.anchor, Math.min(60, drag.gap.end - drag.anchor));
    }
  };
  root.addEventListener('pointerup', (e) => finish(e, true));
  root.addEventListener('pointercancel', (e) => finish(e, false));

  // El tamaño inicial llega con el primer aviso: ahí se hace la animación de entrada.
  let first = true;
  new ResizeObserver(() => {
    render();
    if (first && root.childNodes.length) { first = false; intro(); }
  }).observe(node);

  return { node, render, intro };
}
