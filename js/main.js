/* =====================================================================
   main.js – Sayfa başlatma (hafif)
   Bu dosya Three.js YÜKLEMEZ. 3D görüntüleyici yalnızca ziyaretçi bir
   robotun "Detayları İncele" butonuna bastığında indirilir.
   ===================================================================== */
import { SITE, ROBOTS } from './robotData.js';

const $ = id => document.getElementById(id);
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
const ICONS = {
  factory: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 21V10l6 4V10l6 4V6h6v15z"/><path d="M7 17h2M12 17h2M17 17h2"/></svg>',
  brain: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4a3 3 0 0 0-3 3v.2A3 3 0 0 0 4 10a3 3 0 0 0 1 2.2A3 3 0 0 0 6 17a3 3 0 0 0 3 3V4z"/><path d="M15 4a3 3 0 0 1 3 3v.2A3 3 0 0 1 20 10a3 3 0 0 1-1 2.2A3 3 0 0 1 18 17a3 3 0 0 1-3 3V4z"/></svg>',
  robots: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="7" width="14" height="11" rx="3"/><path d="M12 3v4M9 12h.01M15 12h.01M9 21h6"/></svg>',
  code: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13 6l-2 12"/></svg>',
};
const ABOUT_ICONS = [ICONS.factory, ICONS.brain, ICONS.robots, ICONS.code];

/* ---------------- Etkinlik akışı ---------------- */
const SCHEDULE_ICONS = {
  door: '<path d="M5 21V4a1 1 0 0 1 1-1h9l4 2v16"/><path d="M3 21h18M12 12h.01"/>',
  flag: '<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6"/>',
  glass: '<path d="M8 3h8l-1 7a3 3 0 0 1-6 0z"/><path d="M12 13v6M8 21h8"/>',
  tour: '<path d="M3 21V10l6 4V10l6 4V6h6v15z"/><path d="M7 17h2M12 17h2M17 17h2"/>',
  star: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>',
};
function renderSchedule() {
  const s = SITE.schedule;
  const meta = [s.date, s.venue].filter(Boolean).join(' · ');
  $('scheduleMeta').textContent = meta.toLocaleUpperCase('tr-TR');
  $('akisTitle').textContent = s.title;
  const box = $('schedule');

  if (s.items && s.items.length) {
    const ol = el('ol', 'agenda');
    s.items.forEach((it, i) => {
      const li = el('li', 'agenda__item reveal');
      li.style.setProperty('--i', i);
      // Saat sütunu
      const when = el('div', 'agenda__when');
      if (it.time) {
        const t = el('span', 'agenda__time', it.time);
        when.append(t);
        if (it.end) when.append(el('span', 'agenda__range', `– ${it.end}`));
        if (it.when) when.append(el('span', 'agenda__suffix', it.when));
      } else {
        when.append(el('span', 'agenda__time agenda__time--text', it.when || ''));
      }
      // Düğüm (ikon)
      const node = el('span', 'agenda__node');
      node.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${SCHEDULE_ICONS[it.icon] || SCHEDULE_ICONS.star}</svg>`;
      // Kart
      const card = el('div', 'agenda__card');
      card.append(el('span', 'agenda__step', String(i + 1).padStart(2, '0')));
      card.append(el('h3', 'agenda__title', it.title || ''));
      if (it.speaker) card.append(el('p', 'agenda__sub', it.speaker));
      if (it.description) card.append(el('p', 'agenda__desc', it.description));
      li.append(when, node, card);
      ol.append(li);
    });
    box.append(ol);
  }

  // Program henüz girilmediyse bilgilendirme kartı
  if (!s.items?.length) {
    const card = el('div', 'schedule-empty');
    card.append(el('h3', null, 'Program akışı yakında burada'), el('p', null, 'Etkinlik programı yakında bu bölümde yayınlanacaktır.'));
    box.append(card);
  }
  if (s.externalUrl) {
    const a = el('a', 'link-arrow agenda__more');
    a.href = s.externalUrl; a.target = '_blank'; a.rel = 'noopener';
    a.innerHTML = '<span>Ayrıntılı etkinlik akışı</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg>';
    box.append(a);
  }
}

/* ---------------- Değerlendirme anketi ---------------- */
function renderSurvey() {
  const v = SITE.survey;
  const links = document.querySelectorAll('[data-survey]');
  if (!v?.url) { links.forEach(a => a.remove()); $('anket')?.remove(); return; }
  links.forEach(a => { a.href = v.url; a.target = '_blank'; a.rel = 'noopener'; });
  $('surveyTitle').textContent = v.title;
  $('surveyText').textContent = v.text;
}

/* ---------------- Hakkımızda ---------------- */
function renderAbout() {
  const a = SITE.about;
  $('aboutTitle').textContent = a.title;
  $('aboutLead').textContent = a.lead;
  a.paragraphs.forEach(p => $('aboutBody').append(el('p', null, p)));
  a.highlights.forEach((h, i) => {
    const li = el('li');
    const ico = el('span', 'ico'); ico.innerHTML = ABOUT_ICONS[i % ABOUT_ICONS.length];
    li.append(ico, el('h3', null, h.title), el('p', null, h.text));
    $('aboutGrid').append(li);
  });
  $('siteLink').href = SITE.website;
}

/* ---------------- Robot kartları ---------------- */
function renderRobots() {
  const grid = $('robotGrid');
  ROBOTS.forEach(r => {
    const card = el('article', 'robot-card reveal');
    card.style.setProperty('--card-accent', r.accent);
    const media = el('div', 'robot-card__media');
    const img = el('img');
    img.src = r.imageSmall || r.image;
    img.srcset = `${r.imageSmall} 400w, ${r.image} 800w`;
    img.sizes = '(min-width: 960px) 360px, (min-width: 640px) 45vw, 92vw';
    img.width = 800; img.height = 1000; img.loading = 'lazy'; img.decoding = 'async';
    img.alt = `${r.name} robotu`;
    media.append(img, el('span', 'robot-card__badge', r.category.toLocaleUpperCase('tr-TR')));

    const body = el('div', 'robot-card__body');
    body.append(el('h3', 'robot-card__name', r.name), el('p', 'robot-card__summary', r.summary));
    const ul = el('ul', 'robot-card__list');
    (r.highlights || []).forEach(h => ul.append(el('li', null, h)));
    body.append(ul);
    const btn = el('button', 'btn btn--primary');
    btn.type = 'button';
    btn.innerHTML = '<span>Detayları İncele</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
    btn.setAttribute('aria-label', `${r.name} detaylarını 3D incele`);
    btn.addEventListener('click', () => openRobot(r.id));
    // Butona dokunulmak/üzerine gelinmek üzereyken görüntüleyici kodunu önceden indir
    btn.addEventListener('pointerenter', prefetchViewer, { once: true, passive: true });
    btn.addEventListener('touchstart', prefetchViewer, { once: true, passive: true });
    btn.addEventListener('focus', prefetchViewer, { once: true });
    body.append(btn);
    card.append(media, body);
    grid.append(card);
  });
}

/* ---------------- 3D görüntüleyici (istek üzerine) ---------------- */
let viewerModule = null;
function prefetchViewer() {
  if (!viewerModule) viewerModule = import('./robotInteraction.js');
  return viewerModule;
}
async function openRobot(id, { fromHistory = false } = {}) {
  try {
    const mod = await prefetchViewer();
    mod.openViewer(id, { fromHistory });
  } catch (err) {
    console.error(err);
    viewerModule = null;
    alert('3D görüntüleyici yüklenemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.');
  }
}

// Doğrudan bağlantı: ...#robot/akinci-5
function routeFromHash({ fromHistory = false } = {}) {
  const m = location.hash.match(/^#robot\/([\w-]+)/);
  if (m && ROBOTS.some(r => r.id === m[1])) openRobot(m[1], { fromHistory });
  else if (viewerModule) viewerModule.then(mod => mod.closeViewer({ fromHistory: true }));
}
window.addEventListener('popstate', () => routeFromHash({ fromHistory: true }));

/* ---------------- Menü ---------------- */
function initNav() {
  const btn = $('menuBtn'), nav = $('mainNav'), header = $('siteHeader');
  const close = () => { nav.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-label', 'Menüyü aç'); };
  btn.addEventListener('click', () => {
    const open = !nav.classList.contains('is-open');
    nav.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.setAttribute('aria-label', open ? 'Menüyü kapat' : 'Menüyü aç');
  });
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click', close));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

  // Kaydırınca başlık çizgisi (pasif, rAF ile)
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => { header.classList.toggle('is-scrolled', window.scrollY > 8); ticking = false; });
  }, { passive: true });

  // Aktif bölüm vurgusu
  const links = [...nav.querySelectorAll('a')];
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      links.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === '#' + e.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  ['hakkimizda', 'akis', 'anket', 'robotlar'].forEach(id => $(id) && io.observe($(id)));
}

function prefetchNearRobots() {
  const conn = navigator.connection || {};
  if (conn.saveData || /(^|-)2g/.test(conn.effectiveType || '')) return;   // veri tasarrufunda indirme
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    const idle = window.requestIdleCallback || (fn => setTimeout(fn, 400));
    idle(() => prefetchViewer());
  }, { rootMargin: '400px 0px' });
  io.observe($('robotlar'));
}

function initReveal() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.querySelectorAll('.reveal').forEach(n => n.classList.add('in'));
    return;
  }
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach(n => io.observe(n));
}

renderSchedule();
renderSurvey();
renderAbout();
renderRobots();
initNav();
initReveal();
prefetchNearRobots();
$('year').textContent = new Date().getFullYear();
routeFromHash();
