let cfg;
try { cfg = (await import('../config.js')).default; }
catch { cfg = (await import('../config.example.js')).default; }
export const config = Object.freeze({ ...cfg });
