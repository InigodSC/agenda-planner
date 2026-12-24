import { collection, deleteField, doc, FieldPath, onSnapshot, waitForPendingWrites, writeBatch, } from '../../vendor/firebase-firestore.js';
import { isDateKey } from '../dominio/time.js';
import { emptyData } from '../dominio/types.js';
import { isObject, parseBlock, parseCategory, parseSettings } from '../dominio/validate.js';
const BATCH_SIZE = 400;
/** Tiempo máximo esperando al servidor antes de dar por buena la caché local. */
const CACHE_GRACE_MS = 4000;
const readDays = (snapshot) => {
    const days = {};
    snapshot.forEach((document) => {
        const blocks = document.data().blocks;
        if (!isDateKey(document.id) || !isObject(blocks))
            return;
        const valid = Object.values(blocks)
            .map(parseBlock)
            .filter((b) => b !== null);
        days[document.id] = Object.fromEntries(valid.map((b) => [b.id, b]));
    });
    return days;
};
export const createFirestoreRepository = (db, key) => {
    const root = ['planners', key];
    const dayRef = (date) => doc(db, ...root, 'days', date);
    const categoryRef = (id) => doc(db, ...root, 'categories', id);
    const settingsRef = doc(db, ...root, 'settings', 'app');
    let inFlight = 0;
    let emit = () => { };
    let report = () => { };
    const track = (promise) => {
        inFlight++;
        emit();
        promise
            .catch((error) => report(error.code === 'permission-denied' ? 'denied' : 'write'))
            .finally(() => {
            inFlight--;
            emit();
        });
    };
    const add = (batch, op) => {
        switch (op.type) {
            case 'putBlock':
                batch.set(dayRef(op.date), { blocks: { [op.block.id]: op.block } }, { mergeFields: [new FieldPath('blocks', op.block.id)] });
                break;
            case 'deleteBlock':
                batch.set(dayRef(op.date), { blocks: { [op.id]: deleteField() } }, { mergeFields: [new FieldPath('blocks', op.id)] });
                break;
            case 'setDay':
                batch.set(dayRef(op.date), { blocks: Object.fromEntries(op.blocks.map((b) => [b.id, b])) });
                break;
            case 'deleteDay':
                batch.delete(dayRef(op.date));
                break;
            case 'putCategory':
                batch.set(categoryRef(op.category.id), { ...op.category });
                break;
            case 'deleteCategory':
                batch.delete(categoryRef(op.id));
                break;
            case 'putSettings':
                batch.set(settingsRef, { ...op.settings });
                break;
        }
    };
    return {
        subscribe(onData, onError) {
            const data = emptyData();
            const received = new Map(); // nombre -> viene solo de caché
            let graceOver = false;
            let ready = false;
            const publish = () => {
                if (received.size < 3)
                    return;
                const fromCache = [...received.values()].some(Boolean);
                const offline = !navigator.onLine;
                ready ||= !fromCache || offline || graceOver;
                if (!ready)
                    return;
                const status = offline || fromCache ? 'offline' : inFlight > 0 ? 'saving' : 'synced';
                onData({ data: { ...data }, status });
            };
            emit = publish;
            report = onError;
            const fail = (error) => onError(error.code === 'permission-denied' ? 'denied' : 'read');
            const options = { includeMetadataChanges: true };
            const unsubscribers = [
                onSnapshot(collection(db, ...root, 'days'), options, (snap) => {
                    data.days = readDays(snap);
                    received.set('days', snap.metadata.fromCache);
                    publish();
                }, fail),
                onSnapshot(collection(db, ...root, 'categories'), options, (snap) => {
                    data.categories = {};
                    snap.forEach((d) => {
                        const category = parseCategory({ ...d.data(), id: d.id });
                        if (category)
                            data.categories[category.id] = category;
                    });
                    received.set('categories', snap.metadata.fromCache);
                    publish();
                }, fail),
                onSnapshot(settingsRef, options, (snap) => {
                    data.settings = parseSettings(snap.data());
                    received.set('settings', snap.metadata.fromCache);
                    publish();
                }, fail),
            ];
            const timer = setTimeout(() => {
                graceOver = true;
                publish();
            }, CACHE_GRACE_MS);
            window.addEventListener('online', publish);
            window.addEventListener('offline', publish);
            // Escrituras que quedaron en cola en una sesión anterior.
            track(waitForPendingWrites(db));
            return () => {
                clearTimeout(timer);
                window.removeEventListener('online', publish);
                window.removeEventListener('offline', publish);
                unsubscribers.forEach((u) => u());
                emit = () => { };
            };
        },
        apply(ops) {
            for (let i = 0; i < ops.length; i += BATCH_SIZE) {
                const batch = writeBatch(db);
                ops.slice(i, i + BATCH_SIZE).forEach((op) => add(batch, op));
                track(batch.commit());
            }
        },
    };
};
