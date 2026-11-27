# Publishing automatically

Instagram's API can't take a file from your computer. It downloads each slide from a **public https link**. So automatic posting is two steps: host the JPEGs, then call the API.

## 1. Host the slides (free)

The easiest way is a public GitHub repo (this one, or a separate `media` repo or branch).

```bash
python3 src/to_jpg.py out/today
mkdir -p media/2026-11-28 && cp out/today/*.jpg media/2026-11-28/
git add media && git commit -m "slides 2026-11-28" && git push
```

Each file is then at `https://raw.githubusercontent.com/<you>/<repo>/main/media/2026-11-28/slide-01.jpg`.

Slides are public as soon as you push, so only push approved posts.

## 2. Get an Instagram API token (one-time, about 15 minutes)

1. Make your Instagram account a **Creator** or **Business** account.
2. Go to developers.facebook.com → My Apps → Create app → use case **"Manage messaging & content on Instagram"**.
3. Open **API setup with Instagram login** → add your Instagram account. Tick `instagram_business_basic` and `instagram_business_content_publish`.
4. **Generate token.** Keep it secret: store it as an environment variable (`IG_ACCESS_TOKEN`), never in the repo. Tokens last 60 days and can be refreshed.

Tip: Meta sometimes blocks new developer sign-ups from a device it doesn't recognise. If that happens, do the sign-up on the device you normally use for Facebook.

## 3. Post

```bash
export IG_ACCESS_TOKEN=...   # from step 2
python3 src/publish_instagram.py posts/today-caption.txt \
  https://raw.githubusercontent.com/<you>/<repo>/main/media/2026-11-28/slide-0{1,2,3,4,5,6}.jpg
```

Use `--dry-run` first to check the caption and links. Instagram allows up to 10 images per carousel, and accounts have a daily API posting limit.

## TikTok

Render with `--size story` and upload in TikTok's photo mode (up to 35 images). TikTok's posting API needs a separate app review, so posting by hand or through a scheduler is simpler.
