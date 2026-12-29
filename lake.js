'use strict';

const $ = selector => document.querySelector(selector);
const mast = $('.mast');
const menu = $('.menu');
const nav = $('#nav');
const narrow = matchMedia('(max-width: 870px)');
const titleImage = $('#name img');
function titleFallback() {
  $('#name').classList.add('unavailable');
}
titleImage.addEventListener('error', titleFallback);
if (titleImage.complete && !titleImage.naturalWidth) titleFallback();

function setMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
}
function sizeMenu() {
  menu.hidden = !narrow.matches;
  setMenu(false);
}
mast.classList.add('enhanced');
sizeMenu();
narrow.addEventListener('change', sizeMenu);
menu.addEventListener('click', () => {
  const opening = !nav.classList.contains('open');
  setMenu(opening);
  if (opening) nav.querySelector('a').focus({preventScroll:true});
});
document.addEventListener('click', e => {
  if (!menu.contains(e.target) && nav.classList.contains('open')) setMenu(false);
});
mast.addEventListener('focusout', e => {
  if (e.relatedTarget && !mast.contains(e.relatedTarget)) setMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});

const tabs = [...document.querySelectorAll('.tabs a')];
const panels = tabs.map(link => $(link.hash));
let current = -1;
function selectIsland(index, animate = true) {
  if (index === current) return;
  current = index;
  tabs.forEach((tab, i) => {
    const active = i === current;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    panels[i].hidden = !active;
    panels[i].classList.toggle('arrive', active && animate);
  });
}
$('.tabs').setAttribute('role','tablist');
tabs.forEach((link,i) => {
  link.id = 'tab-' + panels[i].id;
  link.setAttribute('role','tab');
  link.setAttribute('aria-controls',panels[i].id);
  link.classList.add('stroke');
  panels[i].setAttribute('role','tabpanel');
  panels[i].setAttribute('aria-labelledby',link.id);
  panels[i].tabIndex = 0;
  link.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    selectIsland(i);
    history.replaceState(null, '', link.hash);
  });
  link.addEventListener('keydown', e => {
    let next;
    if (e.key === 'ArrowRight') next = (i+1) % tabs.length;
    else if (e.key === 'ArrowLeft') next = (i+tabs.length-1) % tabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabs.length-1;
    else if (e.key === ' ') next = i;
    else return;
    e.preventDefault();
    tabs[next].focus({preventScroll:true});
    tabs[next].click();
  });
});
function syncIsland() {
  const index = tabs.findIndex(link => link.hash === location.hash);
  if (index >= 0) {
    selectIsland(index, false);
    $('.tabs').scrollIntoView({block:'start'});
  } else if (current === -1) selectIsland(0,false);
}
syncIsland();
addEventListener('hashchange',syncIsland);

const movie = $('.movie video');
const play = $('.play');
movie.controls = false;
play.hidden = false;
function nativePlayer() {
  play.hidden = true;
  movie.controls = true;
}
play.addEventListener('click', async () => {
  nativePlayer();
  movie.focus({preventScroll:true});
  try { await movie.play(); }
  catch { nativePlayer(); }
});
movie.addEventListener('play', nativePlayer);
movie.addEventListener('error', () => {
  nativePlayer();
  $('#movie-info span').textContent = 'Не удалось воспроизвести запись. Можно скачать файл.';
});
movie.addEventListener('ended', () => {
  movie.controls = false;
  movie.currentTime = 0;
  play.hidden = false;
});

const viewer = $('#viewer');
const shots = [...document.querySelectorAll('#gallery .view'), $('#crew .view')];
const image = viewer.querySelector('.shot');
let visible = 0;
let trigger;
function display(index) {
  visible = (index + shots.length) % shots.length;
  const link = shots[visible];
  image.alt = link.querySelector('img').alt;
  image.src = link.href;
  $('.caption').textContent = link.dataset.name;
  $('.counter').textContent = (visible+1) + ' из ' + shots.length + ' · ' + link.dataset.origin + ' · 2.0.0';
}
image.addEventListener('error', () => { $('.caption').textContent = 'Снимок не загрузился. Перейди к следующему.'; });
if (typeof viewer.showModal === 'function') {
  shots.forEach((link,i) => {
    link.setAttribute('aria-haspopup','dialog');
    link.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      trigger = link;
      movie.pause();
      display(i);
      viewer.showModal();
    });
  });
  const closeButton = $('.close');
  closeButton.addEventListener('click', () => viewer.close());
  // A rotation immediately after a swipe can suppress the synthetic click.
  // Only accept a single short movement that starts and ends on the cross.
  let closeStart;
  closeButton.addEventListener('touchstart', e => {
    closeStart = e.touches.length === 1 ? e.touches[0] : null;
  }, {passive:true});
  closeButton.addEventListener('touchcancel', () => { closeStart = null; });
  closeButton.addEventListener('touchend', e => {
    const first = closeStart;
    closeStart = null;
    if (!first || e.touches.length || !e.cancelable) return;
    const last = e.changedTouches[0];
    if (Math.hypot(last.clientX - first.clientX, last.clientY - first.clientY) > 10) return;
    if (!closeButton.contains(document.elementFromPoint(last.clientX, last.clientY))) return;
    e.preventDefault();
    viewer.close();
  }, {passive:false});
  $('.prev').addEventListener('click', () => display(visible-1));
  $('.next').addEventListener('click', () => display(visible+1));
  viewer.addEventListener('close', () => trigger?.focus({preventScroll:true}));
  viewer.addEventListener('click', e => {
    if (e.target === viewer || e.target === $('.show')) viewer.close();
  });
  viewer.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') display(visible+1);
    else if (e.key === 'ArrowLeft') display(visible-1);
    else if (e.key === 'Home') display(0);
    else if (e.key === 'End') display(shots.length-1);
    else return;
    e.preventDefault();
  });
  let start;
  image.addEventListener('touchstart', e => {
    start = e.touches.length === 1 ? e.touches[0] : null;
  }, {passive:true});
  image.addEventListener('touchcancel', () => { start = null; });
  image.addEventListener('touchend', e => {
    if (!start || e.touches.length) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)*1.5) display(visible + (dx < 0 ? 1 : -1));
    start = null;
  }, {passive:true});
}

// Drafts stay on the page until the player chooses to open GitHub.
const wish = $('#wish');
wish.addEventListener('input', () => {
  wish.setCustomValidity(wish.value && !wish.value.trim() ? 'Расскажи о своей идее.' : '');
});
const loadIdeas = $('.load-ideas');
const wishList = $('#wish-list');
const boardStatus = $('.board-status');
loadIdeas.hidden = false;
let loaded = false;
loadIdeas.addEventListener('click', async () => {
  if (loaded) {
    const show = loadIdeas.getAttribute('aria-expanded') !== 'true';
    loadIdeas.setAttribute('aria-expanded', String(show));
    wishList.hidden = !show || !wishList.children.length;
    boardStatus.hidden = !show;
    loadIdeas.textContent = show ? 'Скрыть список' : 'Показать идеи';
    return;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  loadIdeas.disabled = true;
  boardStatus.textContent = 'Загружаем открытые предложения…';
  try {
    const res = await fetch('https://api.github.com/repos/matphedrone/baikal-game/issues?state=open&labels=enhancement&per_page=100&sort=created&direction=desc', {
      signal: controller.signal, credentials: 'omit', referrerPolicy: 'no-referrer',
      headers: {Accept:'application/vnd.github+json'}
    });
    if (!res.ok) throw new Error('Unavailable');
    const items = await res.json();
    if (!Array.isArray(items)) throw new Error('Bad response');
    const votes = item => Math.max(0, Number(item.reactions?.['+1']) || 0);
    const ideas = items.filter(item => !item.pull_request && Number.isSafeInteger(item.number)
      && item.number > 0 && typeof item.title === 'string' && item.title.trim());
    ideas.sort((a,b) => votes(b)-votes(a) || b.number-a.number);
    const entries = document.createDocumentFragment();
    for (const idea of ideas.slice(0,5)) {
      const li = document.createElement('li');
      const a = document.createElement('a');
      const title = document.createElement('bdi');
      const count = document.createElement('small');
      a.href = 'https://github.com/matphedrone/baikal-game/issues/' + idea.number;
      a.rel = 'ugc noopener noreferrer';
      a.target = '_blank';
      const text = idea.title.replace(/^\[Идея\]\s*/i, '').replace(/[\u202a-\u202e\u2066-\u2069]/g, '').trim();
      title.textContent = text ? (text.length > 120 ? text.slice(0,117) + '…' : text) : 'Идея №' + idea.number;
      count.textContent = 'Голосов ' + votes(idea);
      a.append(title, count);
      li.append(a);
      entries.append(li);
    }
    wishList.replaceChildren(entries);
    wishList.hidden = !ideas.length;
    boardStatus.textContent = !ideas.length
      ? 'Пока нет открытых предложений. Оставь первое!'
      : ideas.length > 5 ? 'Пять идей с наибольшей поддержкой среди недавних предложений' : 'Открытые предложения';
    loaded = true;
    loadIdeas.textContent = 'Скрыть список';
    loadIdeas.setAttribute('aria-expanded','true');
  } catch {
    boardStatus.textContent = 'Не удалось получить список. Можно открыть все идеи на GitHub.';
    loadIdeas.textContent = 'Попробовать ещё раз';
  } finally {
    clearTimeout(timer);
    loadIdeas.disabled = false;
  }
});
