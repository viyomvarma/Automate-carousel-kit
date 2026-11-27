# Automate-carousel-kit

**Turn a news story into a scroll-stopping Instagram or TikTok carousel in one command.** It's free and open source, built and used daily by [@marketpulsedailyhq](https://instagram.com/marketpulsedailyhq).

You write (or let an AI write) a small JSON file. The kit renders pixel-perfect slides in your brand: a photo-led cover, a BREAKING banner, stat cards, highlighted numbers, source lines and a follow CTA.

![Feed carousel example](docs/preview-feed.jpg)

The same post in 9:16 for TikTok photo mode and Stories:

![Story size example](docs/preview-story.jpg)

## What's inside

| Part | What it does |
|---|---|
| `src/render.js` | JSON → PNG slides. `--size feed` (1080×1350, Instagram 4:5) or `--size story` (1080×1920, TikTok/Reels 9:16). Your brand comes from `brand/brand.json`. |
| `src/fetch_image.py` | Finds a **licence-safe** photo on Wikimedia Commons (public domain, CC0, CC BY, CC BY-SA only) and prints the credit line to use. |
| `prompts/post-prompt.md` | A battle-tested AI prompt: picks the most viral angle, 11 hook formulas, a 6-slide structure, strict "facts only, no financial advice" rules, and the exact JSON format. |
| `docs/what-goes-viral.md` | What top news pages do to hit 100k to 5M views, and how to apply it. |
| `src/publish_instagram.py` | Posts the finished carousel through Instagram's official API (experimental). |
| `src/to_jpg.py` | PNG → JPEG (Instagram's API needs JPEG). |

## Quick start

```bash
git clone https://github.com/viyomvarma/Automate-carousel-kit && cd Automate-carousel-kit
npm install && npx playwright install chromium
npm run example            # -> out/example/slide-01.png ... slide-06.png
npm run example:story      # same post, 9:16
```

Make it yours: copy `brand/brand.example.json` to `brand/brand.json`, then set your name, handle and colours, and swap `brand/logo.svg`.

## Your daily workflow

1. Pick 1 to 3 news articles.
2. Paste `prompts/post-prompt.md` plus the articles into Claude or another LLM, and you get back post JSON.
3. Get photos: `python3 src/fetch_image.py "Jerome Powell" images/powell.jpg`. Put the printed credit in the slide's `"credit"`.
4. Render: `node src/render.js posts/today.json out/today`, plus `--size story` for TikTok.
5. Post it yourself, schedule it, or use `src/publish_instagram.py` (see [docs/publishing.md](docs/publishing.md)).

## Post JSON in 20 seconds

```json
{
  "slides": [
    {"type":"hook","tag":"ECONOMY","breaking":true,"title":"A storm just postponed Macy's parade for the **first time ever**",
     "sub":"Nearly a million lost power.","image":"images/parade.jpg","credit":"Rhododendrites, CC BY-SA 4.0"},
    {"type":"content","tag":"WHAT HAPPENED","title":"Thanksgiving in the dark","body":["..."],
     "stats":[{"value":"980K","label":"Without power","color":"down"}],"bg":"images/parade.jpg"},
    {"type":"cta","title":"Market updates.\n**Every day.**","sub":"Follow for more."}
  ],
  "caption": "..."
}
```

- `**gold**`, `++green++` and `--red--` highlight words.
- `"image"` puts a full-bleed photo on the slide. `"bg"` puts a blurred, darkened photo behind the text.
- `tagColor`: omit it for red, or use `up`, `gold` or `neutral`.

See `examples/storm-post.json` for a full post.

## Play it safe (please read)

- **Only use images you're allowed to use.** The fetcher only returns PD/CC images, so always keep the credit. Never use news-agency photos (Reuters, AP, Getty) or AI fakes of real people.
- **Facts only from your sources.** The prompt forbids invented numbers.
- **Not financial advice.** The prompt never tells people to buy or sell. If you post paid promotions, follow your country's ad rules (in the UK, `#ad` plus the FCA finfluencer rules).
- Label realistic AI-generated images or video where the platform requires it.

## Contributing

PRs welcome: new slide layouts, more sizes, better hook formulas, translations. Keep it dependency-light and licence-clean.

MIT licensed (see `LICENSE`). Fonts are under the SIL OFL (see `fonts/README.md`). Example photos are by their credited authors under their own CC/PD licences.
