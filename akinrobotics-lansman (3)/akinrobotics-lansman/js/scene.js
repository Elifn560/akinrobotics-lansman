/* =====================================================================
   scene.js – Tek robotluk, aydınlık stüdyo 3D görüntüleyici
   - Yalnızca robot detayı açıldığında yüklenir (main.js → robotInteraction.js)
   - "İstek üzerine çizim": kamera/robot hareket etmiyorsa GPU boşta kalır
   - Kapatıldığında tüm GPU kaynakları serbest bırakılır
   - Model geometrisine/renklerine dokunulmaz; yalnızca eşit ölçeklenir
   ===================================================================== */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const easeOutCubic = t => 1 - Math.pow(1 - t, 3);
const easeInOutCubic = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const VIEW_AZIMUTH = THREE.MathUtils.degToRad(-18);   // hafif yandan, daha hacimli görünüm
const VIEW_ELEV = THREE.MathUtils.degToRad(8);

export class RobotViewer {
  constructor(container, { lowPower = false } = {}) {
    this.container = container;
    this.lowPower = lowPower;
    this.tweens = [];
    this.loadToken = 0;
    this.running = false;
    this.disposed = false;

    // Renderer
    const r = this.renderer = new THREE.WebGLRenderer({
      antialias: !lowPower || (window.devicePixelRatio || 1) < 2,
      alpha: true, powerPreference: 'high-performance',
    });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1.5 : 2));
    r.setClearColor(0x000000, 0);
    r.toneMapping = THREE.NeutralToneMapping;
    r.outputColorSpace = THREE.SRGBColorSpace;
    container.prepend(r.domElement);
    r.domElement.setAttribute('aria-label', '3D robot modeli. Sürükleyerek çevirebilirsiniz.');

    // Sahne ve stüdyo ışığı
    const s = this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(r);
    const room = new RoomEnvironment();
    this.envTex = pmrem.fromScene(room, 0.04).texture;
    room.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
    pmrem.dispose();
    s.environment = this.envTex;
    s.environmentIntensity = 0.9;
    const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(-3, 5, 5);
    const fill = new THREE.DirectionalLight(0xe3edff, 0.55); fill.position.set(4, 2.5, 4);
    const rim = new THREE.DirectionalLight(0xbcd6ff, 1.1); rim.position.set(0, 4, -6);
    s.add(key, fill, rim);

    this.camera = new THREE.PerspectiveCamera(30, 1, 0.01, 100);

    // Platform (gümüş disk + ince mavi halka) ve yumuşak zemin gölgesi
    this.stage = new THREE.Group(); s.add(this.stage);
    this.pedMat = new THREE.MeshStandardMaterial({ color: 0xe9edf2, metalness: 0.55, roughness: 0.32 });
    this.ped = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.04, 1, 96), this.pedMat);
    this.ringMat = new THREE.MeshBasicMaterial({ color: 0x0a5bd7 });
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(1.012, 0.008, 8, 160), this.ringMat);
    this.ring.rotation.x = Math.PI / 2;
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(25,40,65,.30)'); gr.addColorStop(.6, 'rgba(25,40,65,.12)'); gr.addColorStop(1, 'rgba(25,40,65,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    this.shadowTex = new THREE.CanvasTexture(c);
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.shadowTex, transparent: true, depthWrite: false }));
    this.shadow.rotation.x = -Math.PI / 2;
    this.stage.add(this.ped, this.ring, this.shadow);
    this.holder = new THREE.Group(); this.stage.add(this.holder);
    this.stage.visible = false;

    // Kamera kontrolleri (360° inceleme)
    const ctl = this.controls = new OrbitControls(this.camera, r.domElement);
    ctl.enableDamping = true; ctl.dampingFactor = 0.09;
    ctl.enablePan = false; ctl.rotateSpeed = 0.75; ctl.zoomSpeed = 0.8;
    ctl.minPolarAngle = 0.35; ctl.maxPolarAngle = Math.PI / 2 + 0.05;
    ctl.autoRotateSpeed = 1.6;
    ctl.addEventListener('start', () => { this.stopTweens(); this.wake(); });
    ctl.addEventListener('change', () => this.wake());

    // Draco çözücü (yalnızca WebAssembly sürümü yüklenir)
    this.draco = new DRACOLoader();
    this.draco.setDecoderPath('js/vendor/three/draco/');
    this.draco.setDecoderConfig({ type: 'wasm' });
    this.loader = new GLTFLoader();
    this.loader.setDRACOLoader(this.draco);

    this.clock = new THREE.Clock();
    this._loop = this._loop.bind(this);
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(container);
    this.resize();
  }

  /* ------------------------------------------------------------------ */
  async load(url, { frontAxis = '+z', heightM = 1.2, onProgress } = {}) {
    const token = ++this.loadToken;
    this.stopTweens();
    this.controls.autoRotate = false;
    this._clearModel();
    this.stage.visible = false;

    const gltf = await this.loader.loadAsync(url, e => {
      if (token === this.loadToken && onProgress) onProgress(e.lengthComputable ? e.loaded / e.total : NaN, e.loaded);
    });
    if (token !== this.loadToken || this.disposed) { disposeObject(gltf.scene); return false; }

    const model = gltf.scene;
    const orient = new THREE.Group();
    orient.rotation.y = frontAxis === '+x' ? -Math.PI / 2 : frontAxis === '-x' ? Math.PI / 2 : frontAxis === '-z' ? Math.PI : 0;
    orient.add(model);
    // Eşit ölçek: model gerçek boyuna (metre) getirilir, oranlar korunur
    orient.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(orient);
    const size = box.getSize(new THREE.Vector3());
    const k = heightM / Math.max(size.y, 1e-6);
    orient.scale.setScalar(k);
    orient.updateMatrixWorld(true);
    const b2 = new THREE.Box3().setFromObject(orient);
    const ctr = b2.getCenter(new THREE.Vector3());
    const pedH = Math.max(0.018, heightM * 0.03);
    orient.position.set(-ctr.x, pedH - b2.min.y, -ctr.z);
    this.holder.add(orient);
    this.model = orient;

    const footR = Math.max(b2.max.x - b2.min.x, b2.max.z - b2.min.z) * 0.5;
    const pedR = footR * 1.25 + heightM * 0.04;
    this.ped.scale.set(pedR, pedH, pedR); this.ped.position.y = pedH / 2;
    this.ring.scale.setScalar(pedR); this.ring.position.y = pedH * 0.55;
    this.shadow.scale.set(pedR * 3.2, pedR * 3.2, 1); this.shadow.position.y = 0.001;
    this.dims = { h: heightM, r: Math.max(footR, pedR), pedH };
    this.stage.visible = true;

    // Yumuşak giriş: kamera biraz uzaktan yaklaşır
    const pose = this.defaultPose();
    this.camera.position.copy(pose.pos).sub(pose.target).multiplyScalar(1.35).add(pose.target);
    this.controls.target.copy(pose.target);
    this._fitControls(pose.dist);
    this.tweenCamera(pose, 1100, easeOutCubic);
    return true;
  }

  defaultPose() {
    const { h, r } = this.dims;
    const target = new THREE.Vector3(0, this.dims.pedH + h * 0.5, 0);
    const tv = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const th = tv * this.camera.aspect;
    const halfH = h * 0.5 * 1.12 + this.dims.pedH;
    const halfW = r * 1.12;
    const dist = Math.max(halfH / tv, halfW / th) + r * 0.6;
    const dir = new THREE.Vector3(Math.sin(VIEW_AZIMUTH) * Math.cos(VIEW_ELEV), Math.sin(VIEW_ELEV), Math.cos(VIEW_AZIMUTH) * Math.cos(VIEW_ELEV));
    return { target, pos: target.clone().addScaledVector(dir, dist), dist };
  }

  _fitControls(dist) {
    this.controls.minDistance = dist * 0.45;
    this.controls.maxDistance = dist * 1.6;
  }

  reset() {
    if (!this.dims) return;
    const pose = this.defaultPose();
    this._fitControls(pose.dist);
    this.tweenCamera(pose, 900, easeInOutCubic);
  }

  setSpin(on) {
    this.controls.autoRotate = !!on;
    this.wake();
  }

  /* ------------------------------------------------------------------ */
  tweenCamera(pose, ms, ease) {
    this.stopTweens();
    const p0 = this.camera.position.clone(), t0 = this.controls.target.clone();
    this.tweens.push({ t: 0, ms, step: k => {
      const e = ease(k);
      this.camera.position.lerpVectors(p0, pose.pos, e);
      this.controls.target.lerpVectors(t0, pose.target, e);
    } });
    this.wake();
  }
  stopTweens() { this.tweens.length = 0; }

  // Çizim döngüsünü yalnızca gerektiğinde çalıştır
  wake() {
    if (this.running || this.disposed) return;
    this.running = true;
    this.clock.getDelta();
    this._raf = requestAnimationFrame(this._loop);
  }
  _loop() {
    if (this.disposed) return;
    const dt = Math.min(this.clock.getDelta(), 0.05);
    for (const tw of this.tweens) { tw.t += dt * 1000; tw.step(Math.min(1, tw.t / tw.ms)); }
    this.tweens = this.tweens.filter(tw => tw.t < tw.ms);
    const moving = this.controls.update(dt);
    this.renderer.render(this.scene, this.camera);
    if (moving || this.tweens.length || this.controls.autoRotate) {
      this._raf = requestAnimationFrame(this._loop);
    } else {
      this.running = false;
    }
  }

  resize() {
    const w = this.container.clientWidth, h = this.container.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (this.dims && !this.tweens.length) {
      // Ekran boyutu değişince kadrajı koru (kullanıcının açısını bozmadan mesafeyi uyarla)
      const pose = this.defaultPose();
      this._fitControls(pose.dist);
    }
    this.wake();
  }

  /* ------------------------------------------------------------------ */
  _clearModel() {
    if (!this.model) return;
    this.holder.remove(this.model);
    disposeObject(this.model);
    this.model = null;
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.loadToken++;
    cancelAnimationFrame(this._raf);
    this.ro.disconnect();
    this._clearModel();
    this.controls.dispose();
    disposeObject(this.stage);
    this.envTex.dispose();
    this.shadowTex.dispose();
    this.draco.dispose();
    this.renderer.renderLists.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}

// Bir 3D nesnenin geometri, materyal ve dokularını GPU'dan temizle
export function disposeObject(root) {
  const seen = new Set();
  root.traverse(o => {
    if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); }
    const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of mats) {
      if (seen.has(m)) continue; seen.add(m);
      for (const key in m) { const v = m[key]; if (v && v.isTexture && !seen.has(v)) { seen.add(v); v.dispose(); } }
      m.dispose();
    }
  });
}
