(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const narrow = matchMedia('(max-width: 900px)');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  /* ─── Opening hours (Europe/Warsaw) ─────────────────── */
  // day index: 0 = Sunday … 6 = Saturday; [open, close] in minutes
  const HOURS = {
    0: [600, 1320], 1: [900, 1350], 2: [480, 1350], 3: [480, 1350],
    4: [480, 1350], 5: [480, 1350], 6: [600, 1320],
  };
  const fmt = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

  function warsawNow() {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Warsaw', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(new Date());
    const get = t => parts.find(p => p.type === t).value;
    const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
    return { day, min: +get('hour') * 60 + +get('minute'), clock: `${get('hour')}:${get('minute')}` };
  }

  const status = document.querySelector('[data-status]');
  const live = document.querySelector('[data-live]');
  function updateStatus() {
    const { day, min, clock } = warsawNow();
    const [open, close] = HOURS[day];
    const isOpen = min >= open && min < close;
    status.classList.toggle('is-open', isOpen);
    status.querySelector('.status__label').textContent = isOpen
      ? `Otwarte do ${fmt(close)}`
      : min < open ? `Otwieramy o ${fmt(open)}` : `Jutro od ${fmt(HOURS[(day + 1) % 7][0])}`;
    status.querySelector('[data-clock]').textContent = `WRO ${clock}`;
    live.classList.toggle('is-open', isOpen);
    live.querySelector('[data-live-open]').textContent = status.querySelector('.status__label').textContent;

    document.querySelectorAll('[data-hours] li').forEach(li => {
      li.classList.toggle('is-today', li.dataset.days.split(',').map(Number).includes(day));
    });
  }
  updateStatus();
  setInterval(updateStatus, 30_000);

  /* ─── Nav: hide on scroll down, show on scroll up ───── */
  const nav = document.getElementById('nav');
  let lastY = scrollY;

  const toggle = nav.querySelector('.nav__toggle');
  const setMenu = open => {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', open);
    toggle.textContent = open ? 'Zamknij' : 'Menu';
    document.body.style.overflow = open ? 'hidden' : '';
  };
  toggle.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
  nav.querySelectorAll('.nav__links a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  /* ─── Manifest: split into words ────────────────────── */
  const manifest = document.querySelector('[data-words]');
  const words = [];
  if (manifest) {
    manifest.innerHTML = manifest.textContent.trim().split(/\s+/)
      .map(w => `<span class="w">${w}</span>`).join(' ');
    words.push(...manifest.querySelectorAll('.w'));
  }

  /* ─── Elements driven by scroll ─────────────────────── */
  const heroImg = document.querySelector('[data-zoom] img');
  const zones = document.getElementById('strefy');
  const track = document.querySelector('[data-hscroll]');
  const hbar = document.querySelector('[data-hprogress]');
  const steps = document.querySelector('[data-steps]');
  const stepFill = document.querySelector('[data-steps-fill]');
  const stepItems = [...document.querySelectorAll('.step')];

  const useHScroll = () => !reduced && !narrow.matches;

  // scrollWidth drops the track's trailing padding, so add the gutter back
  const zonesDistance = () => track.scrollWidth - innerWidth + parseFloat(getComputedStyle(track).paddingLeft);

  function sizeZones() {
    zones.querySelectorAll('.zones__snap').forEach(m => m.remove());
    if (!useHScroll()) { zones.style.height = ''; track.style.transform = ''; return; }
    const distance = Math.max(0, zonesDistance());
    zones.style.height = `${innerHeight + distance}px`;
    // the section itself snaps at the start; add a stop for each further card
    const stops = track.children.length - 1;
    for (let i = 1; i <= stops; i++) {
      const m = document.createElement('span');
      m.className = 'zones__snap';
      m.style.top = `${(distance * i) / stops}px`;
      zones.append(m);
    }
  }

  function onScroll() {
    const y = scrollY;
    const vh = innerHeight;

    nav.classList.toggle('is-scrolled', y > 10);
    nav.classList.toggle('is-hidden', y > lastY && y > 400);
    lastY = y;

    if (reduced) return;

    // hero photo: zoom out from 1.15 → 1 as it scrolls through the viewport
    if (heroImg) {
      const r = heroImg.parentElement.getBoundingClientRect();
      const p = clamp(1 - r.bottom / (vh + r.height));
      heroImg.style.setProperty('--zoom', (1.15 - p * 0.15).toFixed(4));
    }

    // zones: vertical scroll → horizontal translation
    if (useHScroll()) {
      const r = zones.getBoundingClientRect();
      const distance = zonesDistance();
      const p = clamp(-r.top / (r.height - vh));
      track.style.transform = `translate3d(${-p * distance}px,0,0)`;
      hbar.style.transform = `scaleX(${p})`;
    }
  }

  let ticking = false;
  addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { onScroll(); ticking = false; });
  }, { passive: true });
  addEventListener('resize', () => { sizeZones(); onScroll(); });
  narrow.addEventListener('change', () => { sizeZones(); onScroll(); });
  addEventListener('load', () => { sizeZones(); onScroll(); });
  sizeZones();
  onScroll();

  /* ─── Screens that play when they arrive ────────────── */
  // manifest: words light up one by one; steps: the line fills and each step lights in turn
  const play = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    play.unobserve(e.target);
    if (e.target === manifest) {
      words.forEach((w, i) => setTimeout(() => w.classList.add('on'), reduced ? 0 : 120 + i * 30));
    } else {
      stepFill.style.setProperty('--fill', 1);
      stepItems.forEach((s, i) => setTimeout(() => s.classList.add('is-active'), reduced ? 0 : 200 + i * 350));
    }
  }), { threshold: 0.55 });
  if (manifest) play.observe(manifest);
  if (steps) play.observe(steps);

  /* ─── Reveal on enter + count-up stats ──────────────── */
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in');
      if (e.target.dataset.count && !reduced) countUp(e.target);
      io.unobserve(e.target);
    });
  }, { threshold: 0.2 });
  document.querySelectorAll('.reveal, [data-count]').forEach(el => io.observe(el));

  function countUp(el) {
    const end = +el.dataset.count;
    const t0 = performance.now();
    const dur = 1400;
    const tick = t => {
      const p = clamp((t - t0) / dur);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* ─── Events: image follows the cursor ──────────────── */
  const preview = document.querySelector('.event-preview');
  const previewImg = document.querySelector('[data-event-preview]');
  document.querySelectorAll('[data-events] .event').forEach(ev => {
    new Image().src = ev.dataset.img; // warm the cache
    ev.addEventListener('mouseenter', () => { previewImg.src = ev.dataset.img; preview.classList.add('is-on'); });
    ev.addEventListener('mouseleave', () => preview.classList.remove('is-on'));
  });
  addEventListener('mousemove', e => {
    const w = preview.offsetWidth, h = preview.offsetHeight;
    const x = e.clientX < innerWidth / 2 ? e.clientX + 40 + w / 2 : e.clientX - 40 - w / 2;
    preview.style.left = `${clamp(x, w / 2 + 16, innerWidth - w / 2 - 16)}px`;
    preview.style.top = `${clamp(e.clientY, h / 2 + 16, innerHeight - h / 2 - 16)}px`;
  }, { passive: true });

  /* ─── Tickets: tear along the line ──────────────────── */
  const TEAR_LABEL = 'ZERwIJ wzdłuż linii';
  const TORN_LABEL = 'ZERWANE ✓ · kliknij, by skleić';
  document.querySelectorAll('.ticket').forEach(ticket => {
    const stub = ticket.querySelector('.ticket__stub');
    const btn = ticket.querySelector('.ticket__tear');
    const setTorn = torn => {
      ticket.classList.toggle('is-torn', torn);
      btn.setAttribute('aria-pressed', torn);
      btn.textContent = torn ? TORN_LABEL : TEAR_LABEL;
    };
    btn.addEventListener('click', () => setTorn(!ticket.classList.contains('is-torn')));

    // pull the stub down; past the threshold it tears off, otherwise it snaps back
    let y0 = null, pulled = 0;
    stub.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.target === btn || ticket.classList.contains('is-torn')) return;
      y0 = e.clientY; pulled = 0;
      stub.setPointerCapture(e.pointerId);
      stub.classList.add('is-dragging');
    });
    stub.addEventListener('pointermove', e => {
      if (y0 === null) return;
      pulled = clamp(e.clientY - y0, 0, 80);
      stub.style.transform = `translateY(${pulled * .5}px) rotate(${pulled / 30}deg)`;
    });
    const release = () => {
      if (y0 === null) return;
      y0 = null;
      stub.classList.remove('is-dragging');
      stub.style.transform = '';
      if (pulled > 40) setTorn(true);
    };
    stub.addEventListener('pointerup', release);
    stub.addEventListener('pointercancel', release);
  });

  /* ─── Drag-to-scroll gallery ────────────────────────── */
  const drag = document.querySelector('[data-drag]');
  const strip = drag.querySelector('.drag__track');
  let startX = 0, startScroll = 0, down = false;
  strip.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse') return; // touch already scrolls natively
    down = true; startX = e.clientX; startScroll = strip.scrollLeft;
    drag.classList.add('is-dragging');
  });
  addEventListener('pointermove', e => { if (down) strip.scrollLeft = startScroll - (e.clientX - startX); });
  addEventListener('pointerup', () => { down = false; drag.classList.remove('is-dragging'); });
})();
