const KEY_PATTERN = /^[A-Za-z0-9_-]{32,128}$/;
export const isValidKey = (key) => typeof key === 'string' && KEY_PATTERN.test(key);
/** Valor de `k` en un fragmento "#k=..."; null si no viene. */
export const keyFromHash = (hash) => new URLSearchParams(hash.replace(/^#/, '')).get('k');
/** Acepta la clave sola o un enlace completo que la contenga. */
export const keyFromText = (text) => {
    const value = text.trim();
    const hashAt = value.indexOf('#');
    const key = hashAt >= 0 ? keyFromHash(value.slice(hashAt)) : value;
    return isValidKey(key) ? key : null;
};
