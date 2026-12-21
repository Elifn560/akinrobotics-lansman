/* =====================================================================
   robotInteraction.js – Seçim, holografik butonlar, bilgi paneli,
   robotlar arası geçiş ve robot etiketleri
   ===================================================================== */
import { PANEL_TABS, EMPTY_SECTION_TEXT } from './robotData.js';
import { isCompactLayout } from './scene.js';

const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const ICON_EXT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5h5v5M19 5l-8 8M18 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h4"/></svg>';
const ICON_EMPTY = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 13h5"/></svg>';

export class RobotInteraction {
  constructor(showroom, robots) {
    this.sr = showroom;
    this.robots = robots;
    this.current = -1;
    this.tab = null;
    this.panelOpen = false;
    this.busy = false;

    this.body = document.body;
    this.dom = {
      hero: $('hero'), picker: $('picker'), labels: $('labels'), inspect: $('inspect'),
      head: document.querySelector('.inspect__head'), name: $('inspName'), cat: $('inspCategory'),
      dock: $('dock'), tools: $('tools'), spin: $('btnSpin'), panel: $('panel'),
      pKicker: $('panelKicker'), pTitle: $('panelTitle'), pBody: $('panelBody'), pFoot: $('panelFoot'),
      toast: $('toast'),
    };
    this._buildPicker();
    this._buildLabels();
    this._buildDock();
    this._bind();
  }

  /* ------------------------------------------------------------------ */
  _buildPicker() {
    this.pickerBtns = this.robots.map((r, i) => {
      const b = el('button');
      b.type = 'button';
      b.style.setProperty('--dot', r.accent);
      b.append(el('i'), el('span', null, r.name));
      b.setAttribute('aria-label', `${r.name} robotunu incele`);
      b.addEventListener('click', () => this.select(i));
      this.dom.picker.append(b);
      return b;
    });
  }

  _buildLabels() {
    this.labelEls = this.robots.map((r, i) => {
      const b = el('button', 'rlabel');
      b.type = 'button'; b.tabIndex = -1;
      b.style.setProperty('--accent', r.accent);
      b.append(el('span', 'rlabel__cat', r.category), el('span', 'rlabel__name', r.name), el('span', 'rlabel__cta', 'İNCELE'));
      b.addEventListener('click', () => this.select(i));
      this.dom.labels.append(b);
      return b;
    });
  }

  _buildDock() {
    this.tabBtns = PANEL_TABS.map((t, i) => {
      const b = el('button', 'holo-btn');
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', 'false');
      b.setAttribute('aria-controls', 'panel');
      b.dataset.tab = t.key;
      b.append(el('span', 'holo-btn__bar'), el('span', 'holo-btn__idx', String(i + 1).padStart(2, '0')), el('span', null, t.label));
      b.addEventListener('click', () => (this.panelOpen && this.tab === t.key ? this.closePanel() : this.openTab(t.key)));
      this.dom.dock.append(b);
      return b;
    });
  }

  _bind() {
    $('btnBack').addEventListener('click', () => this.back());
    $('btnPrev').addEventListener('click', () => this.step(-1));
    $('btnNext').addEventListener('click', () => this.step(1));
    $('btnClose').addEventListener('click', () => this.closePanel());
    this.dom.spin.addEventListener('click', () => {
      const on = this.dom.spin.getAttribute('aria-pressed') !== 'true';
      this.dom.spin.setAttribute('aria-pressed', String(on));
      this.sr.setSpin(on);
    });
    document.querySelectorAll('[data-action="home"]').forEach(a => a.addEventListener('click', e => {
      if (this.current >= 0) { e.preventDefault(); this.back(); }
    }));
    window.addEventListener('keydown', e => {
      if (this.current < 0) return;
      if (e.key === 'Escape') { this.panelOpen ? this.closePanel() : this.back(); }
      else if (e.key === 'ArrowRight' && !e.target.closest('input,textarea')) this.step(1);
      else if (e.key === 'ArrowLeft' && !e.target.closest('input,textarea')) this.step(-1);
    });
    window.addEventListener('hashchange', () => this._fromHash());
  }

  /* ------------------------------------------------------------------ */
  setRobotState(i, status, error) {
    const b = this.pickerBtns[i], l = this.labelEls[i];
    if (status === 'error') {
      b.disabled = true; b.title = error;
      l.classList.add('is-error');
      l.querySelector('.rlabel__cta').textContent = 'MODEL YÜKLENEMEDİ';
      l.onclick = () => this.toast(error);
    }
  }

  isAvailable(i) { return this.sr.robots[i]?.status === 'ok'; }

  /* Serbest ekran alanı: robot bu alanın ortasına oturtulur */
  freeRect() {
    const W = window.innerWidth, H = this.sr.height || window.innerHeight;
    const compact = isCompactLayout();
    if (this.current < 0) {
      const heroB = this.dom.hero.getBoundingClientRect().bottom;
      const pickT = this.dom.picker.getBoundingClientRect().top;
      const top = heroB + (compact ? 54 : 70);
      const bottom = Math.max(top + 160, pickT - 12);
      return { x: 12, y: top, w: W - 24, h: bottom - top };
    }
    const headB = this.dom.head.offsetTop + this.dom.head.offsetHeight + (W <= 520 ? 6 : 0);
    if (compact) {
      const sheet = this._sheetH();
      const dockH = this.dom.dock.offsetHeight;
      const bottom = this.panelOpen ? H - sheet - 16 - dockH - 14 : H - dockH - 10 - 64;
      const top = headB + 10;
      return { x: 10, y: top, w: W - 20, h: Math.max(140, bottom - top) };
    }
    const dockR = this.dom.dock.offsetLeft + this.dom.dock.offsetWidth + 24;
    const panelW = this._panelW();
    const margin = Math.min(32, Math.max(16, W * 0.024));
    const right = this.panelOpen ? W - margin - panelW - 24 : W - 40;
    const top = headB + 24;
    const bottom = H - 96;
    return { x: dockR, y: top, w: Math.max(200, right - dockR), h: Math.max(200, bottom - top) };
  }
  _panelW() { return Math.min(460, Math.max(340, window.innerWidth * 0.34)); }
  _sheetH() { return Math.round(Math.min(window.innerHeight * 0.46, 440)); }
  updateLayoutVars() {
    const r = document.documentElement.style;
    r.setProperty('--panel-w', this._panelW() + 'px');
    r.setProperty('--sheet-h', this._sheetH() + 'px');
  }

  /* ------------------------------------------------------------------ */
  async select(i, { fromHash = false } = {}) {
    if (this.sr.mode === 'intro' || i === this.current) return;
    if (!this.isAvailable(i)) { this.toast(this.sr.robots[i]?.error || 'Bu robot henüz yüklenmedi.'); return; }
    const switching = this.current >= 0;
    this.current = i;
    const r = this.robots[i];

    if (!switching) {
      if (window.scrollY > 4) window.scrollTo({ top: 0, behavior: 'smooth' });
      this.body.classList.add('is-inspecting');
      this.dom.inspect.setAttribute('aria-hidden', 'false');
    }
    document.documentElement.style.setProperty('--accent', r.accent);
    this.dom.cat.textContent = r.category;
    this.dom.name.textContent = r.name;
    this.dom.spin.setAttribute('aria-pressed', 'false');
    this.sr.setSpin(false);

    // Robotlar arası geçişte panel açık kalır ve yeni robotun bilgisini gösterir
    if (switching) { this.openTab(this.tab || PANEL_TABS[0].key, { reframe: false }); }
    if (!fromHash) history.replaceState(null, '', '#' + r.id);

    this.updateLayoutVars();
    await this.sr.focus(i, this.freeRect());
  }

  step(d) {
    if (this.current < 0) return;
    const n = this.robots.length;
    for (let k = 1; k <= n; k++) {
      const j = (this.current + d * k + n * 4) % n;
      if (this.isAvailable(j)) { if (j !== this.current) this.select(j); return; }
    }
  }

  async back() {
    if (this.current < 0) return;
    this.current = -1;
    this.closePanel({ reframe: false });
    this.body.classList.remove('is-inspecting');
    this.dom.inspect.setAttribute('aria-hidden', 'true');
    this.dom.spin.setAttribute('aria-pressed', 'false');
    history.replaceState(null, '', location.pathname + location.search);
    await this.sr.overview(this.freeRect());
  }

  openTab(key, { reframe = true } = {}) {
    if (this.current < 0) return;
    const r = this.robots[this.current];
    const tabDef = PANEL_TABS.find(t => t.key === key) || PANEL_TABS[0];
    this.tab = tabDef.key;
    this.tabBtns.forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === this.tab)));

    this.dom.pKicker.textContent = r.name;
    this.dom.pTitle.textContent = tabDef.label;
    this._renderContent(r, tabDef.key);
    this.dom.pBody.classList.remove('swap'); void this.dom.pBody.offsetWidth; this.dom.pBody.classList.add('swap');
    this.dom.pBody.scrollTop = 0;

    this.dom.pFoot.innerHTML = '';
    if (r.officialUrl) {
      const a = el('a'); a.href = r.officialUrl; a.target = '_blank'; a.rel = 'noopener';
      a.innerHTML = `<span>RESMÎ ÜRÜN SAYFASI</span>${ICON_EXT}`;
      this.dom.pFoot.append(a);
    }

    const wasOpen = this.panelOpen;
    this.panelOpen = true;
    this.body.classList.add('panel-open');
    this.dom.panel.setAttribute('aria-hidden', 'false');
    if (!wasOpen && reframe) { this.updateLayoutVars(); this.sr.reframe(this.freeRect()); }
  }

  closePanel({ reframe = true } = {}) {
    if (!this.panelOpen) return;
    this.panelOpen = false;
    this.tab = null;
    this.tabBtns.forEach(b => b.setAttribute('aria-selected', 'false'));
    this.body.classList.remove('panel-open');
    this.dom.panel.setAttribute('aria-hidden', 'true');
    if (reframe && this.current >= 0) this.sr.reframe(this.freeRect());
  }

  _renderContent(r, key) {
    const body = this.dom.pBody; body.innerHTML = '';
    const c = r.content || {};
    const empty = () => {
      const d = el('div', 'empty-state'); d.innerHTML = ICON_EMPTY; d.append(el('p', null, EMPTY_SECTION_TEXT)); body.append(d);
    };
    if (key === 'overview') {
      const ps = c.overview?.paragraphs || [];
      if (!ps.length) return empty();
      ps.forEach(p => body.append(el('p', null, p)));
    } else if (key === 'specs') {
      const rows = (c.specs || []).filter(s => s && s.label);
      if (!rows.length) return empty();
      const t = el('table', 'spec-table'); const tb = el('tbody');
      rows.forEach(s => { const tr = el('tr'); tr.append(el('th', null, s.label), el('td', null, s.value ?? '')); tb.append(tr); });
      t.append(tb); body.append(t);
    } else {
      const items = (c[key] || []).filter(Boolean);
      if (!items.length) return empty();
      const ul = el('ul', 'feature-list');
      items.forEach(x => ul.append(el('li', null, x)));
      body.append(ul);
    }
  }

  /* ------------------------------------------------------------------ */
  // Her karede: genel görünümde etiketleri robotların üstüne taşı
  updateLabels() {
    if (this.current >= 0 || this.sr.mode === 'intro') return;
    this.labelEls.forEach((l, i) => {
      const p = this.sr.labelPoint(i);
      l.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -100%)`;
      l.style.opacity = p.visible ? '' : '0';
    });
  }

  onResize() {
    this.updateLayoutVars();
    if (this.sr.mode !== 'intro') this.sr.reframe(this.freeRect(), false);
  }

  _fromHash() {
    const id = decodeURIComponent(location.hash.slice(1));
    const i = this.robots.findIndex(r => r.id === id);
    if (i >= 0) this.select(i, { fromHash: true });
  }
  applyInitialHash() { if (location.hash.length > 1) this._fromHash(); }

  toast(msg) {
    const t = this.dom.toast;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(this._toastT);
    this._toastT = setTimeout(() => t.classList.remove('show'), 6000);
  }
}
