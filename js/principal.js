import { readLocal, writeLocal } from './datos/almacen.js';
import { createDemoRepository } from './datos/demo.js';
import { checkKey, getDb, isConfigured } from './datos/firebase.js';
import { createFirestoreRepository } from './datos/firestore.js';
import { isValidKey, keyFromHash, keyFromText } from './dominio/key.js';
import { startApp } from './ui/app.js';
import { el } from './ui/dom.js';

const KEY_SLOT = 'rueda.key';
const root = document.getElementById('app');
const demo = new URLSearchParams(location.search).has('demo');
let openKey = null;
let stop = null;
let attempt = 0;

const TEXT = {
  checking: ['Comprobando la clave…', 'Un momento.'],
  missing: ['Falta la clave', 'Abre el enlace que termina en #k=TU_CLAVE o pégalo aquí.'],
  invalid: ['Clave no válida', 'La base de datos no acepta esta clave. No se ha guardado nada.'],
  offline: ['Sin conexión', 'La primera vez en este dispositivo hace falta conexión para verificar la clave.'],
  unconfigured: ['Falta configurar Firebase', 'Rellena config.js (ver README) o prueba la demo.'],
};

function showMessage(state) {
  stop?.();
  stop = openKey = null;
  const [title, detail] = TEXT[state];
  const input = el('input', { type: 'password', placeholder: 'Clave o enlace', 'aria-label': 'Clave o enlace' });
  const error = el('p', { class: 'error' });
  const submit = (event) => {
    event.preventDefault();
    const key = keyFromText(input.value);
    if (!key) error.textContent = 'Eso no es una clave ni un enlace con clave (mínimo 32 caracteres).';
    else if (location.hash === `#k=${key}`) resolve();
    else location.hash = `k=${key}`;
  };
  root.replaceChildren(el('main', { class: 'gate' },
    el('h1', {}, title),
    el('p', {}, detail),
    (state === 'missing' || state === 'invalid') &&
      el('form', { onsubmit: submit }, input, el('button', { class: 'primary' }, 'Abrir'), error),
    state === 'offline' && el('button', { onclick: resolve }, 'Reintentar'),
    el('a', { class: 'button', href: '?demo' }, 'Ver la demo'),
  ));
}

function open(key) {
  if (openKey === key) return;
  stop?.();
  openKey = key;
  stop = startApp(root, {
    repository: createFirestoreRepository(getDb(), key),
    onDenied() {
      if (readLocal(KEY_SLOT) === key) writeLocal(KEY_SLOT, null);
      showMessage('invalid');
    },
  });
}

/** Hasta que la clave está verificada no existe ninguna vía de escritura. */
async function resolve() {
  const current = ++attempt;
  if (!isConfigured) return showMessage('unconfigured');
  const stored = readLocal(KEY_SLOT);
  const key = keyFromHash(location.hash) ?? stored;
  if (key === null) return showMessage('missing');
  if (!isValidKey(key)) return showMessage('invalid');
  if (key === stored) return open(key); // ya verificada: abre sin conexión
  showMessage('checking');
  const result = await checkKey(key);
  if (current !== attempt) return;
  if (result !== 'ok') return showMessage(result === 'denied' ? 'invalid' : 'offline');
  writeLocal(KEY_SLOT, key);
  open(key);
}

if (demo) {
  startApp(root, { repository: createDemoRepository() });
} else {
  window.addEventListener('hashchange', resolve);
  window.addEventListener('online', resolve);
  resolve();
}
navigator.serviceWorker?.register('./sw.js').catch(() => {});
