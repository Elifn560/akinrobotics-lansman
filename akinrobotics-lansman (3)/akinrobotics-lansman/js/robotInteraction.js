/* =====================================================================
   robotInteraction.js – Robot detay ekranı
   Bu modül ve Three.js, yalnızca ziyaretçi bir robotu açtığında indirilir.
   - Cihaza göre hafif (mobil) veya tam (masaüstü) GLB seçilir
   - Bilgi sekmeleri: Genel Bakış, Teknik Özellikler, Yetenekleri, Kullanım Alanları
   - Robotlar arası geçiş, tarayıcı "geri" tuşu, Esc ile kapatma
   - Kapatıldığında 3D sahne ve tüm GPU kaynakları serbest bırakılır
   ===================================================================== */
import { ROBOTS, PANEL_TABS, EMPTY_SECTION_TEXT } from './robotData.js';
import { RobotViewer } from './scene.js';

const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

const dom = {
  root: $('viewer'), stage: $('viewerStage'), status: $('viewerStatus'), statusText: $('viewerStatusText'),
  progress: $('viewerProgress'), retry: $('viewerRetry'), name: $('viewerName'), cat: $('viewerCat'),
  tabs: $('viewerTabs'), panel: $('viewerPanel'), official: $('viewerOfficial'),
  back: $('viewerBack'), prev: $('viewerPrev'), next: $('viewerNext'), spin: $('viewerSpin'), reset: $('viewerReset'),
};

let viewer = null;
let current = -1;
let tab = PANEL_TABS[0].key;
let lastFocus = null;
let pushedState = false;

/* Hafif model gerekir mi? Telefon/tablet, az bellek veya yavaş bağlantı */
function preferLiteModel() {
  const conn = navigator.connection || {};
  const small = matchMedia('(max-width: 900px)').matches;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const lowMem = navigator.deviceMemory && navigator.deviceMemory <= 4;
  const slowNet = conn.saveData || /(^|-)2g|3g/.test(conn.effectiveType || '');
  return small || coarse || lowMem || slowNet;
}

/* ---------------- Sekmeler ---------------- */
function buildTabs() {
  if (dom.tabs.childElementCount) return;
  PANEL_TABS.forEach(t => {
    const b = el('button', 'tab', t.label);
    b.type = 'button'; b.id = 'tab-' + t.key;
    b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'viewerPanel');
    b.addEventListener('click', () => selectTab(t.key));
    dom.tabs.append(b);
  });
  dom.tabs.addEventListener('keydown', e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.stopPropagation();
    const i = PANEL_TABS.findIndex(t => t.key === tab);
    const j = (i + (e.key === 'ArrowRight' ? 1 : -1) + PANEL_TABS.length) % PANEL_TABS.length;
    selectTab(PANEL_TABS[j].key); $('tab-' + PANEL_TABS[j].key).focus();
  });
}

function selectTab(key) {
  tab = key;
  [...dom.tabs.children].forEach(b => {
    const on = b.id === 'tab-' + key;
    b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1;
  });
  dom.panel.setAttribute('aria-labelledby', 'tab-' + key);
  renderPanel();
}

function renderPanel() {
  const r = ROBOTS[current]; if (!r) return;
  const c = r.content || {};
  const p = dom.panel; p.innerHTML = '';
  const empty = () => p.append(el('p', 'empty-note', EMPTY_SECTION_TEXT));
  if (tab === 'overview') {
    const ps = c.overview?.paragraphs || [];
    ps.length ? ps.forEach(t => p.append(el('p', null, t))) : empty();
  } else if (tab === 'specs') {
    const rows = (c.specs || []).filter(s => s && s.label);
    if (!rows.length) return empty();
    const tbl = el('table', 'spec-table'); const tb = el('tbody');
    rows.forEach(s => { const tr = el('tr'); tr.append(el('th', null, s.label), el('td', null, s.value ?? '')); tb.append(tr); });
    tbl.append(tb); p.append(tbl);
  } else {
    const items = (c[tab] || []).filter(Boolean);
    if (!items.length) return empty();
    const ul = el('ul', 'feature-list');
    items.forEach(text => {
      const li = el('li');
      const m = text.match(/^([^:]{2,40}):\s*(.+)$/);    // "Başlık: açıklama" biçimini kalın başlıkla göster
      if (m) { li.append(el('b', null, m[1] + ': '), document.createTextNode(m[2])); } else li.textContent = text;
      ul.append(li);
    });
    p.append(ul);
  }
  p.classList.remove('swap'); void p.offsetWidth; p.classList.add('swap');
}

/* ---------------- Model yükleme ---------------- */
function setStatus(state, text) {
  dom.status.classList.toggle('is-done', state === 'done');
  dom.status.classList.toggle('is-error', state === 'error');
  dom.retry.hidden = state !== 'error';
  if (text) dom.statusText.textContent = text;
}

async function loadCurrent() {
  const r = ROBOTS[current];
  const url = preferLiteModel() ? r.models.mobile : r.models.desktop;
  setStatus('loading', `${r.name} 3D modeli yükleniyor`);
  dom.progress.style.width = '0%';
  dom.spin.setAttribute('aria-pressed', 'false');
  try {
    const ok = await viewer.load(url, {
      frontAxis: r.frontAxis, heightM: r.heightM,
      onProgress: (f, bytes) => {
        if (Number.isFinite(f)) {
          dom.progress.style.width = Math.round(f * 100) + '%';
          dom.statusText.textContent = `${r.name} 3D modeli yükleniyor · %${Math.round(f * 100)}`;
        } else {
          dom.statusText.textContent = `${r.name} 3D modeli yükleniyor · ${(bytes / 1048576).toFixed(1)} MB`;
        }
      },
    });
    if (ok) setStatus('done');
  } catch (err) {
    console.error('[AKINROBOTICS] Model yüklenemedi:', url, err);
    const notFound = /404|not found/i.test(String(err?.message || err));
    setStatus('error', notFound
      ? `Model dosyası bulunamadı: ${url}`
      : 'Model yüklenemedi. Bağlantınızı kontrol edip tekrar deneyin.');
  }
}

/* ---------------- Açma / kapama ---------------- */
function showRobot(i) {
  current = i;
  const r = ROBOTS[i];
  dom.root.style.setProperty('--accent', r.accent);
  dom.cat.textContent = r.category;
  dom.name.textContent = r.name;
  document.title = `${r.name} · AKINROBOTICS`;
  if (r.officialUrl) { dom.official.hidden = false; dom.official.href = r.officialUrl; } else dom.official.hidden = true;
  selectTab(tab);
  loadCurrent();
}

export function openViewer(id, { fromHistory = false } = {}) {
  const i = ROBOTS.findIndex(r => r.id === id);
  if (i < 0) return;
  const wasOpen = !dom.root.hidden;
  if (!wasOpen) {
    lastFocus = document.activeElement;
    dom.root.hidden = false;
    document.body.classList.add('viewer-open');
    buildTabs();
    tab = PANEL_TABS[0].key;
    viewer = new RobotViewer(dom.stage, { lowPower: preferLiteModel() });
    bindOnce();
    dom.back.focus({ preventScroll: true });
  }
  const hash = '#robot/' + id;
  if (!fromHistory && location.hash !== hash) {
    if (wasOpen) history.replaceState({ robot: id }, '', hash);
    else { history.pushState({ robot: id }, '', hash); pushedState = true; }
  }
  if (i !== current || !wasOpen) showRobot(i);
}

export function closeViewer({ fromHistory = false } = {}) {
  if (dom.root.hidden) return;
  viewer?.dispose(); viewer = null;          // GPU belleğini ve WebGL bağlamını serbest bırak
  dom.root.hidden = true;
  document.body.classList.remove('viewer-open');
  document.title = 'AKINROBOTICS · 24 Aralık Lansman Etkinliği';
  current = -1;
  if (!fromHistory) {
    if (pushedState) history.back();
    else history.replaceState(null, '', location.pathname + location.search + '#robotlar');
  }
  pushedState = false;
  const target = lastFocus && document.contains(lastFocus) ? lastFocus : document.getElementById('robotlar');
  target?.focus?.({ preventScroll: true });
  if (!lastFocus) document.getElementById('robotlar')?.scrollIntoView();
}

function step(d) {
  const n = ROBOTS.length;
  const j = (current + d + n) % n;
  openViewer(ROBOTS[j].id);
}

let bound = false;
function bindOnce() {
  if (bound) return; bound = true;
  dom.back.addEventListener('click', () => closeViewer());
  dom.prev.addEventListener('click', () => step(-1));
  dom.next.addEventListener('click', () => step(1));
  dom.retry.addEventListener('click', () => loadCurrent());
  dom.reset.addEventListener('click', () => viewer?.reset());
  dom.spin.addEventListener('click', () => {
    const on = dom.spin.getAttribute('aria-pressed') !== 'true';
    dom.spin.setAttribute('aria-pressed', String(on));
    viewer?.setSpin(on);
  });
  document.addEventListener('keydown', e => {
    if (dom.root.hidden) return;
    if (e.key === 'Escape') closeViewer();
    else if (e.key === 'ArrowRight' && !e.target.closest('.tabs')) step(1);
    else if (e.key === 'ArrowLeft' && !e.target.closest('.tabs')) step(-1);
    else if (e.key === 'Tab') trapFocus(e);
  });
}

function trapFocus(e) {
  const f = [...dom.root.querySelectorAll('button:not([hidden]), a[href]:not([hidden]), [tabindex="0"]')].filter(x => x.offsetParent !== null);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}
