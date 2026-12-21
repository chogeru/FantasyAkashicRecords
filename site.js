'use strict';
const el = s => document.querySelector(s);
const all = s => Array.from(document.querySelectorAll(s));
const header = el('header'), menu = el('.hamburger');
const main = el('#home'), page = el('#page'), links = all('#nav a');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const siteTitle = document.title;
const closeMenu = () => {
  header.classList.remove('open');
  menu.setAttribute('aria-expanded', 'false');
};
menu.addEventListener('click', () => {
  menu.setAttribute('aria-expanded', header.classList.toggle('open'));
  if (header.classList.contains('open')) links[0].focus({preventScroll:true});
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && header.classList.contains('open')) {
    closeMenu();
    menu.focus();
  }
});
document.addEventListener('click', e => {
  if(!header.contains(e.target) || e.target.closest('a')) closeMenu();
});
header.addEventListener('focusout', e => {
  if(e.relatedTarget && !header.contains(e.relatedTarget)) closeMenu();
});
matchMedia('(min-width:931px)').addEventListener('change', closeMenu);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lines = value => esc(value).replaceAll('\n','<br>');
// Lazy images yield bandwidth to the main banner, fonts and anything already on screen.
const art = (src,alt='',cls='')=>src ? `<img class="${cls}" src="${esc(src)}" alt="${esc(alt)}" loading="lazy" fetchpriority="low">` : '';
const heading = (en,ja) => `<h2 class="section-title"><span>${en}</span>${ja}</h2>`;
const link = (href,label,cls='') => `<a class="${cls}" href="#${esc(href)}">${esc(label)}</a>`;
const workURL = w => 'work/'+w.id;
const eventURL = e => 'event/'+e.id;
const dateText = e => e.date.replaceAll('-','.')+(e.endDate && e.endDate!==e.date ? ' 〜 '+e.endDate.replaceAll('-','.'):'');
const eventLabel = e => e.label || dateText(e);
const status = e => e.past ? '開催終了' : e.status || '出展予定';
const price = p => p===0 ? '無料' : typeof p==='number' ? p.toLocaleString('ja-JP')+'円' : p||'未定';
const row = (name,value)=>`<dt>${esc(name)}</dt><dd>${value}</dd>`;
const empty = text=>`<p class="empty">${esc(text)}</p>`;
const splitTitle = (name,parts) => {
  const words=parts || (name.length<=7 ? [name] : [name.slice(0,Math.ceil(name.length/2)),name.slice(Math.ceil(name.length/2))]);
  const max=Math.max(...words.map(s=>[...s.replace(/[\[\]]/g,'')].length));
  return words.map(s=>`<span style="font-size:${Math.min(1.03,6.15/max)}em">${esc(s).replace(/\[([^\]]+)\]/g,'<em>$1</em>')}</span>`).join('');
};
let db, slide=0, active=0, currentRoute='', filterState={};
const modal=el('dialog');
function displayImage(src,name,wide=false) {
  if(!src)return;
  modal.classList.toggle('wide',wide);
  el('#caption').textContent=name;
  el('dialog img').src=src;
  el('dialog img').alt=name;
  modal.showModal();
}
el('.close').onclick=()=>modal.close();
modal.onclick=e=>{if(e.target===modal)modal.close()};
function sparkle() {
  for (const box of all('.glints:empty')) {
    for(let i=0;i<38;i++) {
      const point=document.createElement('i');
      const x=Math.random()*100,y=x>53?59+Math.random()*41:Math.random()*100;
      point.style.cssText=`left:${x}%;top:${y}%;width:${4+Math.random()*11}px;animation-delay:-${Math.random()*6}s;animation-duration:${3+Math.random()*4}s`;
      box.appendChild(point);
    }
  }
}
function showSlide(index) {
  const n=db.slides.length;
  slide=n?(index+n)%n:0;
  const b=db.slides[slide]||{}, w=b.work, e=b.event;
  const title=w?.title||e?.name||'-理想の欠片-';
  const cover=el('.visual'),hero=el('.hero');
  cover.src=heroImage(b);
  cover.alt=b.alt||w?.heroAlt||w?.alt||e?.name||'';
  hero.style.setProperty('--gold',w?.accent||'#ffe1a7');
  el('.hero .line-title').textContent=b.title||(w?(w.status==='制作中'?'新作':'')+w.genre: e?status(e):'同人サークル');
  el('.hero h1').innerHTML=splitTitle(title,b.lines||w?.lines);
  el('.hero .roman').textContent=b.english||w?.english||'';
  el('.tagline').textContent=b.tagline||w?.tagline||(e?eventLabel(e):'');
  el('.hero .action').href='#'+(w?workURL(w):e?eventURL(e):'circle');
  el('.hero .action span').textContent=w?'作品サイトへ':e?'イベント詳細へ':'サークル紹介へ';
  el('#slide-status').textContent=title;
  if(el('.slider'))el('.slider').hidden=n<2;
  all('.slider button').forEach((button,i)=>button.setAttribute('aria-pressed',i===slide));
  if(!reduceMotion.matches && !main.hidden) el('.hero-copy').animate([{opacity:.35,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:340});
}
let touch;
el('.hero').addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null},{passive:true});
el('.hero').addEventListener('touchend',e=>{
  if(!touch || db.slides.length<2)return;
  const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY;
  if(Math.abs(dx)>55 && Math.abs(dx)>Math.abs(dy)*1.5)showSlide(slide+(dx<0?1:-1));
  touch=null;
},{passive:true});
function notices(list) {
  return list.map(n=>{
    const body=`<time datetime="${esc(n.date)}">${esc(n.date.replaceAll('-','.'))}</time><span>${esc(n.category)}</span><strong>${esc(n.title)}</strong><i></i>`;
    const url=n.workId?'work/'+n.workId:n.eventId?'event/'+n.eventId:null;
    if(n.body)return `<details><summary>${body}</summary><p>${lines(n.body)} ${url?link(url,'詳細を見る'):''}</p></details>`;
    return `<a href="#${esc(url)}">${body}</a>`;
  }).join('')||empty('現在、お知らせはありません。');
}
function screenShot(w,zoom) {
  return screenImage(w.titleScreen,w.titleScreenAlt || w.title+' タイトル画面',w.title,'タイトル画面',zoom,true);
}
function screenImage(src,alt,title,caption,zoom,priority=false) {
  const label=esc(alt);
  const frame=`<span class="screen-frame"><img src="${esc(src)}" alt="${label}" ${zoom&&priority?'fetchpriority="high"':'loading="lazy"'}></span>`;
  if(!zoom)return frame;
  return `<button type="button" class="screen-zoom" data-zoom="${esc(title)}　${caption}" aria-label="${esc(title)}の${caption}を拡大">
    ${frame}<span class="screen-caption">${caption}<span><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="10" cy="10" r="7"/><path d="M15 15l7 7M6 10h8m-4-4v8"/></svg>拡大する</span></span>
  </button>`;
}
function poster(w) {
  return `<a href="#${workURL(w)}" class="poster${w.titleScreen?' has-screen':''}"><span class="poster-art">${art(w.image,w.titleScreen?'':w.alt)}</span>
    <div><p class="line-title">${esc(w.genre)}・${esc(w.status)}</p><h3>${esc(w.title)}</h3>
    <p>${lines(w.summary)}</p><span class="action"><svg><use href="#book"/></svg>作品サイトへ</span></div>
    ${w.titleScreen?screenShot(w,false):''}
    ${art(db.members[0]?.peek,'','visitor')}</a>`;
}
function workCard(w) {
  return `<a class="tile" href="#${workURL(w)}">${w.titleScreen?art(w.titleScreen,w.titleScreenAlt,'screenshot'):art(w.image,w.alt)}<div>
    <small>${w.releaseYear?esc(w.releaseYear)+'年　':''}${esc(w.genre)}　/　${esc(w.status)}</small>
    <h3>${esc(w.title)}</h3></div></a>`;
}
function eventCard(e) {
  return `<a href="#${eventURL(e)}" class="event-row">${art(e.image||'assets/winter.webp')}
    <div><small>${esc(eventLabel(e))}　/　${esc(status(e))}</small><h3>${esc(e.name)}</h3>
    ${e.space&&e.space!=='未定'?'<p>スペース　'+esc(e.space)+'</p>':''}</div><span>詳細を見る</span></a>`;
}
function itemName(item) {
  const w=db.work(item.workId);
  return w?link(workURL(w),item.name||w.title):esc(item.name);
}
// Artwork further down the page waits for the top banner image, so the banner appears first.
// Anything that comes near the screen before then is loaded immediately, so nothing shows up later than before.
function deferArt(root) {
  const hero=el('.visual');
  if(hero.complete || !('IntersectionObserver' in window))return;
  const held=[...root.querySelectorAll('img[loading="lazy"]')].filter(i=>!i.closest('.hero'));
  if(!held.length)return;
  for(const img of held){img.dataset.src=img.getAttribute('src');img.removeAttribute('src')}
  const release=img=>{if(img.dataset.src){img.src=img.dataset.src;img.removeAttribute('data-src')}};
  const watch=new IntersectionObserver(list=>{
    for(const e of list)if(e.isIntersecting){release(e.target);watch.unobserve(e.target)}
  },{rootMargin:'250px 0px'});
  held.forEach(img=>watch.observe(img));
  const done=()=>{watch.disconnect();held.forEach(release)};
  hero.addEventListener('load',done,{once:true});
  hero.addEventListener('error',done,{once:true});
  setTimeout(done,10000);
}
function home() {
  if(el('.slider'))el('.slider').innerHTML=db.slides.map((s,i)=>`<button data-slide="${i}" aria-label="${esc(s.work?.title||s.event?.name)}のバナー">${esc(s.label||(s.work?'作品':'イベント'))}</button>`).join('');
  showSlide(0);
  el('.notices').innerHTML=notices(db.news.slice(0,4));
  const [first,...more]=db.works.slice(0,3);
  el('#featured').innerHTML=first?poster(first)+(more.length?`<div class="tiles compact">${more.map(workCard).join('')}</div>`:''):empty('作品情報は準備中です。');
  el('.members').innerHTML=db.members.map(m=>`<article id="${esc(m.id)}" style="--tint:${esc(m.color||'#ddd4ff')}">
    <button class="character" data-zoom="${esc(m.name)}" aria-label="${esc(m.name)} のイラストを拡大">${art(m.image,m.alt||m.name)}<i></i></button>
    <h3><small>${esc(m.role)}</small>${esc(m.name)}</h3></article>`).join('');
  const faces=db.members.filter(m=>m.peek).slice(0,2);
  el('.peek-pair').innerHTML=faces.map(m=>`<a href="#${esc(m.id)}" aria-label="${esc(m.role+' '+m.name)} の紹介へ">${art(m.peek)}</a>`).join('');
  el('.return').innerHTML=art(faces[faces.length-1]?.peek)+'PAGE TOP';
  for(const [i,key] of ['left','right'].entries())header.style.setProperty('--'+key,faces[i]?'url("'+faces[i].peek+'")':'none');
  const e=db.upcoming[0];
  el('#nearest').innerHTML=e?`<div class="schedule"><div><p class="line-title">${esc(eventLabel(e))}</p>
    <h3>${link(eventURL(e),e.name)}</h3><p>${lines(e.description)}</p>
    ${link(eventURL(e),'イベント詳細を見る','text-link')}</div>
    <dl>${row('参加状況',esc(status(e)))}${row('スペース',esc(e.space||'未定'))}
    ${row('頒布予定',(e.items||[]).slice(0,2).map(itemName).join('<br>')||'未定')}</dl></div>`:empty('現在、出展予定のイベントはありません。');
}

function feature(f) {
  const copy=`<h3>${esc(f.title)}</h3><p>${lines(f.text)}</p>`;
  if(!f.image)return copy;
  return `<div class="scene has-screen"><div>${copy}</div>${screenImage(f.image,f.alt,f.title,'ゲーム画面',true)}</div>`;
}
function workPage(w) {
  const url=workURL(w);
  const related=[...db.upcoming,...db.past].filter(e=>e.items?.some(i=>i.workId===w.id));
  const chapters=[];
  const chapter=(id,en,ja,body)=>chapters.push({id,en,ja,body});
  if(w.story?.length) chapter('story','Story','あらすじ',
    (w.tagline?`<h3>「${esc(w.tagline.replace(/。$/,''))}」</h3>`:'')+
    w.story.map(p=>`<p>${lines(p)}</p>`).join('')+`<small>${esc(w.storyNote)}</small>`);
  if(w.features?.length || w.summary) chapter('about','About','作品紹介',
    w.features?.length?w.features.map(feature).join(''):`<p>${lines(w.summary)}</p>`);
  if(w.characters?.length) chapter('characters','Characters','登場人物',
    w.characters.map(c=>`<article class="cast">${art(c.image,c.name)}<div><h3>${esc(c.name)}</h3><p>${lines(c.text)}</p></div></article>`).join(''));
  chapter('event','Information','頒布情報',`<dl>${row('タイトル',esc(w.title))}${row('ジャンル',esc(w.genre))}
    ${row('制作','-理想の欠片-')}${row('頒布状況',esc(w.status))}
    ${w.releaseYear?row('発売年',esc(w.releaseYear)+'年'):''}
    ${row('対応環境',esc(w.platform||'調整中'))}${row('価格',esc(price(w.price)))}
    ${w.links?.length?row('販売ページ',w.links.map(l=>`<a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label)}</a>`).join('　')):''}</dl>
    ${related.length?'<h3>関連イベント</h3>'+related.slice(0,3).map(eventCard).join('')+(related.length>3?'<details class="history"><summary>ほかの関連イベント（'+(related.length-3)+'件）</summary>'+related.slice(3).map(eventCard).join('')+'</details>':''):''}`);
  return `<section class="game-cover night${w.titleScreen?' has-screen':''}" style="background-image:linear-gradient(90deg,${w.background||'#100e2b'}f0,${w.background||'#100e2b'}77 58%,#120f3115),url('${esc(w.image)}')">
    <div class="glints" aria-hidden="true"></div><div class="game-title">
    <p class="line-title">-理想の欠片-</p><h1>${splitTitle(w.title,w.lines)}</h1>
    <p>${esc((w.summary||w.tagline||'').split('\n')[0])}</p>
    <nav aria-label="作品ページ内メニュー">${chapters.map(c=>link(url+'/'+c.id,c.ja)).join('')}</nav></div>${w.titleScreen?screenShot(w,true):''}</section>`+
    chapters.map((c,i)=>`<section id="chapter-${c.id}" class="chapter ${i%2?'night':''}"><div class="wrap prose">
      ${heading(c.en,c.ja)}${c.body}</div></section>`).join('')+backLink('works-list','作品一覧へ戻る');
}
function eventPage(e) {
  const items=e.items||[];
  return `<section class="event-cover night"><div class="wrap">
    ${art(e.image||'assets/winter.webp','')}<div><p class="line-title">${esc(status(e))}</p>
    <h1>${esc(e.name)}</h1><p>${esc(eventLabel(e))}</p></div></div></section>
    <section class="wrap prose details">
    ${heading('Event','開催情報')}
    <p>${lines(e.past?e.report:e.description)}</p>
    <dl>${row('日程',esc(dateText(e))+(e.date.length===7?'（日付未定）':''))}
    ${e.venue?row('会場',esc(e.venue)):''}${row('スペース',esc(e.space||'未定'))}</dl>
    ${e.catalog?`<button class="catalog" data-zoom="お品書き">${art(e.catalog,'お品書き')}お品書きを拡大</button>`:''}
    ${items.length?`<h3>${e.past?'頒布物':'頒布予定'}</h3><ul class="items">${items.map(i=>`<li><span>${itemName(i)}</span><b>${esc(price(i.price??db.work(i.workId)?.price))}</b></li>`).join('')}</ul>`:''}
    </section>`+backLink('event-list','イベント一覧へ戻る');
}
function backLink(url,text) {
  return `<div class="back-link">${link(url,text,'index-link')}</div>`;
}
function selectFilter(field,label,options) {
  const values=[...new Set(options.map(String))];
  return `<label>${label}<select name="${field}"><option value="">すべて</option>${values.map(v=>
    `<option value="${esc(v)}" ${filterState[field]===v?'selected':''}>${esc(v)}</option>`).join('')}</select></label>`;
}
const yearOf=w=>String(w.releaseYear||'未定');
function archive(type) {
  const config={
    'works-list':['Works','作品一覧','works'],
    'event-list':['Events','イベント一覧','event'],
    'news-list':['News','お知らせ一覧','news']
  }[type];
  const [en,title,back]=config;
  let fields;
  if(type==='works-list')fields=[
    selectFilter('year','発売年',db.works.map(yearOf).sort().reverse()),
    selectFilter('genre','ジャンル',db.works.map(w=>w.genre)),
    selectFilter('status','頒布状況',db.works.map(w=>w.status))
  ];
  if(type==='event-list')fields=[
    selectFilter('year','開催年',[...db.upcoming,...db.past].map(e=>e.date.slice(0,4)).sort().reverse()),
    selectFilter('period','時期',['出展予定','過去のイベント'])
  ];
  if(type==='news-list')fields=[
    selectFilter('year','掲載年',db.news.map(n=>n.date.slice(0,4))),
    selectFilter('category','カテゴリ',db.news.map(n=>n.category))
  ];
  return `<section class="archive"><div class="night mast">${heading(en,title)}</div>
    <div class="wrap"><form class="filters">${fields.join('')}<button type="reset">条件をクリア</button></form>
    <div id="results" aria-live="polite"></div>${backLink(back,'トップへ戻る')}</div></section>`;
}
function filterResults() {
  const result=el('#results');
  if(!result)return;
  const f=Object.fromEntries(new FormData(el('.filters')));
  const match=(field,value)=>!f[field]||f[field]===value;
  const none=empty('条件に一致する情報はありません。');
  if(currentRoute==='works-list'){
    const list=db.works.filter(w=>match('year',yearOf(w))&&match('genre',w.genre)&&match('status',w.status));
    result.innerHTML=list.length?`<div class="tiles">${list.map(workCard).join('')}</div>`:none;
  } else if(currentRoute==='event-list') {
    const group=(title,events)=>{
      const items=events.filter(e=>match('year',e.date.slice(0,4)));
      if(!match('period',title)||!items.length)return '';
      return `<section><h3 class="group-name">${title}</h3>${items.map(eventCard).join('')}</section>`;
    };
    result.innerHTML=(group('出展予定',db.upcoming)+group('過去のイベント',db.past))||none;
  } else {
    const list=db.news.filter(n=>match('year',n.date.slice(0,4))&&match('category',n.category));
    result.innerHTML=list.length?`<div class="notices">${notices(list)}</div>`:none;
  }
}
function applyFilters(reset) {
  const params=reset?'':new URLSearchParams([...new FormData(el('.filters'))].filter(([,v])=>v)).toString();
  const hash='#'+currentRoute+(params?'?'+params:'');
  history.replaceState(null,'',hash);
  filters[currentRoute]=hash.slice(1);
  filterResults();
}
const filters={};
page.addEventListener('submit',e=>e.preventDefault());
page.addEventListener('change',e=>{if(e.target.closest('.filters'))applyFilters(false)});
page.addEventListener('reset',e=>{
  e.preventDefault();
  for(const s of all('.filters select'))s.value='';
  applyFilters(true);
});
const sections=links.map(link=>el(link.hash));
function updateHeader() {
  header.classList.toggle('solid',scrollY>26);
  if(!main.hidden)active=scrollY+innerHeight>=document.documentElement.scrollHeight-2?4:
    sections.reduce((idx,s,i)=>s.getBoundingClientRect().top<=innerHeight*.36?i:idx,0);
  links.forEach((a,i)=>i===active?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
}
function navigate(hash,click=false) {
  const [path,query]=hash.slice(1).split('?');
  const oldPath={'loop':'work/loop','loop-story':'work/loop/story','loop-about':'work/loop/about','loop-event':'work/loop/event'};
  const route=Object.prototype.hasOwnProperty.call(oldPath,path)?oldPath[path]:path;
  const [kind,id,part]=route.split('/');
  const w=kind==='work'?db.work(id):null, e=kind==='event'?db.event(id):null;
  const list=['works-list','event-list','news-list'].includes(kind);
  const sameWork=w&&page.dataset.key===kind+'/'+id;
  const inHome=!main.hidden;
  currentRoute=route;
  if(modal.open)modal.close();
  main.hidden=Boolean(list||w||e);
  page.hidden=!main.hidden;
  page.style.setProperty('--gold',w?.accent||'#ffe1a7');
  page.style.setProperty('--night',w?.background||'#100e2b');
  let target;
  if(list) {
    active=kind==='works-list'?2:kind==='event-list'?4:1;
    filterState=Object.fromEntries(new URLSearchParams(query));
    filters[kind]=hash.slice(1);
    page.innerHTML=archive(kind);
    filterResults();
    document.title=el('.mast h2').lastChild.textContent+'｜'+siteTitle;
  } else if(w||e) {
    active=w?2:4;
    if(page.dataset.key!==kind+'/'+id)page.innerHTML=w?workPage(w):eventPage(e);
    target=part && document.getElementById('chapter-'+part);
    document.title=(w?.title||e.name)+'｜-理想の欠片-';
  } else {
    target=sections.find(s=>s.id===kind)|| (db.members.some(m=>m.id===kind)?el('#circle'):el('#top'));
    document.title=siteTitle;
  }
  page.dataset.key=w||e?kind+'/'+id:'';
  sparkle();
  const smooth=click&&!reduceMotion.matches&&((inHome&&!main.hidden)||(sameWork&&part));
  const behavior=smooth?'smooth':'instant';
  if(target&&target!==el('#top'))target.scrollIntoView({behavior});
  else window.scrollTo({top:0,behavior});
  if(click){
    const focus=target||page;
    focus.tabIndex=-1;
    focus.focus({preventScroll:true});
  }
  updateHeader();
}
// Discourage casual saving of artwork: no image context menu or drag-out. Text stays selectable.
const isArt=t=>t instanceof HTMLImageElement;
document.addEventListener('contextmenu',e=>{if(isArt(e.target))e.preventDefault()});
document.addEventListener('dragstart',e=>{if(isArt(e.target))e.preventDefault()});
document.addEventListener('click',e=>{
  const zoom=e.target.closest('[data-zoom]');
  if(zoom)return displayImage(zoom.querySelector('img')?.src,zoom.dataset.zoom,zoom.classList.contains('screen-zoom'));
  const button=e.target.closest('[data-slide]');
  if(button)return showSlide(Number(button.dataset.slide));
  const a=e.target.closest('a[href^="#"]');
  if(!a||!db||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;
  e.preventDefault();
  closeMenu();
  const prior=a.closest('.back-link')?filters[a.hash.slice(1)]:null;
  const hash=prior?'#'+prior:a.hash;
  if(location.hash!==hash)history.pushState(null,'',hash);
  navigate(hash,true);
});
async function init() {
  try {
    const data=await window.siteData;
    db=catalog(data);
    home();
    deferArt(main);
    document.body.classList.remove('initial');
    history.scrollRestoration='manual';
    navigate(location.hash);
    addEventListener('popstate',()=>navigate(location.hash));
    let frame=0;
    const queueHeader=()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;updateHeader()})};
    addEventListener('scroll',queueHeader,{passive:true});
    addEventListener('resize',queueHeader);
    document.fonts.ready.then(()=>{if(location.hash&&scrollY>0)navigate(location.hash)});
    let day=tokyoDate();
    setInterval(()=>{
      if(day===tokyoDate())return;
      day=tokyoDate();
      db=catalog(data,day);
      page.dataset.key='';
      home();
      if(main.hidden)navigate(location.hash);
    },60000);
  } catch(err) {
    document.body.classList.remove('initial');
    el('#error').hidden=false;
    if(el('#fallback'))el('#fallback').hidden=false;
    el('#error').textContent=location.protocol==='file:'?'ローカルで確認するには、README の手順でプレビューを起動してください。':'データを読み込めませんでした。'+err.message;
    console.error(err);
  }
}
init();
