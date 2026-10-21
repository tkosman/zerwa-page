#!/usr/bin/env python3
"""Generate the event subpages from content/events.json.

    python3 tools/build_events.py

Writes wydarzenia/index.html and wydarzenia/<slug>/index.html. The output is
committed, so the site still needs no build step to be served.
"""
import json
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "wydarzenia"
e = escape


def page(title, description, body, depth):
    up = "../" * depth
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
    <a href="{up}wydarzenia/" aria-current="page">Wydarzenia</a>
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
    <p class="mono">© 2026 Wrocławski Ośrodek Wspinaczkowy Zerwa</p>
  </div>
</footer>
</body>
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
    return out + "</section>"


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


def event_page(ev, others):
    facts = "".join(f"<div><dt>{e(k)}</dt><dd>{e(v)}</dd></div>" for k, v in ev["facts"])
    links = "".join(f'<li><a href="{e(u)}"{ext(u)}>{e(t)} ↗</a></li>' for t, u in ev.get("links", []))
    more = "".join(
        f'<li><a href="../{o["slug"]}/"><time class="mono">{e(o["when"])}</time><span>{e(o["title"])}</span></a></li>'
        for o in others)
    cta_label, cta_url = ev["cta"]
    body = f"""<div class="sub-wrap">
  <p class="crumbs mono"><a href="../">Wydarzenia</a> / {e(ev["tag"])}</p>
  <div class="ev-head">
    <div>
      <p class="mono accent">{e(ev["when"])}</p>
      <h1>{e(ev["title"])}</h1>
      <p class="ev-lead">{e(ev["lead"])}</p>
    </div>
    <figure class="ev-img"><img src="../../assets/img/{e(ev["img"])}" alt=""></figure>
  </div>
  <div class="ev-layout">
    <div class="ev-body">{"".join(section(s) for s in ev["sections"])}
      {f'<section class="ev-sec"><h2>Linki</h2><ul class="ev-links">{links}</ul></section>' if links else ""}
    </div>
    <aside class="ev-card">
      <p class="ev-card__price">{e(ev["price"])}</p>
      <p class="mono ev-card__note">{e(ev["price_note"])}</p>
      <dl class="ev-card__facts">{facts}</dl>
      <a class="sub-btn" href="{e(cta_url)}"{ext(cta_url)}>{e(cta_label)} →</a>
    </aside>
  </div>
  <section class="ev-more"><h2 class="mono">Inne wydarzenia</h2><ul>{more}</ul></section>
</div>
{json_ld(ev)}"""
    return page(f'{ev["title"]} — WOW Zerwa Wrocław', ev["lead"], body, 2)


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


def main():
    data = json.loads((ROOT / "content" / "events.json").read_text())
    events = data["upcoming"]
    OUT.mkdir(exist_ok=True)
    (OUT / "index.html").write_text(index_page(data))
    for ev in events:
        d = OUT / ev["slug"]
        d.mkdir(exist_ok=True)
        (d / "index.html").write_text(event_page(ev, [o for o in events if o is not ev]))
    print(f"wrote {len(events) + 1} pages to {OUT.relative_to(ROOT)}/")


if __name__ == "__main__":
    main()
