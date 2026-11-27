#!/usr/bin/env python3
"""Publish (or schedule-free post) a carousel to Instagram with the official API.

Uses the "Instagram API with Instagram Login" (no Facebook Page needed).
Needs a professional (Creator or Business) Instagram account, a Meta app with the
instagram_business_basic + instagram_business_content_publish permissions, and an
access token in the IG_ACCESS_TOKEN environment variable.

Instagram downloads each image from a PUBLIC https URL, so host the JPEGs first
(see docs/publishing.md: a public GitHub repo or GitHub Pages works).

Usage:
  IG_ACCESS_TOKEN=... python3 src/publish_instagram.py caption.txt URL1 URL2 [... up to 10]
  add --dry-run to print the requests without sending anything.
Standard library only. Status: experimental, check your post after the first run.
"""
import json, os, sys, time, urllib.parse, urllib.request

API = "https://graph.instagram.com/v21.0"


def call(method, path, params):
    data = urllib.parse.urlencode(params).encode()
    url = f"{API}/{path}"
    req = urllib.request.Request(url if method == "POST" else url + "?" + data.decode(),
                                 data=data if method == "POST" else None, method=method)
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read())


def main():
    args = sys.argv[1:]
    dry = "--dry-run" in args
    args = [a for a in args if a != "--dry-run"]
    if len(args) < 3:
        sys.exit(__doc__)
    caption = open(args[0], encoding="utf-8").read().strip()
    urls = args[1:]
    if len(urls) > 10:
        sys.exit("Instagram carousels take at most 10 images.")
    token = os.environ.get("IG_ACCESS_TOKEN")
    if dry:
        print(json.dumps({"caption": caption, "images": urls}, indent=2, ensure_ascii=False))
        return
    if not token:
        sys.exit("Set IG_ACCESS_TOKEN first.")
    me = call("GET", "me", {"fields": "user_id,username", "access_token": token})
    uid = me.get("user_id") or me["id"]
    children = []
    for u in urls:
        r = call("POST", f"{uid}/media", {"image_url": u, "is_carousel_item": "true", "access_token": token})
        children.append(r["id"])
    box = call("POST", f"{uid}/media", {"media_type": "CAROUSEL", "children": ",".join(children),
                                        "caption": caption, "access_token": token})
    for _ in range(30):  # wait until Instagram has processed the images
        st = call("GET", box["id"], {"fields": "status_code", "access_token": token})
        if st.get("status_code") == "FINISHED":
            break
        if st.get("status_code") == "ERROR":
            sys.exit(f"Instagram could not process the carousel: {st}")
        time.sleep(5)
    pub = call("POST", f"{uid}/media_publish", {"creation_id": box["id"], "access_token": token})
    print(json.dumps({"published_media_id": pub["id"], "account": me.get("username")}))


if __name__ == "__main__":
    main()
