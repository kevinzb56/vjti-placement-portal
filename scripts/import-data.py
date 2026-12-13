"""Writes the SQL that loads this laptop's placement data into the database (task A2).

python3 -I scripts/import-data.py            ->  design-options/import.sql  first load
python3 -I scripts/import-data.py --replace  ->  design-options/update.sql  after a new report
(both hold real data and are never committed)

Paste that file into the Supabase SQL Editor and press Run. Nothing is sent from here and no key
is needed. Run build-data.py first: company figures, including hand corrections, come from it.

Two kinds of drive are written:
  offer drives    have drive_branches rows with offer counts; medians and totals come from these.
  listing drives  have no branch rows; they carry a company's roles, places, headline pay and source.
"""
import collections, csv, json, os, sys, uuid

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.expanduser("~/Downloads/placement-2027-cleaned/")
# --replace writes a file that swaps out the earlier import. It also undoes any edit a maintainer
# made to an imported drive; drives added on the admin page are kept.
REPLACE = "--replace" in sys.argv
OUT = os.path.join(ROOT, "design-options/update.sql" if REPLACE else "design-options/import.sql")
SEASON = "2026-27"

def quote(v):
    if v is None or v == "": return "null"
    if isinstance(v, (int, float)): return repr(v)
    return "'" + str(v).replace("'", "''") + "'"

def num(v):
    try: return float(v) or None
    except (TypeError, ValueError): return None

def rows(values):
    return ",\n".join("(" + ", ".join(quote(v) for v in row) + ")" for row in values)

companies = json.load(open(os.path.join(ROOT, "src/data/placements.local.json")))["companies"]
ns = {}
code = open(os.path.join(ROOT, "design-options/build-companies.py")).read()
exec(code[code.index("ALIAS = {"):code.index("SKIP = {")], ns)
alias = ns["ALIAS"]

names = {c["name"].lower(): c["name"] for c in companies}
# Entries in the sheet that do not clearly name a company (ICICI is several firms). Their offers
# still count, so they are kept under one placeholder that the public site must not list.
UNCLEAR = code[code.index("SKIP = {"):]
exec(UNCLEAR[:UNCLEAR.index("}") + 1], ns)
UNKNOWN = "Not confirmed"

def canon(name):
    name = alias.get(name, name)
    if name in ns["SKIP"]: name = UNKNOWN
    return names.setdefault(name.lower(), name)

offers = collections.defaultdict(collections.Counter)   # drive -> branch -> offers
no_branch = collections.Counter()
for file, kind in (("fte_offers.csv", "fte"), ("internships.csv", "internship")):
    for r in csv.DictReader(open(SRC + file)):
        type_ = "ppo" if kind == "fte" and r["source"] == "PPO" else kind
        key = (canon(r["company"]), type_, None, r["location"] or None,
               num(r.get("ctc_lpa")), num(r.get("base_lpa")), num(r.get("stipend_pm")), "Offers sheet")
        if r["branch"]: offers[key][r["branch"]] += int(r["offers"])
        else: no_branch[kind] += int(r["offers"])

listings = []
for c in companies:
    role, place = "; ".join(c["roles"]) or None, "; ".join(c["places"]) or None
    sources = c["from"] or [None]
    for i, source in enumerate(sources):
        ctc = c["ctc"] if i == 0 else None
        listings.append((c["name"], "fte", role, place, ctc, None, None, source))
    if c["stipend"] is not None:
        listings.append((c["name"], "internship", role, place, None, None, c["stipend"], sources[0]))

drives, branches = [], []
for n, (key, counts) in enumerate([(k, None) for k in listings] + list(offers.items())):
    drive_id = str(uuid.uuid5(uuid.NAMESPACE_URL, f"vjti-import/{SEASON}/{n}/{key}"))
    company, type_, role, place, ctc, base, stipend, source = key
    drives.append((drive_id, company, type_, role, place, ctc, base, stipend, source))
    for branch, count in (counts or {}).items():
        branches.append((drive_id, branch, count))

aliases = collections.defaultdict(list)
for other, name in alias.items():
    if name.lower() in names and other != name: aliases[name.lower()].append(other)
array = lambda items: "{" + ",".join('"' + i.replace("\\", "\\\\").replace('"', '\\"') + '"' for i in items) + "}"

START = """-- Removes what the earlier import wrote (ids made by this script are version 5).
delete from public.drives where substr(id::text, 15, 1) = '5';""" if REPLACE else """-- Stops a second load. Ids made by this script are version 5; the database's own are version 4.
do $$ begin
  if exists (select 1 from public.drives where substr(id::text, 15, 1) = '5') then
    raise exception 'This data was already loaded, so nothing was changed.';
  end if;
end $$;"""

sql = f"""-- PRIVATE: real placement data. Do not commit or share this file.
begin;

{START}

insert into public.companies (name, aliases)
select v.name, v.aliases::text[] from (values
{rows([(n, array(aliases[k])) for k, n in sorted(names.items())])}
) as v(name, aliases)
on conflict do nothing;

insert into public.drives (id, company_id, season, type, role, location, ctc_lpa, base_lpa, stipend_pm, source)
select v.id::uuid, c.id, '{SEASON}', v.type, v.role, v.location, v.ctc::numeric, v.base::numeric, v.stipend::numeric, v.source
from (values
{rows(drives)}
) as v(id, company, type, role, location, ctc, base, stipend, source)
join public.companies c on lower(c.name) = lower(v.company);

insert into public.drive_branches (drive_id, branch, offers)
select v.drive_id::uuid, v.branch, v.offers from (values
{rows(branches)}
) as v(drive_id, branch, offers);

commit;

select
  (select count(*) from public.companies) as companies,
  (select count(*) from public.drives) as drives,
  (select coalesce(sum(offers), 0) from public.drive_branches b join public.drives d on d.id = b.drive_id where d.type <> 'internship') as placement_offers,
  (select coalesce(sum(offers), 0) from public.drive_branches b join public.drives d on d.id = b.drive_id where d.type = 'internship') as internship_offers;
"""
open(OUT, "w").write(sql)

total = lambda test: sum(sum(v.values()) for k, v in offers.items() if test(k[1]))
print(f"wrote {os.path.relpath(OUT, ROOT)}: {len(names)} companies, {len(drives)} drives, {len(branches)} branch rows")
print(f"placement offers {total(lambda t: t != 'internship')}, internship offers {total(lambda t: t == 'internship')}")
if no_branch: print("left out, no branch recorded:", dict(no_branch))
