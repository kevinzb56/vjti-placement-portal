"""Downloads each company's website icon for the local site.

python3 -I scripts/fetch-logos.py

Reads design-options/logo-domains.json (company name -> website) and writes to
src/data/logos.local/. Both are private and gitignored: together they list the
companies that visited. A file already in the folder is never overwritten, so a
better logo can be dropped in by hand.
"""
import json, os, re, struct, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "src/data/logos.local")
MIN = 32  # anything smaller looks blurry in a 44px tile

def slug(name): return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")

os.makedirs(OUT, exist_ok=True)
have = {os.path.splitext(f)[0] for f in os.listdir(OUT)}
saved, missed = 0, []
for name, domain in json.load(open(os.path.join(ROOT, "design-options/logo-domains.json"))).items():
    if slug(name) in have: continue
    # Some sites only give a usable icon on one of the two spellings of their address.
    hosts = (domain, domain[4:] if domain.startswith("www.") else "www." + domain)
    icons = [f"https://www.google.com/s2/favicons?domain={h}&sz=128" for h in hosts]
    for url in icons + [f"https://{h}/apple-touch-icon.png" for h in hosts]:
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=15) as r:
                body = r.read(400_000)
        except (OSError, ValueError):
            continue
        if body[:8] == b"\x89PNG\r\n\x1a\n" and struct.unpack(">I", body[16:20])[0] >= MIN:
            open(os.path.join(OUT, slug(name) + ".png"), "wb").write(body)
            saved += 1
            break
    else:
        missed.append(name)

size = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
print(f"saved {saved}, in folder {len(os.listdir(OUT))}, {size // 1024} KB")
print("no usable icon:", ", ".join(missed) or "none")
