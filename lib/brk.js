export const BRK_DEFAULT_HOURS = 12;
export const brkHours = (a) => { const h = Number(a && a.brkHours); return h > 0 ? h : BRK_DEFAULT_HOURS; };
export const isBrk = (a, now = Date.now()) => !!(a && a.breaking) && now - (a.publishedAt || 0) < brkHours(a) * 3600000;
