/** Mini banco de pruebas: lo justo para ejecutar los tests en el navegador sin instalar nada. */
export const results = [];
const groups = [];
const hooks = [];
export const describe = (name, fn) => { groups.push(name); fn(); groups.pop(); };
export const it = (name, fn) => {
  const title = [...groups, name].join(' › ');
  try { fn(); results.push({ title, ok: true }); }
  catch (error) { results.push({ title, ok: false, error: error.message }); }
};
it.each = (rows) => (name, fn) => rows.forEach((row) => it(name.replace('%s', row[0]), () => fn(...row)));

const same = (a, b) => {
  if (Object.is(a, b)) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((k) => same(a[k], b[k]));
};
const matches = (a, b) => (b && typeof b === 'object' ? Object.keys(b).every((k) => matches(a?.[k], b[k])) : Object.is(a, b));

export const expect = (actual) => {
  const check = (ok, what, expected) => {
    if (!ok) throw new Error(`esperaba ${what} ${JSON.stringify(expected) ?? ''}, obtuve ${JSON.stringify(actual)}`);
  };
  return {
    toBe: (e) => check(Object.is(actual, e), 'exactamente', e),
    toEqual: (e) => check(same(actual, e), 'igual a', e),
    toMatchObject: (e) => check(matches(actual, e), 'que contenga', e),
    toHaveLength: (n) => check(actual?.length === n, 'longitud', n),
    toBeNull: () => check(actual === null, 'null'),
    toBeUndefined: () => check(actual === undefined, 'undefined'),
    toBeGreaterThanOrEqual: (n) => check(actual >= n, '>=', n),
    toBeLessThanOrEqual: (n) => check(actual <= n, '<=', n),
  };
};
