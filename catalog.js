'use strict';
// This module is shared by the site and the optional data checker.
function tokyoDate(now = new Date()) {
  return new Date(now.getTime() + 9 * 3600000).toISOString().slice(0,10);
}
function catalog(data, today = tokyoDate()) {
  const check = (ok, message) => { if (!ok) throw new Error(message); };
  const dateOK = s => /^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s)) &&
      new Date(s).toISOString().slice(0,10) === s;
  // Images must be local files with an image extension, so data can never point at scripts or pages.
  const imageOK = s => typeof s === 'string' && s.length <= 200 && /^assets\/[^\s"'<>\\()?#%&;:`]+\.(webp|png|jpe?g|gif|avif|svg)$/i.test(s) && !s.includes('..') && !s.includes('//');
  // Outbound links must be https and point only at the circle's own accounts.
  const linkOK = u => typeof u === 'string' && u.length <= 200 && (/^https:\/\/(dreamfrag\.booth\.pm|x\.com|www\.nicovideo\.jp|www\.pixiv\.net)\/[A-Za-z0-9\/_.-]*$/.test(u) || /^https:\/\/www\.youtube\.com\/watch\?v=[A-Za-z0-9_-]{11}$/.test(u));
  const textOK = s => typeof s === 'string' && s.trim();
  const priceOK = p => p == null || (typeof p === 'number' && Number.isFinite(p) && p >= 0) || typeof p === 'string';
  const optionalText = ['summary','tagline','english','alt','heroAlt','titleScreenAlt','storyNote','platform','label','status','space','venue','description','report','body','category','role','title','name'];
  const ids = new Set(['top','home','news','works','circle','event','page','nav','book','star','caption','nearest','featured','slide-status','error','results','fallback']);
  for(const name of ['works','events','members','news','banners']) {
    check(Array.isArray(data[name]), name+'.json は配列にしてください');
    for(const [i,row] of data[name].entries()) {
      check(row && typeof row==='object', name+' の '+(i+1)+' 件目を確認してください');
      const key = name+'.json '+(row.id || (i+1)+'件目');
      if(['works','events','members'].includes(name)){
        check(/^[a-z][a-z0-9-]{0,63}$/.test(row.id||'') && !ids.has(row.id) && !row.id.startsWith('chapter-'),key+' のIDが不正または重複しています');
        ids.add(row.id);
      }
      for(const field of optionalText) {
        if(row[field] != null) check(typeof row[field]==='string',key+' の '+field+' は文字列にしてください');
      }
      for(const field of ['image','hero','catalog','peek','titleScreen']) {
        if(row[field]) check(imageOK(row[field]),key+' の '+field+' は assets/ から始めてください');
      }
      if(row.lines) check(Array.isArray(row.lines) && row.lines.length && row.lines.every(textOK),key+' の lines を確認してください');
      if(name==='works'||name==='news')check(dateOK(row.date)&&textOK(row.title),key+' の日付またはタイトルを確認してください');
      if(name==='works') {
        check(textOK(row.genre)&&textOK(row.status)&&imageOK(row.image),key+' のジャンル・状態・画像を確認してください');
        check(!row.releaseYear || /^\d{4}$/.test(row.releaseYear),key+' の発売年を確認してください');
        check(priceOK(row.price),key+' の価格を確認してください');
        check((row.links||[]).every(l=>l&&textOK(l.label)&&linkOK(l.url)),key+' の links を確認してください（https の公式ページのみ）');
        for(const field of ['accent','background']) if(row[field])check(/^#[0-9a-f]{6}$/i.test(row[field]),key+' の色を確認してください');
        check((row.story||[]).every(textOK) && (row.features||[]).every(f=>textOK(f.title)&&textOK(f.text)&&(!f.image||(imageOK(f.image)&&textOK(f.alt)))),key+' の作品紹介を確認してください');
        check((row.characters||[]).every(c=>textOK(c.name)&&(!c.image||imageOK(c.image))),key+' のキャラクターを確認してください');
      }
      if(name==='events') {
        const start = row.date?.length===7 ? row.date+'-01' : row.date;
        check(textOK(row.name)&&dateOK(start)&&(!row.endDate||(dateOK(row.endDate)&&row.endDate>=start)),key+' の名称または日程を確認してください');
        check(Array.isArray(row.items||[]) && (row.items||[]).every(i=>i&&typeof i==='object'&&priceOK(i.price)&&(i.name==null||typeof i.name==='string')), key+' の頒布物を確認してください');
      }
      if(name==='members') check(textOK(row.name)&&textOK(row.role)&&imageOK(row.image)&&(!row.color||/^#[0-9a-f]{6}$/i.test(row.color)),key+' のメンバー情報を確認してください');
      if(name==='news') check(row.category && (row.workId||row.eventId||row.body),key+' に分類と本文またはリンク先を指定してください');
    }
  }
  const byDate = (a,b)=> b.date.localeCompare(a.date);
  const works = [...data.works].sort(byDate), news = [...data.news].sort(byDate);
  const events = data.events.map(event=>({
    ...event,
    past: (event.endDate || (event.date.length===7 ? event.date+'-31' : event.date)) < today
  }));
  const upcoming = events.filter(e=>!e.past).sort((a,b)=>a.date.localeCompare(b.date));
  const past = events.filter(e=>e.past).sort(byDate);
  const work = id => works.find(w=>w.id===id);
  const event = id => events.find(e=>e.id===id);
  for(const item of [...news,...data.banners,...events.flatMap(e=>e.items||[])]) {
    if(item.workId)check(work(item.workId),'存在しない作品ID '+item.workId);
    if(item.eventId)check(event(item.eventId),'存在しないイベントID '+item.eventId);
  }
  for(const e of events) for(const i of e.items||[])check(i.workId||textOK(i.name),e.id+' の頒布物に名前か作品IDが必要です');
  const slides = [];
  for(const b of data.banners) {
    const w=b.latest ? works[0] : work(b.workId), ev=event(b.eventId);
    if(ev?.past || (b.latest && !w)) continue;
    check(w||ev,'バナーのリンク先を確認してください');
    slides.push({...b,work:w,event:ev});
  }
  if(!slides.length && works.length) slides.push({work:works[0]});
  return {works,news,upcoming,past,work,event,slides,members:data.members};
}
// The first banner image. index.html preloads it; check.cjs keeps that preload in sync.
function heroImage(slide = {}) {
  return slide.image || slide.work?.hero || slide.work?.image || slide.event?.image || 'assets/sky.webp';
}
const dataNames = ['works','events','members','news','banners'];
// In the browser, start downloading the data as soon as this small file runs, before site.js arrives.
if(typeof window !== 'undefined') {
  window.siteData = Promise.all(dataNames.map(async name=>{
    const file='data/'+name+'.json';
    try {
      const res=await fetch(file,{cache:'no-cache',mode:'same-origin',credentials:'omit',referrerPolicy:'no-referrer'});
      if(!res.ok)throw Error(res.status);
      return [name,await res.json()];
    }catch(error){throw Error(file+' を確認してください。'+error.message)}
  })).then(Object.fromEntries);
  window.siteData.catch(()=>{});
}
if(typeof module !== 'undefined') module.exports={catalog,tokyoDate,heroImage};
