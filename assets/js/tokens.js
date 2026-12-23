(async () => {
  const root = document.getElementById("tokens");
  if (!root) return;
  let data;
  try {
    const r = await fetch(root.dataset.src);
    if (!r.ok) throw new Error(r.status);
    data = await r.json();
  } catch (e) {
    root.innerHTML = "<p>The usage data could not be loaded. Try reloading the page.</p>";
    return;
  }
  const DAY = 864e5;
  const ms = (d) => Date.parse(d + "T00:00:00Z");
  const iso = (t) => new Date(t).toISOString().slice(0, 10);
  const show = (d, o) => new Date(ms(d)).toLocaleDateString("en-US", { timeZone: "UTC", ...o });
  const nice = (d) => show(d, { weekday: "short", month: "short", day: "numeric", year: "numeric" });
  const fmt = (n) => {
    const u = [[1e12, "T"], [1e9, "B"], [1e6, "M"], [1e3, "K"]].find(([k]) => n >= k * 0.9995);
    if (!u) return String(n);
    const v = n / u[0];
    return v.toFixed(v >= 99.95 ? 0 : v >= 9.995 ? 1 : 2) + " " + u[1];
  };
  const pct = (x) => (x > 0 && x < 0.001 ? "<0.1%" : (100 * x).toFixed(1) + "%");
  const last = data.days.reduce((a, r) => (r[0] > a ? r[0] : a), "");
  const first = data.days[0][0];
  let start = ms(last) - 52 * 7 * DAY;
  start -= new Date(start).getUTCDay() * DAY;
  const models = [...new Set(data.days.map((r) => r[1]))];
  const state = { metric: 2, model: "" };

  const byDay = (model) => {
    const map = new Map();
    for (const r of data.days) {
      if (model && r[1] !== model) continue;
      const e = map.get(r[0]) || { v: 0, parts: [], missing: false };
      const n = r[state.metric];
      if (n === null) e.missing = true;
      else if (n) {
        e.v += n;
        e.parts.push([r[1], n]);
      }
      map.set(r[0], e);
    }
    return map;
  };
  const sum = (map) => [...map.values()].reduce((a, e) => a + e.v, 0);

  // Four shades split at the quartiles of active days.
  const calendar = (map, label) => {
    const vals = [...map.values()].map((e) => e.v).filter(Boolean).sort((a, b) => a - b);
    const cuts = [0.25, 0.5, 0.75].map((q) => vals[Math.floor(q * (vals.length - 1))]);
    const level = (v) => (v ? 1 + cuts.filter((c) => v > c).length : 0);
    let cells = "";
    let heads = "";
    let prev = "";
    let lastW = -9;
    for (let t = start, i = 0; t <= ms(last); t += DAY, i++) {
      const w = Math.floor(i / 7);
      const y = i % 7;
      const d = iso(t);
      const e = map.get(d);
      const mo = show(d, { month: "short" });
      if (y === 0 && mo !== prev) {
        if (w - lastW >= 3 && w < 52) {
          heads += `<text x="${30 + w * 13}" y="10">${mo}</text>`;
          lastW = w;
        }
        prev = mo;
      }
      cells += `<rect class="d" x="${30 + w * 13}" y="${16 + y * 13}" width="11" height="11" rx="2" fill="var(--c${level(e ? e.v : 0)})" data-d="${d}"/>`;
    }
    const names = [["Mon", 1], ["Wed", 3], ["Fri", 5]].map(([n, y]) => `<text x="0" y="${25 + y * 13}">${n}</text>`).join("");
    return `<div class="tk-scroll" tabindex="0" role="group" aria-label="${label}, scrollable"><svg viewBox="0 0 720 108" role="img" aria-label="${label}">${heads}${names}${cells}</svg></div>`;
  };

  const table = (ranked) => {
    const months = [...new Set(data.days.map((r) => r[0].slice(0, 7)))].sort();
    const cell = (map, m) => {
      const es = [...map].filter(([d]) => d.startsWith(m)).map(([, e]) => e);
      const v = es.reduce((a, e) => a + e.v, 0);
      return v ? fmt(v) : es.some((e) => e.missing) ? "n/a" : "0";
    };
    const head = months.map((m) => `<th>${show(m + "-01", { month: "short", year: "numeric" })}</th>`).join("");
    const body = ranked.map((o) => `<tr><td>${o.m}</td>${months.map((m) => `<td>${cell(o.map, m)}</td>`).join("")}</tr>`).join("");
    return `<table><thead><tr><th>Model</th>${head}</tr></thead><tbody>${body}</tbody></table>`;
  };

  const draw = () => {
    const sel = byDay(state.model);
    const total = sum(byDay(""));
    const active = [...sel.values()].filter((e) => e.v || e.missing).length;
    const top = [...sel].reduce((a, b) => (b[1].v > a[1].v ? b : a), ["", { v: 0 }]);
    const recent = [...sel].filter(([d]) => ms(d) > ms(last) - 30 * DAY).reduce((a, [, e]) => a + e.v, 0);
    const unit = state.metric === 2 ? "tokens" : "output tokens";
    const ranked = models
      .map((m) => ({ m, map: byDay(m) }))
      .map((o) => ({ ...o, t: sum(o.map) }))
      .sort((a, b) => b.t - a.t);
    const max = ranked[0].t || 1;
    const rows = ranked.map((o) => {
      const none = !o.t && [...o.map.values()].some((e) => e.missing);
      const value = none ? "output count not available" : `${fmt(o.t)}, ${pct(total ? o.t / total : 0)}`;
      return `<div class="tk-m" data-model="${o.m}"><div class="tk-mh"><b>${o.m}</b><span>${value}</span></div>
        <div class="tk-bar"><i style="width:${(100 * o.t) / max}%${o.t ? ";min-width:2px" : ""}"></i></div>${none ? "" : calendar(o.map, `Daily ${unit}, ${o.m}`)}</div>`;
    });
    root.innerHTML = `
      <div class="tk-ctl">
        <label>Model <select id="tk-model"><option value="">All models</option>${ranked.map((o) => `<option${o.m === state.model ? " selected" : ""}>${o.m}</option>`).join("")}</select></label>
        <span class="tk-seg" role="group" aria-label="Which tokens to count">
          <button type="button" data-k="2" aria-pressed="${state.metric === 2}">All tokens</button><button type="button" data-k="3" aria-pressed="${state.metric === 3}">Output only</button>
        </span>
      </div>
      <div class="tk-tiles">
        <div><b>${fmt(sum(sel))}</b><span>${unit} since ${show(first, { month: "short", year: "numeric" })}</span></div>
        <div><b>${fmt(recent)}</b><span>in the last 30 days</span></div>
        <div><b>${active}</b><span>active days</span></div>
        <div><b>${fmt(top[1].v)}</b><span>busiest day${top[0] ? ", " + show(top[0], { month: "short", day: "numeric" }) : ""}</span></div>
      </div>
      <div data-model="${state.model}">${calendar(sel, `Daily ${unit}, ${state.model || "all models"}`)}</div>
      <div class="tk-key">Less ${[0, 1, 2, 3, 4].map((i) => `<i style="background:var(--c${i})"></i>`).join("")} More</div>
      <h2>By model</h2>
      <p class="tk-note">Bars compare models. Each calendar is shaded on its own scale.</p>
      ${rows.join("")}
      <details><summary>Monthly table</summary><div class="tk-scroll">${table(ranked)}</div></details>
      <p class="tk-note">Updated ${nice(data.updated)}. <a href="${root.dataset.src}">Download the data (JSON)</a></p>`;
    root.querySelectorAll(".tk-scroll").forEach((s) => (s.scrollLeft = s.querySelector("svg") ? 1e4 : 0));
  };

  root.addEventListener("change", (e) => {
    if (e.target.id !== "tk-model") return;
    state.model = e.target.value;
    draw();
    root.querySelector("#tk-model").focus();
  });
  root.addEventListener("click", (e) => {
    const b = e.target.closest("[data-k]");
    if (!b) return;
    state.metric = +b.dataset.k;
    draw();
    root.querySelector(`[data-k="${state.metric}"]`).focus();
  });

  const tip = document.createElement("div");
  tip.className = "tk-tip";
  tip.hidden = true;
  document.body.append(tip);
  const hide = () => (tip.hidden = true);
  root.addEventListener("pointerover", (e) => {
    const d = e.target.dataset && e.target.dataset.d;
    if (!d) return hide();
    const entry = byDay(e.target.closest("[data-model]").dataset.model).get(d);
    const parts = entry ? entry.parts.sort((a, b) => b[1] - a[1]) : [];
    let text = "No usage";
    if (entry && entry.v) text = fmt(entry.v) + (state.metric === 2 ? " tokens" : " output tokens");
    else if (entry && entry.missing) text = "Output count not available";
    tip.innerHTML = [`<b>${nice(d)}</b>`, text, ...(parts.length > 1 ? parts.map(([m, v]) => `${m}: ${fmt(v)}`) : [])].join("<br>");
    tip.hidden = false;
    const b = e.target.getBoundingClientRect();
    const t = tip.getBoundingClientRect();
    tip.style.left = Math.max(8, Math.min(innerWidth - t.width - 8, b.left + b.width / 2 - t.width / 2)) + "px";
    tip.style.top = (b.top - t.height - 8 > 0 ? b.top - t.height - 8 : b.bottom + 8) + "px";
  });
  root.addEventListener("pointerleave", hide);
  addEventListener("scroll", hide, { passive: true });
  draw();
})();
