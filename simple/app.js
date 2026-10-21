(() => {
  /* ─── Warsaw time ───────────────────────────────────── */
  function warsaw() {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Warsaw', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(new Date());
    const get = t => parts.find(p => p.type === t).value;
    return {
      dow: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday')),
      min: +get('hour') * 60 + +get('minute'),
    };
  }

  /* ─── Open now + today's hours ──────────────────────── */
  // day index: 0 = Sunday … 6 = Saturday; [open, close] in minutes
  const HOURS = { 0: [600, 1320], 1: [900, 1350], 2: [480, 1350], 3: [480, 1350], 4: [480, 1350], 5: [480, 1350], 6: [600, 1320] };
  const hhmm = m => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;

  function updateStatus() {
    const { dow, min } = warsaw();
    const [open, close] = HOURS[dow];
    const isOpen = min >= open && min < close;
    document.querySelector('[data-dot]').classList.toggle('is-open', isOpen);
    document.querySelector('[data-status]').textContent = isOpen
      ? `Dziś otwarte do ${hhmm(close)} · Szczecińska 17D`
      : min < open ? `Dziś otwieramy o ${hhmm(open)} · Szczecińska 17D`
        : `Jutro otwieramy o ${hhmm(HOURS[(dow + 1) % 7][0])} · Szczecińska 17D`;
    document.querySelectorAll('[data-hours] li').forEach(li =>
      li.classList.toggle('is-today', li.dataset.days.split(',').map(Number).includes(dow)));

    // next "Zacznij od ZERwA": Wednesday 19:00, Saturday 15:00
    const INTRO = { 3: 19, 6: 15 };
    for (let off = 0; off < 8; off++) {
      const d = (dow + off) % 7;
      if (!(d in INTRO) || (off === 0 && INTRO[d] * 60 <= min)) continue;
      const day = off === 0 ? 'dziś' : off === 1 ? 'jutro' : ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota'][d];
      document.querySelector('[data-next]').textContent = `${day}, ${INTRO[d]}:00`;
      break;
    }
  }
  updateStatus();
  setInterval(updateStatus, 60_000);

  /* ─── Mobile menu ───────────────────────────────────── */
  const header = document.getElementById('header');
  const toggle = header.querySelector('.menu-toggle');
  const setMenu = open => {
    header.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', open);
    toggle.textContent = open ? 'Zamknij' : 'Menu';
  };
  toggle.addEventListener('click', () => setMenu(!header.classList.contains('is-open')));
  header.querySelectorAll('.menu a').forEach(a => a.addEventListener('click', () => setMenu(false)));

  /* ─── Pass calculator ───────────────────────────────── */
  const form = document.querySelector('[data-calc]');
  const result = document.querySelector('[data-result]');
  const zl = n => `${Math.round(n).toLocaleString('pl-PL')} zł`;

  function calculate() {
    const n = +form.n.value;
    const ulga = form.status.value === 'ulga';
    const when = form.when.value;
    const single = when === 'morning' ? 30 : when === 'weekend' ? 45 : ulga ? 38 : 45;
    const pass = ulga ? 240 : 320;
    const visits = n * 2;                       // a pass is valid 60 days, so plan two months at a time

    // try every number of passes; leftover visits are paid one by one
    let best = null;
    for (let k = 0; k <= Math.ceil(visits / 8); k++) {
      const cost = k * pass + Math.max(0, visits - 8 * k) * single;
      if (!best || cost < best.cost) best = { k, rest: Math.max(0, visits - 8 * k), cost };
    }
    const monthly = best.cost / 2;
    const saving = (n * single - monthly) * 12;

    document.querySelector('[data-n]').textContent = n;
    if (!best.k) {
      result.innerHTML = `Najtaniej: <strong>pojedyncze wejścia</strong> po ${single} zł — ${zl(monthly)} miesięcznie.`;
    } else {
      const passes = best.k > 1 ? `${best.k} karnety${ulga ? ' ulgowe' : ''}` : `karnet${ulga ? ' ulgowy' : ''}`;
      const entries = best.rest === 1 ? 'pojedyncze wejście' : best.rest < 5 ? 'pojedyncze wejścia' : 'pojedynczych wejść';
      const extra = best.rest ? ` i ${best.rest} ${entries}` : '';
      result.innerHTML = `Najtaniej: <strong>${passes}${extra}</strong> na każde 60 dni — ${zl(monthly)} miesięcznie. To ${zl(saving)} rocznie mniej niż za pojedyncze wejścia.`;
    }
  }
  form.addEventListener('input', calculate);
  calculate();
})();
