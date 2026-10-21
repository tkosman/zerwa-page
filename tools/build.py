#!/usr/bin/env python3
"""Generate the subpages from content/*.json.

    python3 tools/build.py

Writes wydarzenia/index.html, wydarzenia/<slug>/index.html (from events.json)
zespol/index.html (from team.json) dokumenty/index.html (from documents.json)
and dzieci/ (from dzieci.json). The output is committed, so the site
still needs no build step to be served.
"""
import json
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
e = escape


def page(title, description, body, depth, current="wydarzenia", script=""):
    up = "../" * depth
    cur = lambda name: ' aria-current="page"' if name == current else ""
    return f"""<!doctype html>
<html lang="pl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{e(title)}</title>
  <meta name="description" content="{e(description)}">
  <meta name="theme-color" content="#006273">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=Space+Grotesk:wght@400;500;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="{up}sub.css">
</head>
<body>
<header class="sub-nav">
  <a class="sub-nav__logo" href="{up}index.html" aria-label="Zerwa — strona główna"><img src="{up}assets/img/logo-teal.svg" alt="Zerwa" width="110" height="32"></a>
  <nav class="sub-nav__links" aria-label="Główna">
    <a href="{up}index.html#strefy">Strefy</a>
    <a href="{up}index.html#start">Jak zacząć</a>
    <a href="{up}index.html#cennik">Cennik</a>
    <a href="{up}dzieci/"{cur("dzieci")}>Dzieci</a>
    <a href="{up}wydarzenia/"{cur("wydarzenia")}>Wydarzenia</a>
    <a href="{up}zespol/"{cur("zespol")}>Zespół</a>
    <a href="{up}index.html#kontakt">Kontakt</a>
  </nav>
</header>
<main class="sub">
{body}
</main>
<footer class="sub-foot">
  <div class="sub-wrap sub-foot__grid">
    <div><p class="mono">Adres</p><p>ul. Szczecińska 17D, 54-517 Wrocław<br>Tramwaje 3, 10, 20</p></div>
    <div><p class="mono">Godziny</p><p>pon 15:00–22:30 · wt–pt 8:00–22:30<br>sob–nd 10:00–22:00</p></div>
    <div><p class="mono">Kontakt</p><p><a href="tel:+48500706192">+48 500 706 192</a><br><a href="mailto:kontakt@zerwa.pl">kontakt@zerwa.pl</a></p></div>
  </div>
  <div class="sub-wrap sub-foot__bottom">
    <img src="{up}assets/img/logo.svg" alt="Zerwa" width="120" height="34">
    <a class="mono" href="{up}dokumenty/">Regulamin i dokumenty</a>
    <p class="mono">© 2026 Wrocławski Ośrodek Wspinaczkowy Zerwa</p>
  </div>
</footer>
{script}</body>
</html>
"""


def ext(url):
    return "" if url.startswith("mailto:") else ' target="_blank" rel="noopener"'


def section(s):
    out = f'<section class="ev-sec"><h2>{e(s["title"])}</h2>'
    if "text" in s:
        out += f'<p>{e(s["text"])}</p>'
    if "list" in s:
        out += '<ul class="ev-list">' + "".join(f"<li>{e(x)}</li>" for x in s["list"]) + "</ul>"
    if "rows" in s:
        out += '<dl class="ev-rows">' + "".join(
            f"<div><dt>{e(k)}</dt><dd>{e(v)}</dd></div>" for k, v in s["rows"]) + "</dl>"
    if "timetable" in s:
        out += timetable(s["timetable"], s.get("note", ""))
    if "link" in s:
        t, u = s["link"]
        out += f'<p class="ev-sec__link"><a class="sub-btn sub-btn--line" href="{e(u)}"{ext(u)}>{e(t)} →</a></p>'
    return out + "</section>"


DAYS = [("Pn", "Poniedziałek"), ("Wt", "Wtorek"), ("Śr", "Środa"), ("Cz", "Czwartek"), ("Pt", "Piątek"), ("Sb", "Sobota")]
LEVELS = ["początkujący", "kontynuacja", "zaawansowana", "grupa sportowa"]


def timetable(slots, note):
    """Kids' sections grid, one block per day; filtered in the page by age, level and free places."""
    ages = "".join(f'<option value="{a}">{a} lat</option>' for a in range(4, 19))
    levels = "".join(f'<button type="button" aria-pressed="false" data-level="{l}">{l}</button>' for l in LEVELS)
    days = ""
    for code, name in DAYS:
        rows = sorted((x for x in slots if x[0] == code), key=lambda x: tuple(map(int, x[1].split("–")[0].split(":"))))
        if not rows:
            continue
        items = "".join(
            f'<li data-min="{lo}" data-max="{hi}" data-level="{e(lvl)}" data-free="{free}"'
            f'{" class=is-free" if free else ""}>'
            f'<time class="mono">{e(t)}</time>'
            f'<span class="tt__who"><b>{e(g)} {lo}–{hi}</b><span>{e(lvl)} · {e(ins)}</span></span>'
            f'<span class="tt__free mono">{f"{free} wolne" if free else "brak miejsc"}</span></li>'
            for _, t, g, lo, hi, lvl, ins, free in rows)
        days += f'<section class="tt__day"><h3 class="mono">{name}</h3><ul>{items}</ul></section>'
    return f"""<div class="tt" data-tt>
  <div class="tt__filters">
    <label class="tt__age">Wiek dziecka <select data-tt-age><option value="">wszystkie</option>{ages}</select></label>
    <div class="tt__levels" role="group" aria-label="Poziom">{levels}</div>
    <label class="tt__onlyfree"><input type="checkbox" data-tt-free> tylko wolne miejsca</label>
  </div>
  <p class="tt__count mono" data-tt-count aria-live="polite"></p>
  <div class="tt__days">{days}</div>
  <p class="tt__note">{e(note)}</p>
</div>"""


TIMETABLE_JS = """<script>
  // Kids' timetable filters: age, level (several at once), only groups with free places.
  document.querySelectorAll('[data-tt]').forEach(tt => {
    const age = tt.querySelector('[data-tt-age]');
    const free = tt.querySelector('[data-tt-free]');
    const lvls = [...tt.querySelectorAll('[data-level]')].filter(b => b.tagName === 'BUTTON');
    const rows = [...tt.querySelectorAll('li[data-level]')];
    const count = tt.querySelector('[data-tt-count]');
    function apply() {
      const a = +age.value;
      const want = lvls.filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.dataset.level);
      let shown = 0, open = 0;
      rows.forEach(li => {
        const ok = (!a || (a >= +li.dataset.min && a <= +li.dataset.max))
          && (!want.length || want.some(l => li.dataset.level.includes(l)))
          && (!free.checked || +li.dataset.free > 0);
        li.hidden = !ok;
        if (ok) { shown++; if (+li.dataset.free > 0) open++; }
      });
      tt.querySelectorAll('.tt__day').forEach(d => { d.hidden = !d.querySelector('li:not([hidden])'); });
      count.textContent = `${shown} ${shown === 1 ? 'grupa' : shown % 10 >= 2 && shown % 10 <= 4 && (shown % 100 < 10 || shown % 100 >= 20) ? 'grupy' : 'grup'} · z wolnymi miejscami: ${open}`;
    }
    lvls.forEach(b => b.addEventListener('click', () => { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); apply(); }));
    age.addEventListener('change', apply);
    free.addEventListener('change', apply);
    apply();
  });
</script>
"""


def json_ld(ev):
    if "start" not in ev:
        return ""
    data = {
        "@context": "https://schema.org", "@type": "Event", "name": ev["title"],
        "startDate": ev["start"], "endDate": ev["end"], "description": ev["lead"],
        "eventStatus": "https://schema.org/EventScheduled",
        "location": {"@type": "Place", "name": "WOW Zerwa", "address": {
            "@type": "PostalAddress", "streetAddress": "ul. Szczecińska 17D",
            "postalCode": "54-517", "addressLocality": "Wrocław", "addressCountry": "PL"}},
    }
    return f'<script type="application/ld+json">{json.dumps(data, ensure_ascii=False)}</script>'


def detail_page(item, *, crumb, kicker, img, more_title, more, title_suffix="WOW Zerwa Wrocław",
                current="wydarzenia", extra="", script=""):
    """Shared layout for an event or an offer: header, sections, sticky key-facts card, related list."""
    facts = "".join(f"<div><dt>{e(k)}</dt><dd>{e(v)}</dd></div>" for k, v in item["facts"])
    links = "".join(f'<li><a href="{e(u)}"{ext(u)}>{e(t)} ↗</a></li>' for t, u in item.get("links", []))
    cta_label, cta_url = item["cta"]
    body = f"""<div class="sub-wrap">
  <p class="crumbs mono">{crumb}</p>
  <div class="ev-head">
    <div>
      <p class="mono accent">{e(kicker)}</p>
      <h1>{e(item["title"])}</h1>
      <p class="ev-lead">{e(item["lead"])}</p>
    </div>
    <figure class="ev-img"><img src="{img}" alt=""></figure>
  </div>
  <div class="ev-layout">
    <div class="ev-body">{"".join(section(s) for s in item["sections"])}
      {f'<section class="ev-sec"><h2>Linki</h2><ul class="ev-links">{links}</ul></section>' if links else ""}
    </div>
    <aside class="ev-card">
      <p class="ev-card__price">{e(item["price"])}</p>
      <p class="mono ev-card__note">{e(item["price_note"])}</p>
      <dl class="ev-card__facts">{facts}</dl>
      <a class="sub-btn" href="{e(cta_url)}"{ext(cta_url)}>{e(cta_label)} →</a>
    </aside>
  </div>
  <section class="ev-more"><h2 class="mono">{e(more_title)}</h2><ul>{more}</ul></section>
</div>
{extra}"""
    return page(f'{item["title"]} — {title_suffix}', item["lead"], body, 2, current=current, script=script)


def event_page(ev, others):
    more = "".join(
        f'<li><a href="../{o["slug"]}/"><time class="mono">{e(o["when"])}</time><span>{e(o["title"])}</span></a></li>'
        for o in others)
    return detail_page(ev, crumb=f'<a href="../">Wydarzenia</a> / {e(ev["tag"])}', kicker=ev["when"],
                       img=f'../../assets/img/{e(ev["img"])}', more_title="Inne wydarzenia", more=more,
                       extra=json_ld(ev))


def kids_page(item, others):
    more = "".join(
        f'<li><a href="../{o["slug"]}/"><time class="mono">{e(o["tag"])}</time><span>{e(o["title"])}</span></a></li>'
        for o in others)
    has_tt = any("timetable" in s for s in item["sections"])
    return detail_page(item, crumb=f'<a href="../">Dzieci</a> / {e(item["short"])}', kicker=item["tag"],
                       img=f'../../assets/img/dzieci/{e(item["img"])}', more_title="Więcej dla dzieci", more=more,
                       title_suffix="dla dzieci, WOW Zerwa Wrocław", current="dzieci",
                       script=TIMETABLE_JS if has_tt else "")


def kids_index(data):
    tiles = "".join(f"""<li><a class="kid-tile" href="{p["slug"]}/">
      <figure><img src="../assets/img/dzieci/{e(p["img"])}" alt="" loading="lazy"></figure>
      <span class="kid-tile__body">
        <span class="mono accent">{e(p["tag"])}</span>
        <b>{e(p["title"])}</b>
        <span>{e(p["teaser"])}</span>
        <span class="kid-tile__foot"><span class="kid-tile__price">{e(p["price"])}</span><span class="kid-tile__go" aria-hidden="true">→</span></span>
      </span></a></li>""" for p in data["pages"])
    body = f"""<div class="sub-wrap">
  <p class="crumbs mono"><a href="../index.html">Zerwa</a> / Dzieci</p>
  <h1>Dzieci na Zerwie</h1>
  <p class="ev-lead">{e(data["intro"])}</p>
  <ul class="kid-tiles">{tiles}</ul>
  <p class="docs-help">Osoby poniżej 18 lat potrzebują podpisanego <a href="https://zerwa.pl/wp-content/uploads/2023/10/NIEPELNOLETNI_oswiadczenie-rodzicow_ZERWA-2023.pdf" target="_blank" rel="noopener">oświadczenia rodzica</a>. Pytania: <a href="mailto:kontakt@zerwa.pl">kontakt@zerwa.pl</a> · <a href="tel:+48500706192">500 706 192</a></p>
</div>"""
    return page("Dzieci — sekcje, urodziny, szkoły i ferie | WOW Zerwa Wrocław",
                "Sekcje wspinaczkowe dla dzieci i młodzieży, urodziny na ściance, zajęcia dla szkół i półkolonie we Wrocławiu.",
                body, 1, current="dzieci")


def index_page(data):
    items = "".join(f"""<li><a class="ev-row" href="{ev["slug"]}/">
      <img src="../assets/img/{e(ev["img"])}" alt="" loading="lazy">
      <span class="ev-row__text"><time class="mono accent">{e(ev["when"])}</time><b>{e(ev["title"])}</b><span>{e(ev["lead"])}</span></span>
      <span class="ev-row__tag mono">{e(ev["tag"])}</span></a></li>""" for ev in data["upcoming"])
    archive = "".join(
        f'<li><a href="{e(a["url"])}"{ext(a["url"])}><time class="mono">{e(a["when"])}</time><span>{e(a["title"])} ↗</span></a></li>'
        for a in data["archive"])
    body = f"""<div class="sub-wrap">
  <p class="crumbs mono"><a href="../index.html">Zerwa</a> / Wydarzenia</p>
  <h1>Wydarzenia</h1>
  <p class="ev-lead">Kursy, zawody i zapisy na sekcje na WOW Zerwa.</p>
  <ul class="ev-index">{items}</ul>
  <section class="ev-more"><h2 class="mono">Archiwum</h2><ul>{archive}</ul></section>
</div>"""
    return page("Wydarzenia — WOW Zerwa Wrocław",
                "Kursy wspinaczkowe, zawody i zapisy na sekcje na WOW Zerwa we Wrocławiu.", body, 1)


def team_page(data):
    def card(p):
        nick = f' <span class="team-card__nick">„{e(p["nick"])}”</span>' if p.get("nick") else ""
        img = f'<img src="../assets/img/team/{p["slug"]}.jpg" alt="{e(p["name"])}" loading="lazy" width="600" height="900">'
        hl = f'<span class="team-card__hl mono">{e(p["highlight"])}</span>' if p.get("highlight") else ""
        head = f'<span class="team-card__name">{e(p["name"])}{nick}</span>{hl}'
        if not p.get("bio"):
            return f'<li class="team-card"><figure>{img}</figure><p class="team-card__text">{head}</p></li>'
        return (f'<li class="team-card team-card--bio"><button type="button" class="team-card__open" '
                f'aria-haspopup="dialog" data-person="{p["slug"]}"><figure>{img}<span class="team-card__more mono">Poznaj →</span></figure>'
                f'<span class="team-card__text">{head}</span></button>'
                f'<p class="team-card__bio" id="bio-{p["slug"]}">{e(p["bio"])}</p></li>')

    cards = "".join(card(p) for p in data["people"])
    body = f"""<div class="sub-wrap">
  <p class="crumbs mono"><a href="../index.html">Zerwa</a> / Zespół</p>
  <div class="team-head">
    <div>
      <h1>Zespół</h1>
      <p class="ev-lead">{e(data["intro"])}</p>
    </div>
    <figure class="team-head__img"><img src="../assets/img/team.jpg" alt="Instruktorzy WOW Zerwa przy ścianie" width="1800" height="1197"></figure>
  </div>
  <p class="team-count mono">{len(data["people"])} osób · instruktorzy, trenerzy, routesetterzy</p>
  <ul class="team-grid">{cards}</ul>
  <section class="team-cta">
    <h2>Chcesz trenować z kimś z nas?</h2>
    <p>Zajęcia indywidualne, sekcje i kursy — napisz, dobierzemy instruktora do Twojego poziomu.</p>
    <a class="sub-btn" href="mailto:kontakt@zerwa.pl">kontakt@zerwa.pl →</a>
  </section>
</div>
<dialog class="person" aria-labelledby="person-name">
  <button class="person__close" type="button" aria-label="Zamknij">×</button>
  <figure class="person__img"><img alt=""></figure>
  <div class="person__body"><h2 id="person-name"></h2><p class="mono person__hl"></p><p class="person__bio"></p></div>
</dialog>"""
    script = """<script>
  // Bios open in a dialog; without JS they stay visible under each card.
  document.documentElement.classList.add('js');
  const dlg = document.querySelector('.person');
  document.querySelectorAll('[data-person]').forEach(btn => btn.addEventListener('click', () => {
    const card = btn.closest('.team-card');
    dlg.querySelector('img').src = card.querySelector('img').src;
    dlg.querySelector('h2').innerHTML = card.querySelector('.team-card__name').innerHTML;
    dlg.querySelector('.person__hl').textContent = card.querySelector('.team-card__hl')?.textContent || '';
    dlg.querySelector('.person__bio').textContent = card.querySelector('.team-card__bio').textContent;
    dlg.showModal();
  }));
  dlg.querySelector('.person__close').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => {
    const r = dlg.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dlg.close();
  });
</script>
"""
    return page("Zespół — instruktorzy WOW Zerwa Wrocław",
                "Poznaj instruktorów i trenerów ścianki wspinaczkowej WOW Zerwa we Wrocławiu.",
                body, 1, current="zespol", script=script)


def documents_page(data):
    groups = "".join(f"""<section class="docs-group"><h2 class="mono">{e(g["title"])}</h2><ul>""" + "".join(
        f"""<li><a class="doc" href="{e(d["url"])}" target="_blank" rel="noopener">
          <span class="doc__icon mono" aria-hidden="true">PDF</span>
          <span class="doc__text"><b>{e(d["title"])}</b><span>{e(d["note"])}</span></span>
          <span class="doc__for mono">{e(d["for"])}</span>
          <span class="doc__go" aria-hidden="true">↓</span></a></li>""" for d in g["docs"]) + "</ul></section>"
        for g in data["groups"])
    body = f"""<div class="sub-wrap">
  <p class="crumbs mono"><a href="../index.html">Zerwa</a> / Ważne dokumenty</p>
  <h1>Ważne dokumenty</h1>
  <p class="ev-lead">{e(data["intro"])}</p>
  <div class="docs">{groups}</div>
  <p class="docs-help">Masz pytanie o któryś dokument? Napisz: <a href="mailto:kontakt@zerwa.pl">kontakt@zerwa.pl</a></p>
</div>"""
    return page("Ważne dokumenty — regulamin i zgody WOW Zerwa Wrocław",
                "Regulamin ścianki WOW Zerwa, oświadczenie rodziców dla niepełnoletnich, zgody na zawody i regulaminy zakupów online.",
                body, 1, current="dokumenty")


def main():
    events_data = json.loads((ROOT / "content" / "events.json").read_text())
    events = events_data["upcoming"]
    out = ROOT / "wydarzenia"
    out.mkdir(exist_ok=True)
    (out / "index.html").write_text(index_page(events_data))
    for ev in events:
        d = out / ev["slug"]
        d.mkdir(exist_ok=True)
        (d / "index.html").write_text(event_page(ev, [o for o in events if o is not ev]))

    team = json.loads((ROOT / "content" / "team.json").read_text())
    (ROOT / "zespol").mkdir(exist_ok=True)
    (ROOT / "zespol" / "index.html").write_text(team_page(team))
    docs = json.loads((ROOT / "content" / "documents.json").read_text())
    (ROOT / "dokumenty").mkdir(exist_ok=True)
    (ROOT / "dokumenty" / "index.html").write_text(documents_page(docs))

    kids = json.loads((ROOT / "content" / "dzieci.json").read_text())
    (ROOT / "dzieci").mkdir(exist_ok=True)
    (ROOT / "dzieci" / "index.html").write_text(kids_index(kids))
    for k in kids["pages"]:
        d = ROOT / "dzieci" / k["slug"]
        d.mkdir(exist_ok=True)
        (d / "index.html").write_text(kids_page(k, [o for o in kids["pages"] if o is not k]))

    home = ROOT / "index.html"
    html = home.read_text()
    k0, k1 = "<!-- kids:start (generated by tools/build.py from content/dzieci.json) -->", "<!-- kids:end -->"
    tiles = "".join(f"""<li><a class="kid" href="dzieci/{p["slug"]}/">
      <figure><img src="assets/img/dzieci/{p["img"]}" alt="" loading="lazy"></figure>
      <span class="kid__tag mono">{e(p["tag"])}</span>
      <b class="kid__title">{e(p["short"])}</b>
      <span class="kid__foot"><span>{e(p["price"])}</span><span class="event__go" aria-hidden="true">→</span></span>
    </a></li>""" for p in kids["pages"])
    a, b = html.index(k0), html.index(k1)
    html = html[:a] + k0 + "\n    " + tiles + "\n    " + html[b:]
    start, end = "<!-- team:start (generated by tools/build.py from content/team.json) -->", "<!-- team:end -->"
    faces = "".join(
        f'<li><img src="assets/img/team/{p["slug"]}.jpg" alt="" loading="lazy" width="600" height="900">'
        f'<span>{e(p["name"])}</span></li>' for p in team["people"])
    strip = f'{start}\n      <ul class="team__track">{faces}{faces}</ul>\n      '   # twice for a seamless loop
    a, b = html.index(start), html.index(end)
    home.write_text(html[:a] + strip + html[b:])
    print(f"wrote {len(events) + 1} event pages, zespol/, dokumenty/ and {len(kids['pages']) + 1} kids pages")


if __name__ == "__main__":
    main()
