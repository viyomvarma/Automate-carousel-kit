#!/usr/bin/env node
// news-carousel-kit renderer
// Usage: node src/render.js <post.json> <out_dir> [--brand brand.json] [--size feed|story]
//   feed  = 1080x1350 (Instagram 4:5 carousel)
//   story = 1080x1920 (TikTok photo mode, Reels/Stories 9:16)
// Turns one post (JSON) into PNG slides in your brand style.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : def; };
const BRAND_FILE = opt('--brand', path.join(ROOT, 'brand', 'brand.json'));
const SIZE = opt('--size', 'feed');
const W = 1080, H = SIZE === 'story' ? 1920 : 1350;
const BRAND = Object.assign({
  name: 'YOUR BRAND', handle: 'yourhandle', logo: 'logo.svg', followText: 'FOLLOW',
  colors: { bg: '#0B0F14', fg: '#FFFFFF', muted: '#8A96A3', up: '#00C805', down: '#FF3B30', gold: '#FFC800', line: '#1E2731' }
}, fs.existsSync(BRAND_FILE) ? JSON.parse(fs.readFileSync(BRAND_FILE, 'utf8')) : {});
const C = BRAND.colors;
const font = (f) => 'data:font/ttf;base64,' + fs.readFileSync(path.join(ROOT, 'fonts', f)).toString('base64');
const logoPath = path.resolve(path.dirname(BRAND_FILE), BRAND.logo);
const LOGO = fs.existsSync(logoPath) ? fs.readFileSync(logoPath, 'utf8') : '';

const mime = (f) => /\.png$/i.test(f) ? 'image/png' : /\.webp$/i.test(f) ? 'image/webp' : 'image/jpeg';
// image: a local file path (relative to the post JSON) or an https URL
const imgSrc = (s, base) => !s ? '' : /^https?:/.test(s) ? s :
  `data:${mime(s)};base64,` + fs.readFileSync(path.resolve(base, s)).toString('base64');
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// **word** -> gold highlight, ++word++ -> green, --word-- -> red
const fmt = (s) => esc(s)
  .replace(/\*\*(.+?)\*\*/g, '<span class="gold">$1</span>')
  .replace(/\+\+(.+?)\+\+/g, '<span class="up">$1</span>')
  .replace(/--(.+?)--/g, '<span class="down">$1</span>')
  .replace(/\n/g, '<br>');

const CSS = `
@font-face{font-family:Anton;src:url(${font('Anton-Regular.ttf')})}
@font-face{font-family:Inter;src:url(${font('Inter.ttf')});font-weight:100 900}
*{margin:0;padding:0;box-sizing:border-box}
:root{--bg:${C.bg};--fg:${C.fg};--muted:${C.muted};--up:${C.up};--down:${C.down};--gold:${C.gold};--line:${C.line}}
body{width:${W}px;height:${H}px;background:var(--bg);color:var(--fg);font-family:Inter;overflow:hidden}
.slide{position:relative;width:${W}px;height:${H}px;padding:96px 88px 0;display:flex;flex-direction:column}
.grid{position:absolute;inset:0;background-image:linear-gradient(var(--line) 1px,transparent 1px),linear-gradient(90deg,var(--line) 1px,transparent 1px);background-size:90px 90px;opacity:.35;pointer-events:none}
.top{display:flex;align-items:center;justify-content:space-between;position:relative}
.brand{display:flex;align-items:center;gap:14px;font-weight:800;letter-spacing:.08em;font-size:26px}
.brand svg{width:52px;height:52px}
.tag{font-weight:800;font-size:24px;letter-spacing:.12em;padding:10px 20px;border-radius:8px;background:var(--down);color:#fff}
.tag.up{background:var(--up);color:#04140a}.tag.gold{background:var(--gold);color:#1a1300}.tag.neutral{background:#26313d}
.main{flex:1;display:flex;flex-direction:column;justify-content:center;position:relative}
h1{font-family:Anton;font-weight:400;text-transform:uppercase;line-height:1.02;letter-spacing:.005em;text-shadow:0 3px 14px rgba(0,0,0,.85)}
.hook h1{font-size:118px}
.big{font-family:Anton;font-size:230px;line-height:1;margin-bottom:28px}
.sub{font-size:40px;line-height:1.35;color:#fff;margin-top:36px;font-weight:600;text-shadow:0 2px 10px rgba(0,0,0,.9)}
.content h1{font-size:84px;margin-bottom:40px}
.body{font-size:44px;line-height:1.4;font-weight:600;color:#fff;text-shadow:0 2px 10px rgba(0,0,0,.9)}
.body p+p{margin-top:28px}
.stat{display:flex;gap:28px;margin-top:44px}
.stat div{flex:1;border:2px solid var(--line);border-radius:18px;padding:26px 28px;background:#0F151C}
.stat b{display:block;font-family:Anton;font-weight:400;font-size:72px;line-height:1.05}
.stat span{font-size:28px;color:#E3E8ED;font-weight:700}
.gold{color:var(--gold)}.up{color:var(--up)}.down{color:var(--down)}
.foot{height:120px;display:flex;align-items:center;justify-content:space-between;font-size:26px;color:var(--muted);font-weight:600;position:relative;border-top:2px solid var(--line)}
.swipe{color:var(--fg);font-weight:800;letter-spacing:.06em}
.src{font-size:26px;color:#C9D1D9;margin-top:40px;text-shadow:0 1px 6px rgba(0,0,0,.9)}
.photo{position:absolute;left:0;right:0;top:0;height:760px;background-size:cover;background-position:center 20%}
.photo::after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(11,15,20,.55) 0%,rgba(11,15,20,0) 30%,rgba(11,15,20,.35) 60%,#0B0F14 100%)}
.hook.has-photo{justify-content:flex-end;padding-bottom:40px}
.hook.has-photo h1{font-size:104px}
.hook.has-photo .big{font-size:150px;margin-bottom:12px}
.credit{position:absolute;right:88px;top:700px;font-size:18px;color:rgba(255,255,255,.7);z-index:1}
.inline-photo{width:100%;height:420px;border-radius:22px;background-size:cover;background-position:center 25%;margin-bottom:40px;position:relative}
.inline-photo .credit{top:auto;bottom:10px;right:16px}
.full{position:absolute;inset:0;background-size:cover;background-position:center 25%}
.full::after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.45) 0%,rgba(0,0,0,0) 18%,rgba(0,0,0,0) 28%,rgba(6,9,13,.93) 50%,#06090D 100%)}
.pslide{position:relative;width:${W}px;height:${H}px;padding:0 72px;display:flex;flex-direction:column;justify-content:flex-end}
.pslide .ptop{position:absolute;top:56px;left:72px;right:72px;display:flex;justify-content:space-between;align-items:center;z-index:2}
.pslide .pbrand{display:flex;align-items:center;gap:12px;font-weight:800;letter-spacing:.08em;font-size:24px;text-shadow:0 2px 8px rgba(0,0,0,.6)}
.pslide .pbrand svg{width:46px;height:46px}
.cat{position:relative;display:inline-block;font-weight:800;font-size:26px;letter-spacing:.04em;padding:8px 18px;border-radius:8px;background:var(--up);color:#04140a;margin-bottom:22px;width:fit-content}
.cat.down{background:var(--down);color:#fff}.cat.gold{background:var(--gold);color:#1a1300}.cat.neutral{background:#26313d;color:#fff}
.breaking{position:relative;display:block;font-family:Inter;font-weight:900;font-size:92px;letter-spacing:.04em;color:#fff;background:var(--down);border-radius:60px;padding:6px 0 10px;text-align:center;margin-bottom:34px;box-shadow:0 10px 30px rgba(0,0,0,.4)}
.ph1{font-family:Inter;font-weight:800;font-size:74px;line-height:1.08;letter-spacing:-.015em;position:relative;text-shadow:0 3px 14px rgba(0,0,0,.85)}
.ph1.caps{font-family:Anton;font-weight:400;font-size:112px;line-height:1.0;text-transform:uppercase;letter-spacing:0}
.pbody{font-family:Inter;font-weight:600;font-size:46px;line-height:1.3;position:relative;color:#fff;text-shadow:0 2px 10px rgba(0,0,0,.95)}
.pbody p+p{margin-top:22px}
.pstats{display:flex;gap:22px;margin-top:30px;position:relative}
.pstats div{flex:1;background:rgba(15,21,28,.85);border:2px solid rgba(255,255,255,.12);border-radius:18px;padding:20px 24px}
.pstats b{display:block;font-family:Anton;font-weight:400;font-size:66px;line-height:1.05}
.pstats span{font-size:26px;color:#E3E8ED;font-weight:700}
.pfoot{position:relative;height:150px;display:flex;align-items:center;justify-content:space-between;font-size:24px;color:#B8C2CC;font-weight:700;letter-spacing:.06em}
.pcredit{position:absolute;top:118px;right:72px;font-size:18px;color:rgba(255,255,255,.75);z-index:2;text-shadow:0 1px 4px rgba(0,0,0,.8)}
.bgblur{position:absolute;inset:-60px;background-size:cover;background-position:center 25%;filter:blur(18px) brightness(.38) saturate(1.05)}
.bgshade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(6,9,13,.6),rgba(6,9,13,.5) 40%,rgba(6,9,13,.8))}
.slide .main,.slide .top,.slide .foot{z-index:1}
.stat div{background:rgba(15,21,28,.78)!important;border-color:rgba(255,255,255,.12)!important}
.xfoot{height:150px;display:flex;align-items:center;justify-content:space-between;position:relative;border-top:none!important}
.xh{font-size:28px;font-weight:800;letter-spacing:.06em;color:#E8EDF2;text-shadow:0 1px 6px rgba(0,0,0,.7)}
.xswipe{width:25%;text-align:right;font-family:Anton;font-size:54px;letter-spacing:.04em;color:#fff;text-shadow:0 2px 10px rgba(0,0,0,.6);white-space:nowrap}
.xswipe b{font-family:Inter;font-weight:900;color:var(--up)}
.cta h1{font-size:104px;text-align:center}
.cta .sub{text-align:center}
.cta .logo{width:220px;height:220px;margin:0 auto 50px}
.cta .logo svg{width:100%;height:100%}
.pill{margin:56px auto 0;font-weight:800;font-size:34px;padding:22px 40px;border-radius:60px;border:3px solid var(--up);color:var(--up);width:fit-content}
`;

// Footer: brand name on the left, a big SWIPE → block over the right 25% (none on the last slide)
const footer = (post, i, n, cls) => `<div class="${cls} xfoot"><span class="xh">${esc(post.brandHandle)}</span>${
  i < n - 1 ? '<span class="xswipe">SWIPE <b>→</b></span>' : ''}</div>`;

function photoSlide(post, s, i, n, img) {
  const top = `<div class="ptop"><div class="pbrand">${LOGO}${esc(BRAND.name.toUpperCase())}</div></div>${s.credit ? `<div class="pcredit">Photo: ${esc(s.credit)}</div>` : ''}`;
  const foot = footer(post, i, n, 'pfoot');
  const pill = s.tag && !s.breaking ? `<div class="cat ${s.tagColor || ''}">${esc(s.tag)}</div>` : '';
  let mid;
  if (s.type === 'hook') {
    mid = `${s.breaking ? '<div class="breaking">BREAKING</div>' : pill}<div class="ph1 ${s.caps === false ? '' : 'caps'}">${fmt(s.title)}</div>`;
  } else {
    mid = `${pill}${s.title ? `<div class="ph1" style="font-size:60px;margin-bottom:20px">${fmt(s.title)}</div>` : ''}<div class="pbody">${(s.body || []).map((p) => `<p>${fmt(p)}</p>`).join('')}</div>${
      s.stats ? `<div class="pstats">${s.stats.map((x) => `<div><b class="${x.color || ''}">${esc(x.value)}</b><span>${esc(x.label)}</span></div>`).join('')}</div>` : ''}${
      s.source ? `<div class="src" style="position:relative;margin-top:24px">Source: ${esc(s.source)}</div>` : ''}`;
  }
  return `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}${SIZE === 'story' ? '.pslide,.slide{padding-bottom:260px}' : ''}</style></head><body><div class="pslide"><div class="full" style="background-image:url('${img}')"></div>${top}${mid}${foot}</div></body></html>`;
}

function slideHTML(post, s, i, n, base) {
  if (s.image && s.type !== 'cta' && s.layout !== 'inset') return photoSlide(post, s, i, n, imgSrc(s.image, base));
  const img = imgSrc(s.image, base);
  const credit = s.credit ? `<div class="credit">Photo: ${esc(s.credit)}</div>` : '';
  const header = `<div class="top" style="z-index:2"><div class="brand">${LOGO}${esc(BRAND.name.toUpperCase())}</div>${
    s.tag ? `<div class="tag ${s.tagColor || ''}">${esc(s.tag)}</div>` : ''}</div>`;
  const foot = footer(post, i, n, 'foot');
  // every non-photo slide gets the post's photo as a blurred, darkened background
  const bgImg = imgSrc(s.bg || post.bg || (post.slides.find((x) => x.image) || {}).image, base);
  const bg = bgImg ? `<div class="bgblur" style="background-image:url('${bgImg}')"></div><div class="bgshade"></div>` : '<div class="grid"></div>';
  let inner = '';
  if (s.type === 'hook') {
    inner = `${img ? `<div class="photo" style="background-image:url('${img}')"></div>${credit}` : ''}<div class="main hook${img ? ' has-photo' : ''}">${s.big ? `<div class="big ${s.bigColor || 'gold'}">${esc(s.big)}</div>` : ''}
      <h1>${fmt(s.title)}</h1>${s.sub ? `<div class="sub">${fmt(s.sub)}</div>` : ''}</div>`;
  } else if (s.type === 'cta') {
    inner = `<div class="main cta"><div class="logo">${LOGO}</div><h1>${fmt(s.title)}</h1>
      ${s.sub ? `<div class="sub">${fmt(s.sub)}</div>` : ''}<div class="pill">${esc(BRAND.followText)} ${esc(post.brandHandle).toUpperCase()}</div></div>`;
  } else {
    inner = `<div class="main content">${img ? `<div class="inline-photo" style="background-image:url('${img}')">${credit}</div>` : ''}<h1>${fmt(s.title)}</h1><div class="body">${
      (s.body || []).map((p) => `<p>${fmt(p)}</p>`).join('')}</div>${
      s.stats ? `<div class="stat">${s.stats.map((x) => `<div><b class="${x.color || ''}">${esc(x.value)}</b><span>${esc(x.label)}</span></div>`).join('')}</div>` : ''}${
      s.source ? `<div class="src">Source: ${esc(s.source)}</div>` : ''}</div>`;
  }
  return `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}${SIZE === 'story' ? '.pslide,.slide{padding-bottom:260px}' : ''}</style></head><body><div class="slide">${bg}${header}${inner}${foot}</div></body></html>`;
}

(async () => {
  const [inFile, outDir] = args;
  if (!inFile || !outDir) { console.error('Usage: node src/render.js <post.json> <out_dir> [--brand brand.json] [--size feed|story]'); process.exit(1); }
  const post = JSON.parse(fs.readFileSync(inFile, 'utf8'));
  post.handle = post.handle || BRAND.handle;
  post.brandHandle = post.brandHandle || BRAND.handle;
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  const n = post.slides.length;
  for (let i = 0; i < n; i++) {
    await page.setContent(slideHTML(post, post.slides[i], i, n, path.dirname(path.resolve(inFile))));
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(outDir, `slide-${String(i + 1).padStart(2, '0')}.png`) });
  }
  await browser.close();
  console.log(`rendered ${n} slides -> ${outDir}`);
})();
