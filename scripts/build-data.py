"""Turns the cleaned offer CSVs and the company list into the site's data.

python3 -I scripts/build-data.py            real data  -> src/data/placements.local.json (never committed)
python3 -I scripts/build-data.py --sample   made-up    -> src/data/placements.sample.json (used by builds)

Privacy rule: any count of people below K is withheld.
"""
import csv, json, os, random, statistics, sys, collections

K = 3
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BRANCHES = ["CS", "IT", "EXTC", "Electronics", "Electrical", "Mechanical", "Production", "Civil", "Textile"]

def num(v):
    try: return float(v)
    except (TypeError, ValueError): return None

def expand(rows, col):
    """One value per offer, for offers where the value is recorded."""
    return [num(r[col]) for r in rows for _ in range(int(r["offers"])) if num(r[col])]

def total(rows): return sum(int(r["offers"]) for r in rows)

def stats(rows, col):
    v = expand(rows, col)
    ok = len(v) >= K
    return {"offers": total(rows), "known": len(v),
            "median": round(statistics.median(v), 2) if ok else None,
            "average": round(statistics.fmean(v), 2) if ok else None,
            "highest": max(v) if ok else None}

def bands(values, edges):
    out = []
    for label, lo, hi in edges:
        out.append({"label": label, "count": sum(lo <= x < hi for x in values)})
    # fold any small band into its neighbour so no count below K is ever shown
    i = 0
    while i < len(out):
        if 0 < out[i]["count"] < K and len(out) > 1:
            j = i - 1 if i else 1
            a, b = sorted((i, j))
            out[a] = {"label": out[a]["label"] + " and " + out[b]["label"], "count": out[a]["count"] + out[b]["count"]}
            del out[b]; i = 0
        else: i += 1
    return out

PAY = [("Under 8", 0, 8), ("8–10", 8, 10), ("10–12", 10, 12), ("12–15", 12, 15), ("15–20", 15, 20), ("20–30", 20, 30), ("30+", 30, 1e9)]
STIPEND = [("Under 20k", 0, 20000), ("20–30k", 20000, 30000), ("30–40k", 30000, 40000), ("40–60k", 40000, 60000), ("60k+", 60000, 1e12)]

def months(rows):
    names = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()
    c = collections.Counter()
    for r in rows:
        if r["first_date"]: c[r["first_date"][:7]] += int(r["offers"])
    out = [[names[int(k[5:7]) - 1], v] for k, v in sorted(c.items())]
    while len(out) > 1 and out[0][1] < K * 3:      # thin early months read as one point
        a, b = out.pop(0), out[0]
        out[0] = ["Up to " + b[0], a[1] + b[1]]
    out = [m for m in out if m[1] >= K]
    return {"points": [{"label": l, "count": n} for l, n in out], "undated": total(rows) - sum(n for _, n in out)}

def fill_pay(companies, path):
    """Adds sourced pay figures to companies that have none. Never replaces a known figure."""
    if not os.path.exists(path): return
    found = {r["company"]: r for r in csv.DictReader(open(path, encoding="utf-8-sig"))}
    added = collections.Counter()
    for c in companies:
        r = found.get(c["name"], {})
        for key, col, label in (("ctc", "ctc_lpa", "CTC: Screenshot"), ("stipend", "stipend_per_month", "stipend: Screenshot")):
            if c[key] is None and num(r.get(col)) and label in r["where_you_found_it"]:
                c[key] = round(num(r[col]), 2); added[key] += 1
    print("filled from", os.path.basename(path), dict(added))

def correct_pay(companies, path):
    """Figures confirmed by hand. These replace whatever the other sources say."""
    if not os.path.exists(path): return
    fixes = json.load(open(path))
    for c in companies:
        for key, value in fixes.pop(c["name"], {}).items():
            c[key] = value
            if key == "ctc": c["many"] = False
    if fixes: print("corrections for unknown companies:", ", ".join(fixes))

def fill_from_record(companies, fte, intern, aliases, path, confirmed):
    """Adds the batch record: figures we lacked, companies we had not seen and higher figures for the same company
    (roles and upgrades differ, so both are true and the company shows "up to"). Hand-confirmed figures are left alone.
    An offer is filled only when it has no figure and the record has a single one for that company."""
    if not os.path.exists(path): return
    found = json.load(open(path))
    names = {c["name"] for c in companies}
    for name in sorted((set(found["ctc"]) | set(found["stipend"])) - names):
        companies.append({"name": name, "roles": [], "places": [], "from": ["Offers sheet"], "ctc": None, "many": False, "stipend": None})
    added = collections.Counter()
    for c in companies:
        for key in ("ctc", "stipend"):
            values = found[key].get(c["name"])
            if not values or key in confirmed.get(c["name"], {}):
                continue
            seen = values + ([c[key]] if c[key] is not None else [])
            if key == "ctc" and max(seen) - min(seen) > 0.1: c["many"] = True
            if c[key] is None or max(values) > c[key]:
                added["new " + key if c[key] is None else "raised " + key] += 1
                c[key] = max(values)
    for rows, key, col in ((fte, "ctc", "ctc_lpa"), (intern, "stipend", "stipend_pm")):
        for r in rows:
            values = found[key].get(aliases.get(r["company"], r["company"]))
            if not num(r[col]) and values and len(values) == 1:
                r[col] = str(values[0]); added["offer " + key] += int(r["offers"])
    print("filled from", os.path.basename(path), dict(added))

CITY = {"Bangalore": "Bengaluru", "Banglore": "Bengaluru"}

def tidy_places(companies):
    for c in companies:
        c["places"] = list(dict.fromkeys(CITY.get(p, p) for p in c["places"]))

def build(fte, intern, companies, aliases, sample):
    canon = lambda n: aliases.get(n, n)
    by_branch = []
    for b in BRANCHES:
        f = [r for r in fte if r["branch"] == b]
        i = [r for r in intern if r["branch"] == b]
        s = stats(f, "ctc_lpa"); s.pop("highest")
        rec = collections.Counter()
        for r in f: rec[canon(r["company"])] += int(r["offers"])
        by_branch.append({"name": b, **s, "internships": total(i) if total(i) >= K else None,
                          "recruiters": [{"name": n, "offers": c} for n, c in rec.most_common() if c >= K and n != "ICICI"][:6]})
    offers = collections.Counter()
    for r in fte: offers[canon(r["company"])] += int(r["offers"])
    for c in companies:
        n = offers.get(c["name"], 0)
        c["offers"] = n if n >= K else None
    ppo = sum(int(r["offers"]) for r in fte if r["source"] == "PPO")
    campus = sum(int(r["offers"]) for r in fte if r["source"] == "On-campus")
    return {"sample": sample, "updated": "2026-12-14", "k": K,
            "fte": stats(fte, "ctc_lpa"), "internship": stats(intern, "stipend_pm"),
            "payBands": bands(expand(fte, "ctc_lpa"), PAY), "stipendBands": bands(expand(intern, "stipend_pm"), STIPEND),
            "branches": by_branch, "timeline": months(fte),
            "routes": [{"label": "On campus", "count": campus}, {"label": "Pre-placement offer", "count": ppo},
                       {"label": "Off campus or not recorded", "count": total(fte) - campus - ppo}],
            "companies": companies}

if "--sample" in sys.argv:
    rnd = random.Random(7)
    names = [f"Sample Company {i:02d}" for i in range(1, 31)]
    def row(col, value): return {"branch": rnd.choice(BRANCHES), "company": rnd.choice(names), col: str(value),
                                 "offers": str(rnd.randint(1, 5)), "source": rnd.choice(["PPO", "On-campus", ""]),
                                 "first_date": f"2026-{rnd.randint(7, 12):02d}-01"}
    fte = [row("ctc_lpa", rnd.choice([6, 7.5, 9, 11, 13, 16, 22, 34])) for _ in range(90)]
    intern = [row("stipend_pm", rnd.choice([15000, 25000, 35000, 45000, 70000])) for _ in range(60)]
    companies = [{"name": n, "roles": ["Graduate Engineer"], "places": ["Mumbai"], "from": ["Offers sheet"],
                  "ctc": rnd.choice([6, 9, 12, 18, 24, None]), "many": False, "stipend": None} for n in names]
    data, out = build(fte, intern, companies, {}, True), "placements.sample.json"
else:
    src = os.path.expanduser("~/Downloads/placement-2027-cleaned/")
    fte = list(csv.DictReader(open(src + "fte_offers.csv")))
    intern = list(csv.DictReader(open(src + "internships.csv")))
    companies = json.load(open(os.path.join(ROOT, "design-options/companies.json")))
    fill_pay(companies, os.path.join(ROOT, "design-options/kevin-pay-filled.csv"))
    correct_pay(companies, os.path.join(ROOT, "design-options/pay-corrections.json"))
    ns = {}
    code = open(os.path.join(ROOT, "design-options/build-companies.py")).read()
    exec(code[code.index("ALIAS = {"):code.index("SKIP = {")], ns)
    fill_from_record(companies, fte, intern, ns["ALIAS"], os.path.join(ROOT, "design-options/sheet-updates.json"),
                     json.load(open(os.path.join(ROOT, "design-options/pay-corrections.json"))))
    tidy_places(companies)
    data, out = build(fte, intern, companies, ns["ALIAS"], False), "placements.local.json"

json.dump(data, open(os.path.join(ROOT, "src/data", out), "w"), ensure_ascii=False, indent=1)
print(out, "| fte", data["fte"], "| intern", data["internship"])
print("pay", [(b["label"], b["count"]) for b in data["payBands"]])
print("stipend", [(b["label"], b["count"]) for b in data["stipendBands"]])
print("months", data["timeline"]); print("routes", [(r["label"], r["count"]) for r in data["routes"]])
print("branches", [(b["name"], b["offers"], b["known"], b["median"], b["internships"]) for b in data["branches"]])
print("companies", len(data["companies"]))
