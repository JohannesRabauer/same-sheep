// Best scores and settings. If storage is blocked, everything lives in memory for this visit.
const KEY = 'same-sheep-1';
let data = {};
try { data = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { data = {}; }
if (typeof data !== 'object' || Array.isArray(data)) data = {};
export const get = (k, d) => (k in data ? data[k] : d);
export function set(k, v) { data[k] = v; try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* memory only */ } }
