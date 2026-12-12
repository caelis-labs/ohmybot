const desk = document.querySelector<HTMLElement>('[data-workbench]')!;
const pane = desk.querySelector<HTMLElement>('.workspace')!;
const toggle = desk.querySelector<HTMLButtonElement>('.split-toggle')!;
const form = desk.querySelector<HTMLFormElement>('form')!;
const title = form.querySelector<HTMLInputElement>('[name=show]')!;
const studio = desk.querySelector<HTMLElement>('.studio')!;
const notebook = desk.querySelector<HTMLElement>('.notebook')!;
const delivery = desk.querySelector<HTMLElement>('.delivery')!;
const save = desk.querySelector<HTMLButtonElement>('[data-save]')!;
const artwork = desk.querySelector<HTMLImageElement>('.artwork img')!;
const lettering = desk.querySelector<HTMLElement>('.artwork span')!;
const receipt = desk.querySelector<HTMLElement>('.receipt')!;
const jobs = [...desk.querySelectorAll<HTMLButtonElement>('[data-job]')];
const links = [...document.querySelectorAll<HTMLAnchorElement>('[data-jump]')];
const statusText = jobs.map(job => job.querySelector('small')!.textContent!);
const deliveryTitle = delivery.querySelector('h3')!;
const pendingTitle = deliveryTitle.textContent!;
const summary = delivery.querySelector('p')!;
const pendingSummary = summary.textContent!;
const reset = document.querySelector<HTMLButtonElement>('[data-reset]')!;
const remember = form.querySelector<HTMLInputElement>('[name=remember]')!;
const preference = notebook.querySelector<HTMLElement>('[data-preference]')!;
const paletteKey = 'night-radio-palette';
let approved = false;

// Only a known palette ID can be saved. The user's title stays in the page.
function showPreference(choice?: HTMLInputElement) {
  preference.hidden = !choice;
  preference.textContent = choice ? preference.dataset.template!.replace('%', choice.nextElementSibling!.textContent!) : '';
}
function storePalette() {
  const choice = form.querySelector<HTMLInputElement>('[name=tone]:checked')!;
  try {
    if (remember.checked) localStorage.setItem(paletteKey, choice.value);
    else localStorage.removeItem(paletteKey);
    showPreference(remember.checked ? choice : undefined);
  } catch {
    remember.checked = false;
    remember.disabled = true;
    showPreference();
  }
}
try {
  const saved = localStorage.getItem(paletteKey);
  const tone = [...form.querySelectorAll<HTMLInputElement>('[name=tone]')].find(x => x.value === saved);
  if (tone) {
    remember.checked = tone.checked = true;
    showPreference(tone);
  }
} catch {
  remember.disabled = true;
}

function expand(open: boolean) {
  pane.hidden = !open;
  toggle.setAttribute('aria-expanded', String(open));
}

function inspect(index: number, focus = false) {
  expand(true);
  jobs.forEach((job,i) => job.setAttribute('aria-pressed',String(index===i)));
  pane.querySelector('strong')!.textContent = jobs[index].querySelector('[data-job-title]')!.textContent;
  pane.querySelector('[data-runtime]')!.textContent = jobs[index].dataset.runtime!;
  notebook.hidden = index !== 0;
  studio.hidden = index === 0;
  form.hidden = index !== 1;
  delivery.hidden = index !== 2;
  if (focus) pane.focus({preventScroll:true});
  if (focus && (matchMedia('(max-width: 850px)').matches || pane.getBoundingClientRect().bottom > innerHeight))
    pane.scrollIntoView({block:'nearest'});
}

function updateJob(index: number, state: string, text: string) {
  for (const item of [jobs[index],links[index]]) {
    item.querySelector<HTMLElement>('.status-orb')!.dataset.status = state;
  }
  jobs[index].querySelector('small')!.textContent = text;
}

function render() {
  const choice = form.querySelector<HTMLInputElement>('[name=tone]:checked')!;
  const tone = choice.nextElementSibling!.textContent!;
  const src = `/coast-cover-${choice.value}.svg`;
  if (artwork.getAttribute('src') !== src) artwork.src = src;
  const name = title.value.trim();
  lettering.textContent = name;
  lettering.classList.toggle('day', choice.value === 'dawn');
  lettering.style.fontSize = `${Math.min(10, 82 / Math.max(1, Array.from(name).length))}cqw`;
  deliveryTitle.textContent = approved ? name : pendingTitle;
  summary.textContent = approved ? `${tone} · 1200 × 1200 PNG` : pendingSummary;
  save.hidden = !approved;
  receipt.textContent = approved ? receipt.dataset.template!.replace('%',tone) : '';
  updateJob(1, approved ? 'done' : 'active', approved ? desk.dataset.done! : statusText[1]);
  updateJob(2, approved ? 'ready' : 'waiting', approved ? desk.dataset.ready! : statusText[2]);
}

toggle.addEventListener('click', () => expand(Boolean(pane.hidden)));
links.forEach((a,i) => a.addEventListener('click', event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  inspect(i);
  if (matchMedia('(max-width: 850px)').matches) {
    event.preventDefault();
    pane.focus({preventScroll:true});
    pane.scrollIntoView({block:'start'});
  }
}));
jobs.forEach((job,i) => job.addEventListener('click', () => inspect(i,true)));
desk.querySelectorAll('[data-next]').forEach(button => button.addEventListener('click', () => inspect(1,true)));
form.addEventListener('input', () => { approved = false; render(); });
form.addEventListener('submit', event => {
  event.preventDefault();
  storePalette();
  approved = true;
  render();
  inspect(2,true);
});
reset.addEventListener('click', () => {
  form.reset();
  storePalette();
  approved = false;
  render();
  inspect(1);
});
render();

save.addEventListener('click', async () => {
  if (!approved || save.disabled) return;
  save.disabled = true;
  try {
    await Promise.all([artwork.decode(), document.fonts.ready]);
    if (!approved) return;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1200;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(artwork,0,0,1200,1200);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = getComputedStyle(lettering).color;
    ctx.shadowColor = '#10143288';
    ctx.shadowBlur = lettering.classList.contains('day') ? 0 : 18;
    const size = 12 * parseFloat(lettering.style.fontSize);
    ctx.font = `700 ${size}px "Manrope Variable", sans-serif`;
    ctx.fillText(lettering.textContent!,600,256,1080);
    const link = document.createElement('a');
    link.download = 'night-radio.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
    updateJob(2,'done',desk.dataset.done!);
  } catch {
    summary.textContent = desk.dataset.retry!;
  } finally {
    save.disabled = false;
  }
});
