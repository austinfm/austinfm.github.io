#!/usr/bin/env python3
"""Render _data/cv.yml to assets/pdf/austin-martin-cv.pdf (needs PyYAML and Playwright)."""
import html, os
import yaml
from playwright.sync_api import sync_playwright

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
cv = yaml.safe_load(open("_data/cv.yml"))["cv"]
e = lambda x: html.escape(str(x))
MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()


def date(x):
    y, _, m = str(x).partition("-")
    return f"{MONTHS[int(m) - 1]} {y}" if m else y


def entry(i):
    when = " – ".join(date(i[k]) for k in ("start_date", "end_date", "date") if i.get(k))
    if "institution" in i:
        head, sub = i["institution"], f"{i['studyType']}, {i['area']}"
    elif "company" in i:
        head, sub = i["company"], i["position"]
    else:
        head, sub = i["name"], ""
    title = f'<a href="{e(i["url"])}">{e(head)}</a>' if i.get("url") else e(head)
    body = f"<p>{e(sub)}</p>" if sub else ""
    body += f"<p>{e(i['summary'])}</p>" if i.get("summary") else ""
    if i.get("highlights"):
        body += "<ul>" + "".join(f"<li>{e(h)}</li>" for h in i["highlights"]) + "</ul>"
    return f'<section><div class="r"><b>{title}</b><span>{e(when)}</span></div>{body}</section>'


page = f"""<!doctype html><html lang="en"><meta charset="utf-8"><title>{e(cv['name'])} – CV</title><style>
body{{font:10.5pt/1.45 Georgia,'Liberation Serif',serif;color:#191919;margin:0}}h1{{font-size:22pt;font-weight:400;margin:0}}
h2{{font-size:12pt;border-bottom:1px solid #999;margin:18pt 0 6pt;padding-bottom:2pt}}p{{margin:1pt 0}}ul{{margin:3pt 0;padding-left:14pt}}
section{{margin-bottom:8pt;break-inside:avoid}}.r{{display:flex;justify-content:space-between}}a{{color:#1757ac;text-decoration:none}}</style>
<h1>{e(cv['name'])}</h1><p>{e(cv['label'])}, University of Illinois Urbana-Champaign</p>
<p><a href="https://austinfm.github.io">austinfm.github.io</a> &nbsp; <a href="https://github.com/austinfm">github.com/austinfm</a></p>
""" + "".join(f"<h2>{e(n)}</h2>" + "".join(map(entry, items)) for n, items in cv["sections"].items())
os.makedirs("assets/pdf", exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page()
    pg.set_content(page)
    pg.pdf(path="assets/pdf/austin-martin-cv.pdf", format="Letter", margin=dict(top="0.8in", bottom="0.8in", left="0.9in", right="0.9in"))
    b.close()
