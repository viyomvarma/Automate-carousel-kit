#!/usr/bin/env python3
"""Find a reusable photo on Wikimedia Commons and download it.

Usage: python3 src/fetch_image.py "<search terms>" <out.jpg> [--file "File:Exact name.jpg"]
Prints JSON: {"path": ..., "credit": ..., "license": ..., "source": ...}
Only accepts public domain, CC0, CC BY and CC BY-SA files (credit line required for CC).
"""
import json, re, sys, urllib.parse, urllib.request

UA = "news-carousel-kit/0.1 (https://github.com/; open-source carousel renderer)"
OK = re.compile(r"^(public domain|pd|cc0|cc by(-sa)? [0-9.]+)", re.I)
API = "https://commons.wikimedia.org/w/api.php?"


def get(url, tries=5):
    import time
    for n in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.read()
        except Exception:
            if n == tries - 1:
                raise
            time.sleep(4 * (n + 1))


def strip(html):
    return re.sub(r"<[^>]+>", "", html or "").strip()


def candidates(query, exact=None):
    if exact:
        titles = [exact]
    else:
        q = urllib.parse.urlencode({"action": "query", "list": "search", "srnamespace": 6,
                                    "srsearch": query + " filetype:bitmap", "srlimit": 15, "format": "json"})
        titles = [s["title"] for s in json.loads(get(API + q))["query"]["search"]]
    if not titles:
        return []
    q = urllib.parse.urlencode({"action": "query", "titles": "|".join(titles), "prop": "imageinfo",
                                "iiprop": "url|extmetadata|size", "iiurlwidth": 1350, "format": "json"})
    pages = json.loads(get(API + q))["query"]["pages"].values()
    out = []
    for p in pages:
        ii = (p.get("imageinfo") or [{}])[0]
        m = ii.get("extmetadata", {})
        lic = strip(m.get("LicenseShortName", {}).get("value"))
        if not OK.match(lic) or ii.get("width", 0) < 800:
            continue
        artist = strip(m.get("Artist", {}).get("value")) or "Wikimedia Commons"
        thumb = (ii.get("thumburl") or ii.get("url", "")).replace("thumb.wikimedia.org", "upload.wikimedia.org")
        thumb = thumb.split("?")[0]
        out.append({"title": p["title"], "url": thumb, "license": lic, "artist": artist[:60],
                    "source": ii.get("descriptionurl")})
    order = {t: i for i, t in enumerate(titles)}
    return sorted(out, key=lambda c: order.get(c["title"], 99))


def main():
    args = sys.argv[1:]
    exact = None
    if "--file" in args:
        i = args.index("--file"); exact = args[i + 1]; del args[i:i + 2]
    query, out = args[0], args[1]
    for c in candidates(query, exact):
        try:
            data = get(c["url"])
        except Exception:
            continue
        if data[:2] != b"\xff\xd8" and data[:4] != b"\x89PNG":
            continue
        open(out, "wb").write(data)
        lic = c["license"]
        credit = c["artist"] if lic.lower().startswith(("public domain", "pd", "cc0")) else f"{c['artist']}, {lic}"
        if lic.lower().startswith(("public domain", "pd")):
            credit = f"{c['artist']} (public domain)"
        print(json.dumps({"path": out, "credit": credit, "license": lic, "source": c["source"]}))
        return
    print(json.dumps({"path": None, "error": "no reusable image found"}))
    sys.exit(1)


if __name__ == "__main__":
    main()
