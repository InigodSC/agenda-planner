import { initializeApp } from '../../vendor/firebase-app.js';
import {
  connectFirestoreEmulator, doc, getDocFromServer, initializeFirestore,
  persistentLocalCache, persistentMultipleTabManager,
} from '../../vendor/firebase-firestore.js';
import { FIREBASE } from '../../config.js';

// ?emulador: solo en localhost, para probar contra el emulador de Firestore.
const useEmulator = location.hostname === 'localhost' && new URLSearchParams(location.search).has('emulador');
const config = useEmulator ? { apiKey: 'demo', projectId: 'demo-planner', appId: 'demo' } : FIREBASE;

export const isConfigured = Boolean(config.apiKey && config.projectId && config.appId);

let instance = null;
export const getDb = () => {
  if (!instance) {
    instance = initializeFirestore(initializeApp(config), {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    });
    if (useEmulator) connectFirestoreEmulator(instance, '127.0.0.1', 8080);
  }
  return instance;
};

/** Solo lee: confirma con el servidor que las reglas aceptan la clave. */
export const checkKey = async (key) => {
  try {
    await getDocFromServer(doc(getDb(), 'planners', key, 'settings', 'app'));
    return 'ok';
  } catch (error) {
    return error.code === 'permission-denied' ? 'denied' : 'offline';
  }
};
