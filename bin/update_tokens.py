#!/usr/bin/env python3
"""Write assets/json/token_usage.json: tokens per day and model, from local agent logs.

Only dates, public model names and token counts are written. No prompts, paths or
project names. Any model not on the public list is reported as "Self-hosted lab models".
Days already in the file are kept when their logs are later deleted.

Two optional, git-ignored inputs add usage recorded elsewhere:
  .local/messages/*.gz  {message id: [day, model, total, output]} collected from other machines
  .local/ledger.json    {day: [total, output]} for self-hosted models, from a log of every call
"""
import collections, glob, gzip, json, os, re
from datetime import datetime
from multiprocessing import Pool

HOME = os.path.expanduser("~")
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "json", "token_usage.json")
ROOTS = [HOME + "/.claude/projects", *glob.glob(HOME + "/.claude/projects.bak-*"), *glob.glob(HOME + "/.pi*/")]
FIRST_DAY = "2026-06-30"  # first session on record; earlier or tiny rows come from other projects' test data
OTHER = "Self-hosted lab models"
LOCAL = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".local")


def public_name(model):
    m = model.split("/")[-1].lower().replace("[1m]", "")
    if re.search(r"stub|faux|synthetic", m):  # test doubles, not models
        return None
    hit = re.search(r"(opus|sonnet|haiku|fable)-(\d+)(?:-(\d{1,2}))?(?:-\d{8})?$", m)
    if hit:
        return f"Claude {hit[1].title()} {hit[2]}" + (f".{hit[3]}" if hit[3] else "")
    for pat, name in ((r"kimi-k(\d+)", "Kimi K"), (r"glm-([\d.]+)", "GLM "), (r"deepseek-v([\d.]+)", "DeepSeek V")):
        hit = re.search(pat, m)
        if hit:
            return name + hit[1]
    return OTHER


def scan(path):
    """Map message id -> (day, model, total, output). Logs repeat a message as it streams; keep the last count."""
    out = {}
    try:
        with open(path, "rb") as fh:
            for line in fh:
                if b'"usage"' not in line or b'"assistant"' not in line:
                    continue
                try:
                    d = json.loads(line)
                except ValueError:
                    continue
                m = d.get("message")
                if d.get("type") not in ("assistant", "message") or not isinstance(m, dict):
                    continue
                if m.get("role") != "assistant" or not isinstance(m.get("usage"), dict):
                    continue
                u = m["usage"]
                n = lambda *keys: next((u[k] for k in keys if u.get(k)), 0)
                output = n("output_tokens", "output")
                total = output + n("input_tokens", "input") + n("cache_creation_input_tokens", "cacheWrite") + n("cache_read_input_tokens", "cacheRead")
                if not total:
                    continue
                day = datetime.fromisoformat(d["timestamp"].replace("Z", "+00:00")).astimezone().date().isoformat()
                name = public_name(m.get("model") or "")
                if not name:
                    continue
                key = m.get("responseId") or m.get("id") or d.get("uuid") or d["timestamp"] + str(d.get("id"))
                if key not in out or total > out[key][2]:
                    out[key] = (day, name, total, output)
    except OSError as e:
        print("unreadable:", e.strerror)
    return out


def main():
    files = {os.path.realpath(os.path.join(p, f)) for r in ROOTS for p, _, fs in os.walk(r) for f in fs if f.endswith(".jsonl")}
    msgs = {}
    with Pool(min(24, os.cpu_count() or 1)) as pool:
        for part in pool.imap_unordered(scan, sorted(files), chunksize=8):
            for k, v in part.items():
                if k not in msgs or v[2] > msgs[k][2]:
                    msgs[k] = v
    for path in glob.glob(LOCAL + "/messages/*.gz"):
        with gzip.open(path) as fh:
            for k, (day, model, total, output) in json.load(fh).items():
                name = public_name(model)
                if name and (k not in msgs or total > msgs[k][2]):
                    msgs[k] = (day, name, total, output)

    # Some logs copy a message without its id. Drop the copy when the original is present.
    has_id = lambda k: k.startswith(("msg_", "chatcmpl"))
    originals = {v for k, v in msgs.items() if has_id(k)}
    msgs = {k: v for k, v in msgs.items() if has_id(k) or v[2] < 15000 or v not in originals}

    days = collections.defaultdict(lambda: [0, 0])
    for day, model, total, output in msgs.values():
        days[day, model][0] += total
        days[day, model][1] += output

    # The ledger and the messages describe the same calls, so take the larger, never the sum.
    if os.path.exists(LOCAL + "/ledger.json"):
        with open(LOCAL + "/ledger.json") as fh:
            for day, (total, output) in json.load(fh).items():
                if total > days[day, OTHER][0]:
                    days[day, OTHER] = [total, output]

    # Claude Code's own daily totals cover days whose logs are gone. They have no output split.
    try:
        with open(HOME + "/.claude/stats-cache.json") as fh:
            cache = json.load(fh)
    except (OSError, ValueError):
        cache = {}
    cached = collections.Counter()
    for row in cache.get("dailyModelTokens", []):
        for model, total in row["tokensByModel"].items():
            cached[row["date"], public_name(model)] += total
    for key, total in cached.items():
        if total > days[key][0]:
            days[key] = [total, days[key][1] or None]

    if os.path.exists(OUT):
        with open(OUT) as fh:
            for day, model, total, output in json.load(fh)["days"]:
                if total > days[day, model][0]:
                    days[day, model] = [total, output]

    rows = [[d, m, t, o] for (d, m), (t, o) in sorted(days.items()) if t >= 5000 and d >= FIRST_DAY]
    if not rows:
        raise SystemExit("no usage found; file left unchanged")
    with open(OUT + ".tmp", "w") as fh:
        json.dump({"updated": datetime.now().date().isoformat(), "columns": ["day", "model", "total", "output"], "days": rows}, fh, separators=(",", ":"))
    os.replace(OUT + ".tmp", OUT)
    print(f"{len(files)} files, {len(msgs)} messages, {len(rows)} rows, {sum(r[2] for r in rows):,} tokens")


if __name__ == "__main__":
    main()
