import { applyOps } from '../dominio/ops.js';
import { addDays, todayKey } from '../dominio/time.js';
import { emptyData } from '../dominio/types.js';
import { readLocal, writeLocal } from './almacen.js';

const SLOT = 'rueda.demo.2';

const sample = () => {
  const categories = [
    { id: 'descanso', name: 'Descanso', color: '#8e4ec6', emoji: '😴' },
    { id: 'trabajo', name: 'Trabajo', color: '#0090ff', emoji: '💻' },
    { id: 'comida', name: 'Comidas', color: '#f5b301', emoji: '🍽️' },
    { id: 'salud', name: 'Deporte', color: '#12a594', emoji: '🏃' },
    { id: 'ocio', name: 'Ocio', color: '#e5484d', emoji: '🎮' },
  ];
  const b = (id, from, minutes, name, categoryId, extra = {}) => ({
    id, start: from, duration: minutes, name, categoryId, notes: '', color: null, emoji: null, textColor: null, textSize: 13, ...extra,
  });
  const day = (p) => [
    b(`${p}1`, 420, 30, 'Desayuno', 'comida', { emoji: '☕' }),
    b(`${p}2`, 450, 45, 'Gimnasio', 'salud'),
    b(`${p}3`, 540, 270, 'Proyecto', 'trabajo', { notes: 'Sin reuniones por la mañana' }),
    b(`${p}4`, 810, 60, 'Comida', 'comida'),
    b(`${p}5`, 870, 15, 'Llamada', 'trabajo', { emoji: '📞' }),
    b(`${p}6`, 885, 10, 'Correo', 'trabajo', { emoji: '✉️' }),
    b(`${p}7`, 930, 180, 'Informes', 'trabajo'),
    b(`${p}8`, 1170, 90, 'Juegos', 'ocio'),
    b(`${p}9`, 1380, 480, 'Dormir', 'descanso'),
  ];
  const today = todayKey();
  return applyOps(emptyData(), [
    ...categories.map((category) => ({ type: 'putCategory', category })),
    { type: 'setDay', date: addDays(today, -1), blocks: day('a') },
    { type: 'setDay', date: today, blocks: day('b') },
    { type: 'setDay', date: addDays(today, 2), blocks: day('c').slice(0, 4) },
  ]);
};

/** Misma interfaz que el repositorio de Firestore, pero solo en este navegador. */
export const createDemoRepository = () => {
  let data;
  try { data = JSON.parse(readLocal(SLOT)); } catch { data = null; }
  data ||= sample();
  let listener = () => {};
  const emit = () => listener({ data, status: 'demo' });
  return {
    subscribe(onData) {
      listener = onData;
      emit();
      return () => { listener = () => {}; };
    },
    apply(ops) {
      data = applyOps(data, ops);
      writeLocal(SLOT, JSON.stringify(data));
      emit();
    },
  };
};
