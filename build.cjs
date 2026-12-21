'use strict';
// Generates the static (no-JavaScript) side of the site from data/*.json. No packages needed.
//   - work/<id>/index.html and event/<id>/index.html : share pages with their own preview (OGP) and readable text
//   - the <noscript> block and preview tags in index.html (between the "static" markers)
//   - sitemap.xml and robots.txt
// `node check.cjs` reports files that are out of date; `node check.cjs --update` rewrites them.
// Nothing here depends on today's date, so the output only changes when data/ or this file changes.
const fs = require('node:fs');
const path = require('node:path');
const SITE = 'https://chogeru.github.io/FantasyAkashicRecords/';
const NAME = '-理想の欠片-';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const para = s => esc(s).replaceAll('\n', '<br>');
const flat = s => String(s ?? '').replace(/\s+/g, ' ').trim();
const clip = (s, n = 110) => { const t = [...flat(s)]; return t.length > n ? t.slice(0, n - 1).join('') + '…' : t.join(''); };
const plain = s => String(s ?? '').replace(/[\[\]]/g, '');
const dateText = e => e.date.replaceAll('-', '.') + (e.endDate && e.endDate !== e.date ? ' 〜 ' + e.endDate.replaceAll('-', '.') : '');
const price = p => p === 0 ? '無料' : typeof p === 'number' ? p.toLocaleString('ja-JP') + '円' : p || '未定';

function build(root, db, data) {
  const exists = f => fs.existsSync(path.join(root, f));
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const csp = html.match(/<meta http-equiv="Content-Security-Policy"[^>]*>/)[0];
  // Preview image: assets/og-<id>.jpg (1200x630) if present, otherwise the site-wide one.
  const ogImage = id => exists('assets/og-' + id + '.jpg') ? 'assets/og-' + id + '.jpg' : 'assets/og-site.jpg';
  const out = new Map();

  const head = (o) => `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${csp}
<meta name="referrer" content="strict-origin-when-cross-origin">
<title>${esc(o.title)}</title>
<meta name="description" content="${esc(o.desc)}">
<meta name="theme-color" content="#151235">
<link rel="canonical" href="${SITE}${o.path}">
<meta property="og:site_name" content="${NAME} 公式サイト">
<meta property="og:locale" content="ja_JP">
<meta property="og:type" content="${o.path ? 'article' : 'website'}">
<meta property="og:title" content="${esc(o.title)}">
<meta property="og:description" content="${esc(o.desc)}">
<meta property="og:url" content="${SITE}${o.path}">
<meta property="og:image" content="${SITE}${o.image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(o.imageAlt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(o.title)}">
<meta name="twitter:description" content="${esc(o.desc)}">
<meta name="twitter:image" content="${SITE}${o.image}">`;

  const dl = rows => '<dl>' + rows.filter(Boolean).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join('') + '</dl>';
  const shell = (o, body) => head(o) + `
<link rel="icon" href="../../assets/book.svg" type="image/svg+xml">
<style>body{margin:0;background:#100e2b;color:#fff;font:16px/1.9 "Noto Serif JP","Hiragino Mincho ProN","Yu Mincho",serif}main{max-width:44rem;margin:0 auto;padding:12vh 6% 10vh}h1{font-size:1.9rem;line-height:1.4;margin:.2em 0}h2{font-size:1.2rem;margin:2em 0 .4em;color:#ffe1a7}a{color:#ffe1a7}dt{color:#ffe1a7;margin-top:.8em}dd{margin:0}small{opacity:.8}img{max-width:100%;height:auto;border-radius:6px}</style>
<script src="../../go.js" defer></script>
</head>
<body>
<main>
<p><small>${NAME}</small></p>
${body}
<p><a href="../../#${o.path.replace(/\/$/, '')}">サイトで見る</a>　<a href="../../">トップページ</a></p>
</main>
</body>
</html>
`;

  for (const w of db.works) {
    const related = [...db.upcoming, ...db.past].filter(e => e.items?.some(i => i.workId === w.id));
    const body = `<h1>${esc(plain(w.title))}</h1>
${w.english ? `<p><small>${esc(w.english)}</small></p>` : ''}
${w.tagline ? `<p>${esc(w.tagline)}</p>` : ''}
<p><img src="../../${esc(w.titleScreen || w.image)}" alt="${esc(w.titleScreen ? w.titleScreenAlt : w.alt)}" width="640"></p>
<p>${para(w.summary)}</p>
${w.story?.length ? '<h2>あらすじ</h2>' + w.story.map(p => `<p>${para(p)}</p>`).join('') + (w.storyNote ? `<p><small>${para(w.storyNote)}</small></p>` : '') : ''}
${w.features?.length ? '<h2>作品紹介</h2>' + w.features.map(f => `<h3>${esc(f.title)}</h3><p>${para(f.text)}</p>`).join('') : ''}
<h2>頒布情報</h2>
${dl([['ジャンル', esc(w.genre)], ['頒布状況', esc(w.status)], w.releaseYear && ['発売年', esc(w.releaseYear) + '年'],
      ['対応環境', esc(w.platform || '調整中')], ['価格', esc(price(w.price))],
      w.links?.length && ['販売ページ', w.links.map(l => `<a href="${esc(l.url)}" rel="noopener noreferrer">${esc(l.label)}</a>`).join('　')]])}
${related.length ? '<h2>関連イベント</h2><ul>' + related.map(e => `<li><a href="../../event/${esc(e.id)}/">${esc(e.name)}（${esc(e.label || dateText(e))}）</a></li>`).join('') + '</ul>' : ''}`;
    out.set(`work/${w.id}/index.html`, shell({
      title: `${plain(w.title)}｜${NAME}`, desc: clip(w.tagline ? w.tagline + ' ' + w.summary : w.summary),
      path: `work/${w.id}/`, image: ogImage(w.id), imageAlt: `${plain(w.title)}のイメージ画像`
    }, body));
  }

  for (const e of [...db.upcoming, ...db.past]) {
    const body = `<h1>${esc(e.name)}</h1>
<p>${esc(e.label || dateText(e))}　/　${esc(e.status || '')}</p>
<p>${para(e.description)}</p>${e.report ? `<p>${para(e.report)}</p>` : ''}
${dl([['日程', esc(dateText(e)) + (e.date.length === 7 ? '（日付未定）' : '')], e.venue && ['会場', esc(e.venue)], ['スペース', esc(e.space || '未定')]])}
${(e.items || []).length ? '<h2>頒布物</h2><ul>' + e.items.map(i => {
      const w = i.workId && db.work(i.workId);
      return `<li>${w ? `<a href="../../work/${esc(w.id)}/">${esc(plain(i.name || w.title))}</a>` : esc(i.name)}　${esc(price(i.price ?? w?.price))}</li>`;
    }).join('') + '</ul>' : ''}`;
    out.set(`event/${e.id}/index.html`, shell({
      title: `${e.name} ${e.label || dateText(e)}｜${NAME}`, desc: clip(e.description || e.report),
      path: `event/${e.id}/`, image: ogImage(e.id), imageAlt: `${e.name}のイメージ画像`
    }, body));
  }

  // Readable copy of the front page for visitors and crawlers without JavaScript.
  const news = db.news.map(n => {
    const url = n.workId ? `work/${n.workId}/` : n.eventId ? `event/${n.eventId}/` : '';
    return `<li><time datetime="${esc(n.date)}">${esc(n.date.replaceAll('-', '.'))}</time>　${esc(n.category)}　<strong>${esc(n.title)}</strong>` +
      (n.body ? `<br>${para(n.body)}` : '') + (url ? `　<a href="${url}">詳細</a>` : '') + '</li>';
  }).join('\n');
  const works = db.works.map(w => `<li><a href="work/${esc(w.id)}/">${esc(plain(w.title))}</a>　${esc(w.genre)}／${esc(w.status)}</li>`).join('\n');
  const events = [...db.upcoming, ...db.past].map(e => `<li><a href="event/${esc(e.id)}/">${esc(e.name)}</a>　${esc(e.label || dateText(e))}</li>`).join('\n');
  const members = db.members.map(m => `<li>${esc(m.role)}　${esc(m.name)}</li>`).join('\n');
  const noscript = `<!--fallback:start-->
<noscript><style>#fallback{display:block!important;visibility:visible!important;animation:none!important}</style></noscript>
<div id="fallback" hidden>
<p>${NAME}は、ノベルゲームを中心に制作する同人サークルです。お使いの環境ではサイトを完全に表示できないため、簡易版を表示しています。</p>
<h2>お知らせ</h2><ul>
${news}
</ul>
<h2>作品紹介</h2><ul>
${works}
</ul>
<h2>イベント</h2><ul>
${events}
</ul>
<h2>サークル</h2><ul>
${members}
</ul>
<p><a href="https://x.com/fragments93" rel="noopener noreferrer">X（公式）</a>　<a href="https://dreamfrag.booth.pm/" rel="noopener noreferrer">BOOTH</a>　<a href="https://www.nicovideo.jp/user/86051361/timeline/video" rel="noopener noreferrer">ニコニコ動画</a>　<a href="https://www.pixiv.net/users/35667807" rel="noopener noreferrer">pixiv</a></p>
</div>
<!--fallback:end-->`;
  const social = `<!--social:start-->
<link rel="canonical" href="${SITE}">
<meta property="og:site_name" content="${NAME} 公式サイト">
<meta property="og:locale" content="ja_JP">
<meta property="og:type" content="website">
<meta property="og:title" content="${NAME} 公式サイト">
<meta property="og:description" content="同人サークル「${NAME}」の作品紹介とイベント情報">
<meta property="og:url" content="${SITE}">
<meta property="og:image" content="${SITE}assets/og-site.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="星空の下、光を放つ本を開くMKTkakumeiと、背中を合わせて振り向くAbubu831">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${NAME} 公式サイト">
<meta name="twitter:description" content="同人サークル「${NAME}」の作品紹介とイベント情報">
<meta name="twitter:image" content="${SITE}assets/og-site.jpg">
<!--social:end-->`;
  let next = html;
  const swap = (re, text, fallback) => { next = re.test(next) ? next.replace(re, () => text) : fallback(next); };
  swap(/<!--social:start-->[\s\S]*?<!--social:end-->/, social,
       h => h.replace(/<meta property="og:[^>]*>\n/g, '').replace('<link rel="icon"', social + '\n<link rel="icon"'));
  swap(/<!--fallback:start-->[\s\S]*?<!--fallback:end-->/, noscript, h => h.replace(/<noscript>[\s\S]*?<\/noscript>/, () => noscript));
  out.set('index.html', next);

  const urls = ['', ...db.works.map(w => `work/${w.id}/`), ...[...db.upcoming, ...db.past].map(e => `event/${e.id}/`)];
  out.set('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls.map(u => `<url><loc>${SITE}${u}</loc></url>`).join('\n') + '\n</urlset>\n');
  out.set('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}sitemap.xml\n`);
  return out;
}

// Returns the files that differ from what is on disk; writes them when write is true.
function run(root, db, data, write) {
  const stale = [];
  for (const [file, text] of build(root, db, data)) {
    const full = path.join(root, file);
    if (fs.existsSync(full) && fs.readFileSync(full, 'utf8') === text) continue;
    stale.push(file);
    if (write) { fs.mkdirSync(path.dirname(full), { recursive: true }); fs.writeFileSync(full, text); }
  }
  return stale;
}
module.exports = { run, build, SITE };
