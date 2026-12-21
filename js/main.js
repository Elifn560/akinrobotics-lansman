/* =====================================================================
   main.js – Başlatma: içerik doldurma, yükleme ekranı, sahne + etkileşim
   ===================================================================== */
import { SITE, ROBOTS } from './robotData.js';
import { Showroom } from './scene.js';
import { RobotInteraction } from './robotInteraction.js';

const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

function fatal(msg) {
  document.body.classList.remove('is-loading');
  $('fatal').hidden = false;
  $('fatalMsg').textContent = msg;
}

function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGL2RenderingContext && c.getContext('webgl2'));
  } catch { return false; }
}

function waitForGsap(timeout = 8000) {
  return new Promise((res, rej) => {
    const t0 = performance.now();
    (function check() {
      if (window.gsap) return res(window.gsap);
      if (performance.now() - t0 > timeout) return rej(new Error('gsap'));
      setTimeout(check, 30);
    })();
  });
}

/* ---------- Statik içerikleri robotData.js'ten doldur ---------- */
function fillContent() {
  $('heroEyebrow').textContent = SITE.hero.eyebrow;
  $('heroTitle').textContent = SITE.hero.title;
  $('heroSubtitle').textContent = SITE.hero.subtitle;

  $('aboutTitle').textContent = SITE.about.title;
  SITE.about.paragraphs.forEach(p => $('aboutText').append(el('p', null, p)));

  $('eventTitle').textContent = SITE.event.title;
  SITE.event.items.filter(i => i.value).forEach(i => $('eventList').append(el('dt', null, i.label), el('dd', null, i.value)));
  const qr = SITE.event.qr;
  if (qr?.image) {
    $('eventQrImg').src = qr.image;
    $('eventQrCap').textContent = qr.caption || '';
    if (qr.url) $('eventQr').href = qr.url; else $('eventQr').removeAttribute('href');
  } else {
    $('eventQr').remove();
  }

  $('year').textContent = new Date().getFullYear();
  $('siteLink').href = SITE.website;

  const list = $('loaderList');
  ROBOTS.forEach(r => {
    const li = el('li'); li.append(el('span', null, r.name), el('span', null, '…'));
    list.append(li);
  });

  document.querySelectorAll('.section__inner').forEach(s => s.classList.add('reveal'));
}

function buildRobotCards(ui) {
  const wrap = $('robotCards');
  ROBOTS.forEach((r, i) => {
    const b = el('button', 'robot-card');
    b.type = 'button';
    b.style.setProperty('--card-accent', r.accent);
    b.append(el('div', 'robot-card__cat', r.category), el('div', 'robot-card__name', r.name));
    const go = el('span', 'robot-card__go');
    go.innerHTML = '<span>3D İNCELE</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
    b.append(go);
    b.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setTimeout(() => ui.select(i), 450);
    });
    wrap.append(b);
  });
}

function revealOnScroll() {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.15 });
  document.querySelectorAll('.reveal').forEach(n => io.observe(n));
}

/* ---------- Başlat ---------- */
async function boot() {
  if (location.protocol === 'file:') return;          // index.html'deki uyarı gösterilir
  fillContent();

  if (!webglAvailable()) {
    fatal('Tarayıcınız veya cihazınız WebGL 2 desteklemiyor. Lütfen güncel bir Chrome, Safari, Edge veya Firefox sürümü kullanın.');
    return;
  }
  try { await waitForGsap(); } catch {
    fatal('Animasyon kütüphanesi (js/vendor/gsap.min.js) yüklenemedi. Dosyanın depoda bulunduğunu kontrol edin.');
    return;
  }

  const progress = ROBOTS.map(() => ({ loaded: 0, total: 0, done: false }));
  const updateLoader = () => {
    let sum = 0;
    progress.forEach(p => {
      if (p.done) sum += 1;
      else if (p.total) sum += Math.min(0.98, p.loaded / p.total);
      else sum += Math.min(0.9, p.loaded / (p.loaded + 6e6));
    });
    const pct = Math.round((sum / progress.length) * 100);
    $('loaderFill').style.width = pct + '%';
    $('loaderPct').textContent = pct + '%';
  };
  const setItem = (i, text, cls) => {
    const li = $('loaderList').children[i];
    li.lastChild.textContent = text; if (cls) li.className = cls;
  };

  let ui;
  const showroom = new Showroom($('scene'), ROBOTS, {
    onProgress: (i, loaded, total) => {
      progress[i].loaded = loaded; progress[i].total = total;
      if (total) setItem(i, Math.round((loaded / total) * 100) + '%');
      updateLoader();
    },
    onRobotLoaded: i => { progress[i].done = true; setItem(i, 'HAZIR', 'ok'); updateLoader(); },
    onRobotError: (i, msg) => {
      progress[i].done = true; setItem(i, 'HATA', 'err'); updateLoader();
      console.error('[AKINROBOTICS]', msg);
    },
    onPick: i => ui?.select(i),
    onFrame: () => ui?.updateLabels(),
    onResize: () => ui?.onResize(),
  });
  ui = new RobotInteraction(showroom, ROBOTS);
  ui.updateLayoutVars();
  buildRobotCards(ui);
  revealOnScroll();

  const statuses = await showroom.load();
  statuses.forEach((s, i) => ui.setRobotState(i, s, showroom.robots[i].error));
  const failed = showroom.robots.filter(r => r.status === 'error');

  $('loaderLabel').textContent = failed.length ? 'Bazı modeller yüklenemedi' : 'Hazır';
  await new Promise(r => setTimeout(r, 350));
  document.body.classList.add('is-intro');
  document.body.classList.remove('is-loading');

  if (failed.length) {
    ui.toast(failed.map(r => r.error).join(' · '));
  }

  await new Promise(r => requestAnimationFrame(r));
  await showroom.intro(ui.freeRect());
  document.body.classList.remove('is-intro');
  ui.applyInitialHash();

  // Sahne ekran dışındayken render'ı durdur (pil ve performans)
  const stage = $('showroom');
  const io = new IntersectionObserver(([e]) => showroom.setActive(e.isIntersecting || ui.current >= 0), { threshold: 0.01 });
  io.observe(stage);
  document.addEventListener('visibilitychange', () => showroom.setActive(!document.hidden));

  window.addEventListener('pagehide', e => { if (!e.persisted) showroom.dispose(); });
  window.__showroom = { showroom, ui };   // hata ayıklama için
}

boot().catch(err => {
  console.error(err);
  fatal('Beklenmeyen bir hata oluştu. Sayfayı yenileyin. Ayrıntı: ' + (err?.message || err));
});
