/** localStorage puede fallar (iframes restringidos, modo privado): nunca es imprescindible. */
export const readLocal = (name) => {
  try { return localStorage.getItem(name); } catch { return null; }
};
export const writeLocal = (name, value) => {
  try {
    if (value === null) localStorage.removeItem(name);
    else localStorage.setItem(name, value);
  } catch { /* sin almacenamiento */ }
};
