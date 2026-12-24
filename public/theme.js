(() => {
  const root = document.documentElement;
  root.classList.add('js');
  let theme;
  try { theme = localStorage.getItem('starlight-theme') || localStorage.getItem('caelis_theme'); } catch {}
  const dark = theme === 'dark' || (theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
  root.dataset.theme = dark ? 'dark' : 'light';
  if (window.__caelisHoliday) { window.__caelisHoliday.sync(); return; }
  const MAX = 2147483000;
  let timer = 0, active = null;
  const isChristmas = (d) => d.getMonth() === 11 && d.getDate() === 25;
  const nextBoundary = (d) => {
    const y = d.getFullYear(), m = d.getMonth(), day = d.getDate();
    return m === 11 && day === 25 ? new Date(y, 11, 26, 0, 0, 0, 0) : new Date(m === 11 && day > 25 ? y + 1 : y, 11, 25, 0, 0, 0, 0);
  };
  const clear = () => { if (timer) { clearTimeout(timer); timer = 0; } };
  const sync = () => {
    clear();
    const now = new Date(), on = isChristmas(now);
    if (on) root.dataset.holiday = 'christmas'; else delete root.dataset.holiday;
    if (active !== null && active !== on) window.dispatchEvent(new CustomEvent('caelis:holidaychange', { detail: { holiday: on ? 'christmas' : null } }));
    active = on;
    const ms = nextBoundary(now).getTime() - now.getTime();
    if (Number.isFinite(ms)) timer = setTimeout(sync, Math.min(Math.max(ms, 1), MAX));
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  for (const ev of ['focus', 'pageshow', 'online']) window.addEventListener(ev, sync);
  window.addEventListener('pagehide', clear);
  window.__caelisHoliday = { sync, isChristmas, nextBoundary };
  sync();
})();
