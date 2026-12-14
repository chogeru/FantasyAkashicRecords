'use strict';
const el = s => document.querySelector(s);
const all = s => Array.from(document.querySelectorAll(s));
const header = el('header'), menu = el('.hamburger');
const main = el('#home'), game = el('#game'), links = all('#nav a');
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
const sections = links.map(link => el(link.hash));
function updateHeader() {
  header.classList.toggle('solid', window.scrollY > 26);
  const active = main.hidden ? 2 : (window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2) ? 4 : sections.reduce((index, section, i) =>
    section.getBoundingClientRect().top <= window.innerHeight * .36 ? i : index, 0);
  links.forEach((link, i) => {
    if (i === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', updateHeader, {passive:true});
window.addEventListener('resize', updateHeader);
function navigate(hash, smooth = false) {
  const target = document.getElementById(hash.slice(1)) || el('#top');
  const isGame = game.contains(target);
  const changed = main.hidden !== isGame;
  game.hidden = !isGame;
  main.hidden = isGame;
  document.title = isGame ? 'ループと観測者の現実｜幻想のアカシックレコード' : siteTitle;
  const behavior = smooth && !changed && !reduceMotion.matches ? 'smooth' : 'instant';
  if (target.id === 'loop' || target.id === 'top') window.scrollTo({top:0,behavior});
  else (target.closest("#circle") || target).scrollIntoView({behavior});
  if (smooth) {
    target.tabIndex = -1;
    target.focus({preventScroll:true});
  }
  updateHeader();
}
all('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  if(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0) return;
  e.preventDefault();
  closeMenu();
  if (location.hash !== a.hash) history.pushState(null, '', a.hash);
  navigate(a.hash, true);
}));
window.addEventListener('popstate', () => navigate(location.hash));
navigate(location.hash);
document.fonts.ready.then(() => {
  if(location.hash) navigate(location.hash);
});
all('.glints').forEach(box => {
  for(let i=0;i<46;i++) {
    const point = document.createElement('i');
    const x = Math.random() * 100;
    const y = x > 53 ? 59 + Math.random() * 41 : Math.random()*100;
    point.style.cssText = 'top:'+y+'%;left:'+x+'%;width:'+
      (4+Math.random()*11)+'px;animation-delay:-'+Math.random()*6+'s;animation-duration:'+(3+Math.random()*4)+'s';
    box.appendChild(point);
  }
});
const modal = el('dialog');
all('.character').forEach(b => b.addEventListener('click', () => {
  el('#caption').textContent = b.dataset.name;
  el('dialog img').src = b.querySelector('img').src;
  el('dialog img').alt = b.querySelector('img').alt;
  modal.showModal();
}));
el('.close').addEventListener('click', () => modal.close());
modal.addEventListener('click', e => {
  if(e.target === modal) modal.close();
});
const sound = el('.sound'), music = new Audio();
music.loop = true;
music.preload = 'none';
music.src = 'assets/memory.mp3';
music.volume = .45;
function state(playing) {
  sound.setAttribute('aria-pressed', playing);
  el('.sound b').textContent = playing ? 'ON' : 'OFF';
}
sound.addEventListener('click', async () => {
  if (!music.paused) { music.pause(); return; }
  try { await music.play(); }
  catch { state(false); sound.title = '音楽を再生できませんでした'; }
});
music.addEventListener('playing', () => state(true));
music.addEventListener('pause', () => state(false));
