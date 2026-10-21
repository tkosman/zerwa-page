(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const pad = n => String(n).padStart(2, '0');
  const zl = n => `${Math.round(n).toLocaleString('pl-PL')} zł`;
  const formValues = form => Object.fromEntries(new FormData(form));

  /* ─── Prices (zerwa.pl/cennik, X 2026) ──────────────── */
  const PRICE = {
    normal: 45, morning: 30, ulga: 38, family: 70,
    pass: { normal: 320, ulga: 240 },          // 8 entries, valid 60 days
    shoes: 15, set: 23,
    instructor: 130, instructorNext: 30,       // climbing with an instructor, 1 h
    belay: 80, belayNext: 60,                  // top-rope belay course
  };

  /* ─── Warsaw wall-clock time ────────────────────────── */
  function warsaw(date = new Date()) {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Warsaw', year: 'numeric', month: '2-digit', day: '2-digit',
      weekday: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
    }).formatToParts(date);
    const get = t => parts.find(p => p.type === t).value;
    const num = t => +get(t);
    return {
      y: num('year'), m: num('month'), d: num('day'),
      dow: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday')),
      sec: num('hour') * 3600 + num('minute') * 60 + num('second'),
    };
  }
  const DAY = ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota'];

  /* ─── Next "Zacznij od ZERwA": Wed 19:00, Sat 15:00 ─── */
  const INTRO = { 3: 19, 6: 15 };
  function nextIntro() {
    const now = warsaw();
    for (let off = 0; off < 8; off++) {
      const dow = (now.dow + off) % 7;
      if (!(dow in INTRO)) continue;
      const t = INTRO[dow] * 3600;
      if (off === 0 && t <= now.sec) continue;
      const date = new Date(Date.UTC(now.y, now.m - 1, now.d + off));
      return { off, dow, hour: INTRO[dow], date, inSec: off * 86400 + t - now.sec };
    }
  }
  const introLabel = n => {
    const when = n.off === 0 ? 'Dziś' : n.off === 1 ? 'Jutro' : DAY[n.dow][0].toUpperCase() + DAY[n.dow].slice(1);
    return `${when}, ${pad(n.date.getUTCDate())}.${pad(n.date.getUTCMonth() + 1)} · ${n.hour}:00`;
  };

  const nextWhen = document.querySelector('[data-next-when]');
  const nextCount = document.querySelector('[data-next-count]');
  const liveIntro = document.querySelector('[data-live-intro]');
  function tickIntro() {
    const n = nextIntro();
    nextWhen.textContent = introLabel(n);
    liveIntro.textContent = `${n.off === 0 ? 'dziś' : n.off === 1 ? 'jutro' : DAY[n.dow]} ${n.hour}:00`;
    const s = n.inSec;
    const d = Math.floor(s / 86400);
    nextCount.textContent = `za ${d ? `${d} d ` : ''}${pad(Math.floor(s % 86400 / 3600))}:${pad(Math.floor(s % 3600 / 60))}:${pad(s % 60)}`;
  }
  tickIntro();
  setInterval(tickIntro, 1000);

  /* ─── Rezerwa Mocy: days to go ──────────────────────── */
  const now = warsaw();
  const daysTo = Math.round((Date.UTC(2026, 11, 11) - Date.UTC(now.y, now.m - 1, now.d)) / 86400000);
  const rDays = document.querySelector('[data-rezerwa-days]');
  const rUnit = document.querySelector('[data-rezerwa-unit]');
  if (daysTo > 0) { rDays.textContent = daysTo; rUnit.textContent = daysTo === 1 ? 'dzień do startu' : 'dni do startu'; }
  else if (daysTo >= -1) { rDays.textContent = 'Trwa!'; rUnit.textContent = ''; }
  else { rDays.textContent = 'Dziękujemy!'; rUnit.textContent = ''; }

  /* ─── Add to calendar (.ics, generated in the browser) ─ */
  function downloadIcs(name, lines) {
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//WOW Zerwa//PL', 'BEGIN:VEVENT',
      `UID:${Date.now()}@zerwa.pl`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`,
      ...lines, 'LOCATION:WOW Zerwa\\, ul. Szczecińska 17D\\, 54-517 Wrocław', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = Object.assign(document.createElement('a'), {
      href: URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })), download: `${name}.ics`,
    });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const ymd = d => `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}`;
  document.querySelectorAll('[data-ics]').forEach(btn => btn.addEventListener('click', () => {
    if (btn.dataset.ics === 'rezerwa') {
      downloadIcs('rezerwa-mocy-2026', ['DTSTART;VALUE=DATE:20261211', 'DTEND;VALUE=DATE:20261213',
        'SUMMARY:Rezerwa Mocy 2026 — 25. edycja', 'DESCRIPTION:Ostatnia edycja zawodów na WOW Zerwa.']);
    } else {
      const n = nextIntro();
      downloadIcs('zacznij-od-zerwa', [`DTSTART;TZID=Europe/Warsaw:${ymd(n.date)}T${pad(n.hour)}0000`,
        `DTEND;TZID=Europe/Warsaw:${ymd(n.date)}T${pad(n.hour + 1)}0000`, 'SUMMARY:Zacznij od ZERwA — zajęcia wprowadzające',
        'DESCRIPTION:Godzina z instruktorem w cenie wejścia. Weź wygodny strój sportowy.']);
    }
  }));

  /* ─── Altimeter: scrolling the page = climbing 13 m ─── */
  const WALL = 13;
  const rail = document.querySelector('[data-alti-rail]');
  const fill = document.querySelector('[data-alti-fill]');
  const climber = document.querySelector('[data-alti-climber]');
  const meters = document.querySelector('[data-alti-m]');
  const summit = document.querySelector('[data-summit]');
  const marks = [...document.querySelectorAll('[data-alti-mark]')];
  const alti = document.querySelector('[data-alti]');
  const contact = document.getElementById('kontakt');
  let summited = false;

  const maxScroll = () => document.documentElement.scrollHeight - innerHeight;
  function buildMarks() {
    rail.querySelectorAll('.alti__mark').forEach(m => m.remove());
    // one tick per metre
    for (let i = 0; i <= WALL; i++) {
      const t = document.createElement('span');
      t.className = `alti__mark alti__tick${i % 5 === 0 || i === WALL ? ' is-major' : ''}`;
      t.style.bottom = `${(i / WALL) * 100}%`;
      if (i % 5 === 0 || i === WALL) t.dataset.m = `${i} m`;
      rail.append(t);
    }
    // a small hold for every section — click to jump there
    marks.forEach(sec => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'alti__mark alti__hold';
      b.style.bottom = `${clamp(sec.offsetTop / maxScroll()) * 100}%`;
      b.title = sec.dataset.altiMark;
      b.setAttribute('aria-label', `Przejdź do: ${sec.dataset.altiMark}`);
      b.innerHTML = `<span>${sec.dataset.altiMark}</span>`;
      b.addEventListener('click', () => sec.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }));
      rail.append(b);
    });
  }
  function onScroll() {
    const p = clamp(scrollY / maxScroll());
    fill.style.transform = `scaleY(${p})`;
    climber.style.bottom = `${p * 100}%`;
    // switch to light colours over the teal contact section
    alti.classList.toggle('is-dark', contact.getBoundingClientRect().top < innerHeight / 2);
    meters.textContent = (p * WALL).toFixed(1).replace('.', ',');
    if (p > 0.995 && !summited) {
      summited = true;
      summit.classList.add('is-on');
      setTimeout(() => summit.classList.remove('is-on'), 5000);
    }
    if (p < 0.9) summited = false;
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { buildMarks(); onScroll(); });
  addEventListener('load', () => { buildMarks(); onScroll(); });
  buildMarks();
  onScroll();

  /* ─── Hero: draggable holds with mouse parallax ─────── */
  const holds = [...document.querySelectorAll('[data-holds] .hold')].map(el => ({ el, dx: 0, dy: 0, px: 0, py: 0, r: 0 }));
  const paint = h => { h.el.style.transform = `translate(${h.dx + h.px}px, ${h.dy + h.py}px) rotate(${h.r}deg)`; };
  holds.forEach(h => {
    h.r = Math.round(Math.random() * 60 - 30);
    paint(h);
    let start = null;
    h.el.addEventListener('pointerdown', e => {
      start = { x: e.clientX - h.dx, y: e.clientY - h.dy };
      h.el.setPointerCapture(e.pointerId);
      h.el.classList.add('is-grabbed');
      document.querySelector('[data-holds]').classList.add('is-touched');
    });
    h.el.addEventListener('pointermove', e => {
      if (!start) return;
      h.dx = e.clientX - start.x;
      h.dy = e.clientY - start.y;
      paint(h);
    });
    const drop = () => {
      if (!start) return;
      start = null;
      h.r += 15;                        // a little twist, like re-screwing the hold
      h.el.classList.remove('is-grabbed');
      paint(h);
    };
    h.el.addEventListener('pointerup', drop);
    h.el.addEventListener('pointercancel', drop);
  });
  // the hint sits under the big hold, its arrow tip touching the hold's lower-left edge
  const holdsBox = document.querySelector('[data-holds]');
  const hint = document.querySelector('[data-holds-hint]');
  function placeHint() {
    const target = holds[0]?.el;
    if (!target || !hint) return;
    const cs = getComputedStyle(target);
    const x = parseFloat(cs.left), y = parseFloat(cs.top), size = parseFloat(cs.width);
    hint.style.left = `${x + size * 0.2 - hint.offsetWidth}px`;
    hint.style.top = `${y + size * 0.92}px`;
    hint.classList.add('is-placed');
  }
  placeHint();
  addEventListener('resize', placeHint);
  addEventListener('load', placeHint);
  holds[0]?.el.classList.add('is-nudging');
  holdsBox.addEventListener('pointerdown', () => holds[0]?.el.classList.remove('is-nudging'), { once: true });

  if (!reduced) {
    addEventListener('mousemove', e => {
      const cx = e.clientX / innerWidth - 0.5, cy = e.clientY / innerHeight - 0.5;
      holds.forEach(h => {
        const depth = parseFloat(getComputedStyle(h.el).getPropertyValue('--d')) || 1;
        h.px = -cx * 30 * depth;
        h.py = -cy * 30 * depth;
        if (!h.el.classList.contains('is-grabbed')) paint(h);
      });
    }, { passive: true });
  }

  /* ─── First-visit planner → receipt ─────────────────── */
  const quiz = document.querySelector('[data-quiz]');
  const receipt = document.querySelector('[data-receipt]');

  function plan({ who, want, exp }) {
    const lines = [];     // [label, price | null, note?]
    const kid = who === 'kid', crew = who === 'crew', first = exp === 'new';
    const people = kid ? 2 : 1;

    lines.push(kid ? ['Bilet rodzinny (rodzic + dziecko do 12 lat)', PRICE.family] : ['Wstęp jednorazowy', PRICE.normal]);

    if (want === 'boulder') lines.push([`Buty wspinaczkowe${kid ? ' × 2' : ''}`, PRICE.shoes * people]);
    else lines.push([`Zestaw: buty, uprząż, woreczek${kid ? ' × 2' : ''}`, PRICE.set * people]);

    if (first && want === 'rope') {
      lines.push(kid
        ? ['Wspinanie z instruktorem, 1 h (+ dziecko)', PRICE.instructor + PRICE.instructorNext]
        : crew ? ['Szkolenie z asekuracji na wędkę', PRICE.belay, `każda kolejna osoba +${PRICE.belayNext} zł`]
          : ['Wspinanie z instruktorem, 1 h', PRICE.instructor]);
    } else if (first) {
      lines.push(['Zajęcia „Zacznij od ZERwA”', 0, 'w cenie wejścia']);
    }

    const where = {
      boulder: kid ? 'Boulderownia + strefa dla dzieci' : 'Boulderownia — 300 m², bez liny',
      rope: 'Ściana z liną — 13 m, 40+ stanowisk',
      unsure: 'Najpierw bouldering, linę poznasz na zajęciach',
    }[want];
    const n = nextIntro();
    const when = first && !(want === 'rope') ? `${introLabel(n)} (Zacznij od ZERwA)`
      : first ? 'Instruktora zarezerwuj mailowo: kontakt@zerwa.pl' : 'Kiedy chcesz — bez rezerwacji';
    const bring = ['wygodny strój sportowy', 'butelkę wody'];
    if (kid) bring.push('<a href="https://zerwa.pl/wp-content/uploads/2023/10/NIEPELNOLETNI_oswiadczenie-rodzicow_ZERWA-2023.pdf" target="_blank" rel="noopener">oświadczenie rodzica</a> (osoby < 18 lat)', 'dziecko < 16 lat wspina się z opiekunem');

    return { lines, total: lines.reduce((s, l) => s + (l[1] || 0), 0), where, when, bring, perPerson: crew };
  }

  function renderReceipt() {
    const r = plan(formValues(quiz));
    const today = warsaw();
    receipt.innerHTML = `
      <div class="receipt__paper">
        <p class="receipt__head mono">WOW ZERWA · Szczecińska 17D<br>PLAN WIZYTY · ${pad(today.d)}.${pad(today.m)}.${today.y}</p>
        <dl class="receipt__info">
          <div><dt class="mono">Kiedy</dt><dd>${r.when}</dd></div>
          <div><dt class="mono">Gdzie</dt><dd>${r.where}</dd></div>
          <div><dt class="mono">Zabierz</dt><dd>${r.bring.join(', ')}</dd></div>
        </dl>
        <ul class="receipt__lines">
          ${r.lines.map(([label, price, note]) => `
            <li><span>${label}${note ? `<small>${note}</small>` : ''}</span><b>${price ? zl(price) : '0 zł'}</b></li>`).join('')}
        </ul>
        <p class="receipt__total"><span>Razem${r.perPerson ? ' / osoba' : ''}</span><b>${zl(r.total)}</b></p>
        <div class="receipt__barcode" aria-hidden="true"></div>
        <p class="receipt__foot mono">Do zobaczenia na ścianie ✦</p>
      </div>`;
    if (!reduced) {
      const paper = receipt.firstElementChild;
      paper.animate([{ transform: 'translateY(-14px)', opacity: .4 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,.7,.2,1)' });
    }
  }
  quiz.addEventListener('change', renderReceipt);
  renderReceipt();

  /* ─── Pass calculator ───────────────────────────────── */
  const calc = document.querySelector('[data-calc-form]');
  const out = {
    n: document.querySelector('[data-calc-n]'), best: document.querySelector('[data-calc-best]'),
    month: document.querySelector('[data-calc-month]'), bars: document.querySelector('[data-calc-bars]'),
    save: document.querySelector('[data-calc-save]'), tips: document.querySelector('[data-calc-tips]'),
  };

  function compute({ n, status, when, gear }) {
    n = +n;
    const ulga = status === 'ulga';
    const single = when === 'morning' ? PRICE.morning : when === 'weekend' ? PRICE.normal : ulga ? PRICE.ulga : PRICE.normal;
    const pass = PRICE.pass[ulga ? 'ulga' : 'normal'];
    const gearCost = { own: 0, shoes: PRICE.shoes, full: PRICE.set }[gear] * n;
    const per60 = n * 2;                                   // a pass lasts 60 days, so plan two months at a time

    // try every number of passes; leftover visits are paid one by one
    let best = null;
    for (let k = 0; k <= Math.ceil(per60 / 8); k++) {
      const cost = k * pass + Math.max(0, per60 - 8 * k) * single;
      if (!best || cost < best.cost) best = { k, rest: Math.max(0, per60 - 8 * k), cost };
    }
    const options = [
      { label: 'Wejścia jednorazowe', month: n * single },
      { label: `Same karnety${ulga ? ' ulgowe' : ''}`, month: Math.ceil(per60 / 8) * pass / 2 },
    ];
    if (best.k && best.rest) options.push({ label: 'Karnet + pojedyncze', month: best.cost / 2 });

    const name = !best.k ? 'Wejścia jednorazowe'
      : `${best.k > 1 ? `${best.k} × karnet` : 'Karnet'}${ulga ? ' ulgowy' : ''}${best.rest ? ` + ${best.rest} ${best.rest === 1 ? 'wejście' : best.rest < 5 ? 'wejścia' : 'wejść'}` : ''}`;
    return { n, ulga, when, gear, single, name, cadence: best.k ? 'na każde 60 dni' : `po ${single} zł`,
      month: best.cost / 2 + gearCost, entries: best.cost / 2, gearCost, options, yearly: (n * single - best.cost / 2) * 12 };
  }

  function renderCalc() {
    const r = compute(formValues(calc));
    out.n.textContent = r.n;
    out.best.innerHTML = `${r.name} <small class="mono">${r.cadence}</small>`;
    out.month.textContent = Math.round(r.month).toLocaleString('pl-PL');
    const max = Math.max(...r.options.map(o => o.month));
    const bestMonth = Math.min(...r.options.map(o => o.month));
    out.bars.innerHTML = r.options.map(o => `
      <div class="bar${o.month === bestMonth ? ' is-best' : ''}">
        <span class="bar__label">${o.label}</span>
        <span class="bar__track"><span style="width:${(o.month / max) * 100}%"></span></span>
        <b>${zl(o.month)}</b>
      </div>`).join('') + (r.gearCost ? `<p class="bars__note mono">+ sprzęt ${zl(r.gearCost)} / mies.</p>` : '');
    out.save.textContent = r.yearly > 0 ? `Oszczędzasz ${zl(r.yearly)} rocznie względem pojedynczych wejść.` : 'Przy tej liczbie wizyt najlepiej płacić za każde wejście osobno.';

    const tips = [];
    if (r.ulga && r.when !== 'morning') tips.push('Studencki poniedziałek: studenci wchodzą za 30 zł.');
    if (r.when !== 'morning') tips.push('Mocny środek tygodnia: w środy boulder + strefa mocy za 30 zł.');
    if (r.when === 'afternoon' && !r.ulga) tips.push('Masz wolne przedpołudnia? Do 14:00 w dni powszednie wejście kosztuje 30 zł.');
    if (r.gear !== 'own') tips.push(`Na wypożyczanie ${r.gear === 'full' ? 'sprzętu' : 'butów'} wydasz ${zl(r.gearCost * 12)} rocznie — może czas na własne?`);
    if (r.n >= 8) tips.push('Wspinasz się 2× w tygodniu? Sekcja z instruktorem od 260 zł — trening i postęp w pakiecie.');
    out.tips.innerHTML = tips.map(t => `<li>${t}</li>`).join('');
  }
  calc.addEventListener('input', renderCalc);
  renderCalc();

  /* ─── Grade converter ───────────────────────────────── */
  // rope: French / UIAA / YDS — common conversion table; boulder: Font / V (Wikipedia)
  const GRADES = {
    rope: {
      heads: ['Francuska', 'UIAA', 'USA'],
      rows: [
        ['5a', 'V+', '5.8'], ['5b', 'VI−', '5.9'], ['5c', 'VI', '5.9+'], ['6a', 'VI+', '5.10a'], ['6a+', 'VII−', '5.10b'],
        ['6b', 'VII', '5.10c'], ['6b+', 'VII+', '5.10d'], ['6c', 'VIII−', '5.11a'], ['6c+', 'VIII−/VIII', '5.11c'],
        ['7a', 'VIII', '5.11d'], ['7a+', 'VIII+', '5.12a'], ['7b', 'IX−', '5.12b'], ['7b+', 'IX−/IX', '5.12c'],
        ['7c', 'IX', '5.12d'], ['7c+', 'IX+', '5.13a'], ['8a', 'IX+/X−', '5.13b'], ['8a+', 'X−', '5.13c'],
        ['8b', 'X', '5.13d'], ['8b+', 'X+', '5.14a'], ['8c', 'X+/XI−', '5.14b'], ['8c+', 'XI−', '5.14c'], ['9a', 'XI', '5.14d'],
      ],
      level: i => i < 3 ? 'Pierwsze wizyty — tu zaczyna większość osób.'
        : i < 7 ? 'Po kursie i kilku miesiącach regularnego wspinania.'
          : i < 12 ? 'Solidny poziom — lata treningu i dobra technika.'
            : i < 17 ? 'Zaawansowani zawodnicy. Rezerwa Mocy w pełnej krasie.' : 'Światowa czołówka.',
    },
    boulder: {
      heads: ['Font', 'V-scale'],
      rows: [
        ['4', 'V0'], ['5', 'V1'], ['5+', 'V2'], ['6A', 'V3'], ['6A+', 'V3'], ['6B', 'V4'], ['6B+', 'V4'], ['6C', 'V5'],
        ['6C+', 'V5'], ['7A', 'V6'], ['7A+', 'V7'], ['7B', 'V8'], ['7B+', 'V8'], ['7C', 'V9'], ['7C+', 'V10'],
        ['8A', 'V11'], ['8A+', 'V12'], ['8B', 'V13'],
      ],
      level: i => i < 2 ? 'Pierwsze bouldery — technika ważniejsza niż siła.'
        : i < 6 ? 'Regularne sesje, pewne kroki i pierwsze „projekty”.'
          : i < 11 ? 'Mocny poziom — siła palców i sprytna beta.' : 'Elita. Szacunek.',
    },
  };
  const grades = document.querySelector('[data-grades]');
  const gOut = grades.querySelector('[data-grades-out]');
  const gRange = grades.querySelector('[data-grades-range]');
  const gLvl = grades.querySelector('[data-grades-lvl]');
  let scale = 'rope';
  function renderGrades() {
    const g = GRADES[scale];
    const i = +gRange.value;
    gOut.innerHTML = g.heads.map((h, j) => `<div class="grade${j === 0 ? ' is-main' : ''}"><span class="mono">${h}</span><b>${g.rows[i][j]}</b></div>`).join('');
    gLvl.textContent = g.level(i);
    gRange.style.setProperty('--p', `${(i / (g.rows.length - 1)) * 100}%`);
  }
  grades.querySelectorAll('[data-scale]').forEach(tab => tab.addEventListener('click', () => {
    scale = tab.dataset.scale;
    grades.querySelectorAll('[data-scale]').forEach(t => t.setAttribute('aria-selected', t === tab));
    gRange.max = GRADES[scale].rows.length - 1;
    gRange.value = Math.min(+gRange.value, gRange.max);
    renderGrades();
  }));
  gRange.max = GRADES.rope.rows.length - 1;
  gRange.addEventListener('input', renderGrades);
  renderGrades();

  /* ─── Climbing lingo: flip cards ────────────────────── */
  const TERMS = [
    ['Bulder', 'Krótki problem na niskiej ścianie. Bez liny — pod Tobą gruby materac.'],
    ['Wędka', 'Lina idzie przez stanowisko na górze. Najbezpieczniejszy start na ścianie z liną.'],
    ['Prowadzenie', 'Wspinanie „z dołu”: po drodze sam/a wpinasz linę w przelotki.'],
    ['Asekuracja', 'Zabezpieczanie partnera liną przez przyrząd. Nauczysz się jej na szkoleniu.'],
    ['Beta', 'Przepis na przejście: które chwyty, którą ręką, w jakiej kolejności.'],
    ['Flash', 'Przejście za pierwszym razem, gdy znasz już betę.'],
    ['Pompa', 'Kiedy przedramiona są tak zmęczone, że nie da się zacisnąć dłoni.'],
    ['Krawądka', 'Mały, płaski chwyt na opuszki palców.'],
    ['Oblak', 'Okrągły chwyt bez krawędzi — trzyma się go tarciem i wiarą.'],
    ['Przekręcanie', 'Zdejmowanie starych i układanie nowych dróg. U nas regularnie.'],
    ['Magnezja', 'Biały proszek na suche dłonie. Lepszy chwyt, mniej poślizgu.'],
    ['Top', 'Ostatni chwyt drogi, złapany oburącz. Twój cel na dziś.'],
  ];
  document.querySelector('[data-terms]').innerHTML = TERMS.map(([t, d]) => `
    <li><button class="term" type="button" aria-pressed="false">
      <span class="term__front">${t}</span>
      <span class="term__back">${d}</span>
    </button></li>`).join('');
  document.querySelectorAll('.term').forEach(b => b.addEventListener('click', () => {
    const on = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', on);
  }));

  /* ─── Hero: "Wytrzymasz?" dead hang ─────────────────── */
  // Hold the hold while it drifts harder and harder; slipping off it = "ZERWA!".
  const hang = document.querySelector('[data-hang]');
  const hold = hang.querySelector('[data-hang-hold]');
  const timeEl = hang.querySelector('[data-hang-time]');
  const pumpEl = hang.querySelector('[data-hang-pump]');
  const msgEl = hang.querySelector('[data-hang-msg]');
  const kEl = hang.querySelector('[data-hang-k]');
  const TIERS = [[3, 'Kanapowiec'], [8, 'Pierwszy raz'], [15, 'Bywalec'], [25, 'Boulderowiec'],
    [40, 'Ścianołaz'], [60, 'Przedramię ze stali'], [Infinity, 'Ondra?']];
  const tierOf = t => TIERS.find(([max]) => t < max)[1];
  const secs = t => t.toFixed(2).replace('.', ',');
  const readBest = () => { try { return +localStorage.getItem('zerwa-hang') || 0; } catch { return 0; } };
  let best = readBest();
  let run = null;

  function startHang(e) {
    if (run) return;
    e.preventDefault();
    hang.classList.remove('is-fallen');
    hang.classList.add('is-hanging');
    const ph = Array.from({ length: 4 }, () => Math.random() * Math.PI * 2);
    run = { t0: performance.now(), x: e.clientX, y: e.clientY, ph, id: e.pointerId };
    kEl.textContent = 'Wisisz… nie puszczaj';
    requestAnimationFrame(tick);
  }

  function tick(now) {
    if (!run) return;
    const t = (now - run.t0) / 1000;
    const pump = Math.min(1, t / 45);
    const amp = 6 + t * 5 + t * t * .08;                 // the hold escapes faster as you tire
    const s = t * (1.1 + pump * 1.4);
    const dx = amp * (Math.sin(s * 1.3 + run.ph[0]) + .5 * Math.sin(s * 3.1 + run.ph[1]));
    const dy = amp * .6 * (Math.cos(s * 1.7 + run.ph[2]) + .5 * Math.sin(s * 2.3 + run.ph[3]));
    const shake = pump * 3 * (Math.random() - .5);
    hold.style.transform = `translate(${dx + shake}px, ${dy + shake}px) rotate(${dx * .15}deg)`;
    timeEl.textContent = secs(t);
    pumpEl.style.width = `${pump * 100}%`;
    msgEl.textContent = pump < .25 ? 'Spokojnie, oddychaj.' : pump < .5 ? 'Czujesz pompę w przedramionach?'
      : pump < .8 ? 'Palce się otwierają…' : 'Jeszcze sekunda!';

    const r = hold.getBoundingClientRect();
    const pad = 8;
    if (run.x < r.left - pad || run.x > r.right + pad || run.y < r.top - pad || run.y > r.bottom + pad) {
      endHang('fall', t);
      return;
    }
    run.t = t;
    requestAnimationFrame(tick);
  }

  function endHang(how, t = run.t || 0) {
    if (!run) return;
    run = null;
    hang.classList.remove('is-hanging');
    hold.style.transition = 'transform .5s cubic-bezier(.2,.7,.2,1)';
    hold.style.transform = '';
    setTimeout(() => { hold.style.transition = ''; }, 500);
    timeEl.textContent = secs(t);
    if (how === 'fall') {
      hang.classList.add('is-fallen');
      const r = hold.getBoundingClientRect();
      const hr = hang.offsetParent.getBoundingClientRect();
      const boom = Object.assign(document.createElement('span'), { className: 'hang__boom', textContent: 'ZERWA!' });
      boom.style.left = `${r.left - hr.left + r.width / 2}px`;
      boom.style.top = `${r.top - hr.top}px`;
      hang.offsetParent.appendChild(boom);
      setTimeout(() => boom.remove(), 1000);
    }
    const record = t > best;
    if (record) { best = t; try { localStorage.setItem('zerwa-hang', String(t)); } catch {} }
    kEl.textContent = `${how === 'fall' ? 'Odpadnięcie' : 'Puszczone'} · rekord ${secs(best)} s`;
    msgEl.innerHTML = `Poziom: <b>${tierOf(t)}</b>${record && t > 1 ? ' — nowy rekord!' : '.'} `
      + `Na prawdziwej ścianie pójdzie lepiej. <a href="#start">Pierwszy raz? →</a>`;
  }

  hold.addEventListener('pointerdown', startHang);
  addEventListener('pointermove', e => { if (run && e.pointerId === run.id) { run.x = e.clientX; run.y = e.clientY; } });
  addEventListener('pointerup', e => { if (run && e.pointerId === run.id) endHang('release'); });
  addEventListener('pointercancel', () => endHang('release'));
  addEventListener('blur', () => endHang('release'));
  if (best) kEl.textContent = `Test chwytu · Twój rekord ${secs(best)} s`;

  /* ─── Full price list in a dialog ───────────────────── */
  const fullprice = document.querySelector('[data-fullprice]');
  document.querySelectorAll('[data-fullprice-open]').forEach(b => b.addEventListener('click', () => fullprice.showModal()));
  fullprice.querySelector('[data-fullprice-close]').addEventListener('click', () => fullprice.close());
  fullprice.addEventListener('click', e => {                 // a click outside the box hits the backdrop
    const r = fullprice.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) fullprice.close();
  });
})();
