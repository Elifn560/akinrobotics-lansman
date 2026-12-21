/* =====================================================================
   scene.js – Three.js showroom sahnesi
   - GLB modellerini yükler (Draco sıkıştırma destekli)
   - Modellerin geometrisine / renklerine dokunmaz; yalnızca bütün modeli
     eşit oranda ölçekler ve platformun üzerine oturtur
   - Stüdyo aydınlatması, platformlar, yansıma, ışık efektleri
   - Sinematik kamera geçişleri ve 360° inceleme kontrolleri
   ===================================================================== */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const PED_H = 0.14;               // platform yüksekliği
const SPACING = 2.7;              // robotlar arası yatay mesafe
const OVERVIEW_ELEV = THREE.MathUtils.degToRad(9);
const INSPECT_ELEV = THREE.MathUtils.degToRad(7);
const tmpV = new THREE.Vector3();

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const easeInOut = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);


// Şeffaf tuvalde ışık efektleri: rengi ekle, alfa kanalını boyama
function glowBlend(m, useSrcAlpha = false) {
  m.blending = THREE.CustomBlending;
  m.blendEquation = THREE.AddEquation;
  m.blendSrc = useSrcAlpha ? THREE.SrcAlphaFactor : THREE.OneFactor;
  m.blendDst = THREE.OneFactor;
  m.blendSrcAlpha = THREE.ZeroFactor;
  m.blendDstAlpha = THREE.OneFactor;
  return m;
}

export function isTouchDevice() {
  return matchMedia('(hover: none) and (pointer: coarse)').matches;
}
export function isCompactLayout() {
  return matchMedia('(max-width: 900px), (orientation: portrait) and (max-width: 1100px)').matches;
}

export class Showroom {
  constructor(canvas, robotDefs, hooks = {}) {
    this.canvas = canvas;
    this.defs = robotDefs;
    this.hooks = hooks;
    this.robots = [];
    this.mode = 'intro';            // intro | overview | inspect
    this.selected = -1;
    this.hovered = -1;
    this.spin = false;
    this.viewOffset = { x: 0, y: 0 };
    this.clock = new THREE.Clock();
    this.running = true;
    this.lowPower = isTouchDevice();
    this._tweens = [];

    this._initRenderer();
    this._initScene();
    this._initControls();
    this._initPointer();
    this.resize();
    this._ro = new ResizeObserver(() => this.resize());
    this._ro.observe(canvas);
    this.renderer.setAnimationLoop(() => this._frame());
  }

  /* ------------------------------------------------------------------ */
  _initRenderer() {
    const r = this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas, antialias: !this.lowPower, alpha: true, powerPreference: 'high-performance',
    });
    this.maxDpr = this.lowPower ? 1.5 : 2;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.maxDpr);
    r.setPixelRatio(this.dpr);
    r.setClearColor(0x000000, 0);
    r.toneMapping = THREE.NeutralToneMapping;
    r.toneMappingExposure = 1.0;
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.localClippingEnabled = true;
  }

  _initScene() {
    const s = this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envScene = new RoomEnvironment();
    this.envTex = pmrem.fromScene(envScene, 0.04).texture;
    envScene.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
    pmrem.dispose();
    s.environment = this.envTex;
    s.environmentIntensity = 0.85;

    this.camera = new THREE.PerspectiveCamera(32, 1, 0.05, 80);
    this.camera.position.set(0, 6, 16);

    // Stüdyo ışığı
    const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-4, 7, 6);
    const fill = new THREE.DirectionalLight(0xcfe4ff, 0.5); fill.position.set(5, 3, 6);
    const rimL = new THREE.DirectionalLight(0x3d9bff, 2.4); rimL.position.set(-6, 4, -6);
    const rimR = new THREE.DirectionalLight(0x2bd3ff, 2.4); rimR.position.set(6, 4, -6);
    const hemi = new THREE.HemisphereLight(0x9fd4ff, 0x05080f, 0.35);
    s.add(key, fill, rimL, rimR, hemi);
    this.focusLight = new THREE.PointLight(0x2fd0ff, 0, 4, 1.6);
    s.add(this.focusLight);

    // Zemin: koyu, kenarlara doğru şeffaflaşan, ince ızgaralı
    this.floorMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uTime: { value: 0 }, uAlpha: { value: this.lowPower ? 0.94 : 0.8 } },
      vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `varying vec3 vW; uniform float uTime, uAlpha;
        void main(){
          float r = length(vW.xz*vec2(.55,1.));
          vec3 c = vec3(.006,.016,.04);
          vec2 g = abs(fract(vW.xz*1.1)-.5);
          float grid = smoothstep(.47,.5,max(g.x,g.y));
          c += vec3(.02,.12,.28)*grid*.35*(1.-smoothstep(1.5,7.,r));
          float ring = exp(-pow((r-mod(uTime*.25,4.)-1.5)/.03,2.))*(1.-smoothstep(1.5,5.5,r));
          c += vec3(.05,.35,.9)*ring*.18;
          float a = uAlpha*(1.-smoothstep(4.5,9.,r));
          gl_FragColor = vec4(c, a);
          #include <colorspace_fragment>
        }`,
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 96), this.floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.renderOrder = 1;
    s.add(floor);

    // Yansıma kökü (masaüstünde aktif)
    this.mirrorRoot = new THREE.Group();
    this.mirrorRoot.scale.y = -1;
    this.mirrorRoot.visible = false;
    s.add(this.mirrorRoot);

    // Hafif yükselen ışık parçacıkları
    const N = this.lowPower ? 90 : 180;
    const pos = new Float32Array(N * 3);
    this.particleSeed = [];
    for (let i = 0; i < N; i++) {
      this.particleSeed.push([Math.random() * 12 - 6, Math.random() * 6 - 4, Math.random(), 0.05 + Math.random() * 0.12]);
    }
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const dot = document.createElement('canvas'); dot.width = dot.height = 32;
    const dc = dot.getContext('2d'); const gr = dc.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.3, 'rgba(120,220,255,.6)'); gr.addColorStop(1, 'rgba(0,80,255,0)');
    dc.fillStyle = gr; dc.fillRect(0, 0, 32, 32);
    this.particleTex = new THREE.CanvasTexture(dot);
    this.particles = new THREE.Points(pg, glowBlend(new THREE.PointsMaterial({
      size: 0.05, map: this.particleTex, transparent: true, depthWrite: false, opacity: 0.55,
      color: 0x6fd8ff, toneMapped: false,
    }), true));
    this.particles.renderOrder = 5;
    s.add(this.particles);

    // Ortak gölge dokusu
    const sh = document.createElement('canvas'); sh.width = sh.height = 128;
    const sc = sh.getContext('2d'); const sg = sc.createRadialGradient(64, 64, 0, 64, 64, 64);
    sg.addColorStop(0, 'rgba(0,0,0,.75)'); sg.addColorStop(.5, 'rgba(0,0,0,.35)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
    sc.fillStyle = sg; sc.fillRect(0, 0, 128, 128);
    this.shadowTex = new THREE.CanvasTexture(sh);
  }

  _initControls() {
    const c = this.controls = new OrbitControls(this.camera, this.canvas);
    c.enableDamping = true; c.dampingFactor = 0.08;
    c.enablePan = false; c.rotateSpeed = 0.6; c.zoomSpeed = 0.7;
    c.enabled = false;
  }

  /* ------------------------------------------------------------------ */
  /* Model yükleme                                                      */
  /* ------------------------------------------------------------------ */
  async load() {
    const draco = new DRACOLoader();
    draco.setDecoderPath('js/vendor/three/draco/');
    const loader = new GLTFLoader();
    loader.setDRACOLoader(draco);

    // Önce platformlar (model gelmese de sahne düzgün görünsün)
    const n = this.defs.length;
    this.defs.forEach((def, i) => this.robots.push(this._createSlot(def, i, n)));
    this._lastSpacing = this._spacing();
    this._layoutBounds();

    const jobs = this.robots.map(async (R) => {
      try {
        const gltf = await new Promise((res, rej) => loader.load(R.def.model, res,
          e => this.hooks.onProgress?.(R.index, e.loaded, e.lengthComputable ? e.total : 0), rej));
        this._attachModel(R, gltf.scene);
        R.status = 'ok';
        this.hooks.onRobotLoaded?.(R.index);
      } catch (err) {
        R.status = 'error';
        R.error = describeLoadError(err, R.def.model);
        this._markError(R);
        this.hooks.onRobotError?.(R.index, R.error);
      }
    });
    await Promise.all(jobs);
    draco.dispose();
    this._layoutBounds();
    return this.robots.map(r => r.status);
  }

  _createSlot(def, index, count) {
    const { x, z } = this._slotPos(index);
    const accent = new THREE.Color(def.accent || '#2fd0ff');

    const root = new THREE.Group(); root.position.set(x, 0, z);
    root.userData.index = index;
    this.scene.add(root);

    const R = {
      def, index, root, accent, status: 'loading', height: def.displayHeight || 1.6, radius: 0.5,
      yaw: 0, sel: 0, hover: 0, dimTarget: 1, dim: { value: 1 },
      clip: new THREE.Plane(new THREE.Vector3(0, -1, 0), 100), reveal: 0,
    };

    // Platform
    const ped = new THREE.Group(); root.add(ped);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.84, PED_H * 0.6, 72),
      new THREE.MeshStandardMaterial({ color: 0x18212e, metalness: 0.9, roughness: 0.32 }));
    base.position.y = PED_H * 0.3;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.77, PED_H * 0.4, 72),
      new THREE.MeshStandardMaterial({ color: 0x0b121e, metalness: 0.75, roughness: 0.22 }));
    top.position.y = PED_H * 0.8;
    const ledMat = new THREE.MeshBasicMaterial({ color: accent.clone().multiplyScalar(0.2), toneMapped: false });
    const led = new THREE.Mesh(new THREE.TorusGeometry(0.80, 0.012, 8, 120), ledMat);
    led.rotation.x = Math.PI / 2; led.position.y = PED_H * 0.6;
    ped.add(base, top, led);
    R.ledMat = ledMat; R.ped = ped;

    // Platform üst yüzeyi holografik halkalar
    R.holoMat = glowBlend(new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, toneMapped: false,
      uniforms: { uTime: { value: 0 }, uI: { value: 0 }, uCol: { value: accent } },
      vertexShader: `varying vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec2 vP; uniform float uTime,uI; uniform vec3 uCol;
        void main(){ float r=length(vP); float a=atan(vP.y,vP.x);
          float v = exp(-pow((r-.62)/.006,2.))*.9 + exp(-pow((r-.44)/.005,2.))*.5;
          float seg = step(.3, fract(a/6.2832*8.+uTime*.05)); v += exp(-pow((r-.53)/.01,2.))*seg*.6;
          float tick = step(.5, fract(a/6.2832*60.))*smoothstep(.67,.675,r)*(1.-smoothstep(.71,.715,r)); v += tick*.4;
          v += exp(-pow(r/.32,2.))*.15;
          gl_FragColor = vec4(uCol*v*uI,1.); }`,
    }));
    const holo = new THREE.Mesh(new THREE.CircleGeometry(0.74, 72), R.holoMat);
    holo.rotation.x = -Math.PI / 2; holo.position.y = PED_H + 0.002; holo.renderOrder = 3;
    ped.add(holo);

    // Dönen ince halka
    R.ringMat = glowBlend(new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
      uniforms: { uTime: { value: 0 }, uI: { value: 0 }, uCol: { value: accent } },
      vertexShader: `varying vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec2 vP; uniform float uTime,uI; uniform vec3 uCol;
        void main(){ float a=atan(vP.y,vP.x)/6.2832+.5; float s=fract(a*18.+uTime*.12);
          float d=smoothstep(0.,.05,s)*smoothstep(.7,.62,s); gl_FragColor=vec4(uCol*d*uI,1.); }`,
    }));
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 0.912, 128), R.ringMat);
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.01; ring.renderOrder = 3;
    root.add(ring); R.ring = ring;

    // Seçim ışık huzmesi
    R.beamMat = glowBlend(new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
      uniforms: { uTime: { value: 0 }, uI: { value: 0 }, uCol: { value: accent } },
      vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV;
        void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV; uniform float uTime,uI; uniform vec3 uCol;
        float h(float n){ return fract(sin(n*91.7)*43758.5); }
        void main(){ float y=vUv.y; float fall=pow(1.-y,2.2);
          float edge=pow(1.-abs(dot(vN,vV)),2.);
          float a=vUv.x*48.; float id=floor(a);
          float st=smoothstep(.35,0.,abs(fract(a)-.5))*step(.6,h(id));
          float mv=fract(y*1.4-uTime*(.25+h(id+3.)*.4)+h(id)); st*=smoothstep(0.,.15,mv)*smoothstep(.6,.3,mv);
          gl_FragColor=vec4(uCol*(fall*edge*.9+st*fall*.8)*uI,1.); }`,
    }));
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.72, 1, 64, 1, true), R.beamMat);
    beam.renderOrder = 4; root.add(beam); R.beam = beam;

    // Zemin gölgesi
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: this.shadowTex, transparent: true, depthWrite: false, opacity: 0 }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = PED_H + 0.004; shadow.renderOrder = 2;
    root.add(shadow); R.shadow = shadow;

    // Robot için döner tutucu
    const holder = new THREE.Group(); holder.position.y = PED_H; root.add(holder);
    R.holder = holder;

    // Tıklama alanı (görünmez silindir – ağır modelde ışın testi yapmamak için)
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 1, 16), new THREE.MeshBasicMaterial({ visible: false }));
    hit.userData.index = index; root.add(hit); R.hit = hit;
    this._sizeSlot(R);

    // Yansıma kopyası için platform
    const pedMirror = ped.clone(); pedMirror.position.copy(root.position);
    this.mirrorRoot.add(pedMirror);
    R.pedMirror = pedMirror;
    return R;
  }

  // Ortada ilk robot, sonra sol / sağ sırayla. Dikey ekranlarda robotlar
  // birbirine yaklaşır ki her biri daha büyük görünsün.
  _spacing() { return (this.width / this.height) < 0.8 ? 1.9 : SPACING; }
  _slotPos(index) {
    const order = index === 0 ? 0 : (index % 2 ? -Math.ceil(index / 2) : Math.ceil(index / 2));
    const sp = this._spacing();
    return { x: order * sp, z: -Math.abs(order) * (sp < SPACING ? 0.9 : 0.75) };
  }
  _relayout() {
    const sp = this._spacing();
    if (sp === this._lastSpacing || !this.robots.length) return;
    this._lastSpacing = sp;
    this.robots.forEach(R => {
      const { x, z } = this._slotPos(R.index);
      R.root.position.set(x, 0, z);
      R.pedMirror.position.set(x, 0, z);
      if (R.mirror) R.mirror.parent.position.set(x, 0, z);
    });
    this._layoutBounds();
  }

  _sizeSlot(R) {
    const h = R.height;
    R.beam.scale.set(1, h * 1.25, 1); R.beam.position.y = PED_H + h * 0.625;
    R.hit.scale.set(1, h + PED_H + 0.1, 1); R.hit.position.y = (h + PED_H + 0.1) / 2;
    R.shadow.scale.setScalar(Math.max(0.6, R.radius * 2.4));
  }

  _attachModel(R, model) {
    // Ön yönü kameraya çevir
    const orient = new THREE.Group();
    const fa = R.def.frontAxis || '+z';
    orient.rotation.y = fa === '+x' ? -Math.PI / 2 : fa === '-x' ? Math.PI / 2 : fa === '-z' ? Math.PI : 0;
    orient.add(model);

    // Ölçek ve konum: yalnızca eşit ölçek + öteleme (geometri değişmez)
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model, true);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const s = (R.def.displayHeight || 1.6) / Math.max(size.y, 1e-4);
    model.position.set(-center.x, -box.min.y, -center.z);
    orient.scale.setScalar(s);

    R.height = size.y * s;
    R.radius = Math.max(size.x, size.z) * 0.5 * s;

    // Materyallere yalnızca sahne efektleri için ek uniform (renkler korunur)
    model.traverse(o => {
      if (!o.isMesh) return;
      o.frustumCulled = true;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach(m => {
        m.clippingPlanes = [R.clip];
        const prev = m.onBeforeCompile;
        m.onBeforeCompile = (sh, rr) => {
          prev?.(sh, rr);
          sh.uniforms.uDim = R.dim;
          sh.fragmentShader = 'uniform float uDim;\n' + sh.fragmentShader.replace(
            '#include <dithering_fragment>',
            '#include <dithering_fragment>\n gl_FragColor.rgb = mix(vec3(dot(gl_FragColor.rgb, vec3(.3,.59,.11))), gl_FragColor.rgb, .35+.65*uDim) * (.28+.72*uDim);');
        };
        m.customProgramCacheKey = () => 'dim';
        m.needsUpdate = true;
      });
    });

    R.holder.add(orient);
    R.model = orient;
    this._sizeSlot(R);

    // Yansıma kopyası: geometri ve materyalleri paylaşır, ek bellek kullanmaz
    if (!this.lowPower) {
      const mirror = R.holder.clone();
      R.mirror = mirror;
      const g = new THREE.Group(); g.position.copy(R.root.position); g.add(mirror);
      this.mirrorRoot.add(g);
    }
  }

  _markError(R) {
    R.ledMat.color.set(0xff3355).multiplyScalar(0.6);
    R.holoMat.uniforms.uCol.value = new THREE.Color(0xff3355);
    R.ringMat.uniforms.uCol.value = new THREE.Color(0xff3355);
  }

  _layoutBounds() {
    const b = new THREE.Box3();
    this.robots.forEach(R => {
      const p = R.root.position;
      b.expandByPoint(tmpV.set(p.x - 0.95, 0, p.z - 0.95));
      b.expandByPoint(tmpV.set(p.x + 0.95, PED_H + R.height, p.z + 0.95));
    });
    this.bounds = b;
  }

  /* ------------------------------------------------------------------ */
  /* Kamera kadrajı                                                     */
  /* ------------------------------------------------------------------ */
  // free: ekranda serbest kalan alan {x,y,w,h} (CSS piksel)
  _fit(halfH, halfW, depth, free) {
    const W = this.width, H = this.height;
    const tv = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const th = tv * this.camera.aspect;
    const dV = halfH / (tv * free.h / H);
    const dW = halfW / (th * free.w / W);
    return Math.max(dV, dW) + depth;
  }

  _offsetFor(free) {
    return { x: this.width / 2 - (free.x + free.w / 2), y: this.height / 2 - (free.y + free.h / 2) };
  }

  overviewPose(free) {
    const b = this.bounds;
    const c = b.getCenter(new THREE.Vector3());
    const size = b.getSize(new THREE.Vector3());
    const target = new THREE.Vector3(c.x, size.y * 0.5, c.z + 0.3);
    const d = this._fit(size.y * 0.5 * 1.12 + 0.12, size.x * 0.5 * 1.04, size.z * 0.5, free);
    const pos = target.clone().add(new THREE.Vector3(0, Math.sin(OVERVIEW_ELEV), Math.cos(OVERVIEW_ELEV)).multiplyScalar(d));
    return { pos, target, offset: this._offsetFor(free), dist: d };
  }

  inspectPose(index, free) {
    const R = this.robots[index];
    const p = R.root.position;
    const target = new THREE.Vector3(p.x, PED_H + R.height * 0.5, p.z);
    // Kamera, genel bakış yönünden robota doğru ilerler (sahne kesişmez)
    const dir = new THREE.Vector3(-p.x * 0.18, 0, 1).normalize();
    const halfH = R.height * 0.5 * 1.14 + 0.08;
    const halfW = Math.max(R.radius * 1.15, R.height * 0.28);
    const d = this._fit(halfH, halfW, R.radius, free);
    const pos = target.clone().addScaledVector(dir, d * Math.cos(INSPECT_ELEV));
    pos.y += d * Math.sin(INSPECT_ELEV);
    const yaw = Math.atan2(dir.x, dir.z);
    return { pos, target, offset: this._offsetFor(free), dist: d, yaw };
  }

  _applyOffset() {
    const o = this.viewOffset;
    if (Math.abs(o.x) < 0.5 && Math.abs(o.y) < 0.5) this.camera.clearViewOffset();
    else this.camera.setViewOffset(this.width, this.height, o.x, o.y, this.width, this.height);
  }

  _killTweens() { this._tweens.forEach(t => t.kill()); this._tweens = []; }

  // Sinematik kamera hareketi: hafif yay çizen yol + yumuşak ivme
  _flyTo(pose, duration = 1.6, arc = 0.25) {
    this._killTweens();
    const cam = this.camera, ctl = this.controls;
    const p0 = cam.position.clone(), t0 = ctl.target.clone();
    const o0 = { ...this.viewOffset };
    const st = { p: 0 };
    ctl.enabled = false;
    return new Promise(resolve => {
      const tw = window.gsap.to(st, {
        p: 1, duration, ease: 'power3.inOut',
        onUpdate: () => {
          const k = st.p;
          cam.position.lerpVectors(p0, pose.pos, k);
          cam.position.y += Math.sin(Math.PI * k) * arc * p0.distanceTo(pose.pos) * 0.15;
          ctl.target.lerpVectors(t0, pose.target, k);
          this.viewOffset.x = o0.x + (pose.offset.x - o0.x) * k;
          this.viewOffset.y = o0.y + (pose.offset.y - o0.y) * k;
          this._applyOffset();
          cam.lookAt(ctl.target);
        },
        onComplete: () => { ctl.enabled = true; ctl.update(); resolve(); },
      });
      this._tweens.push(tw);
    });
  }

  _setOverviewControls(pose) {
    const c = this.controls;
    c.enableZoom = false;
    c.enableRotate = !isTouchDevice();          // mobilde sayfa kaydırması bozulmasın
    c.minAzimuthAngle = -0.5; c.maxAzimuthAngle = 0.5;
    c.minPolarAngle = Math.PI / 2 - 0.42; c.maxPolarAngle = Math.PI / 2 - 0.02;
    c.minDistance = c.maxDistance = pose.dist;
    c.autoRotate = false;
  }
  _setInspectControls(pose) {
    const c = this.controls;
    c.enableZoom = true; c.enableRotate = true;
    c.minAzimuthAngle = -Infinity; c.maxAzimuthAngle = Infinity;
    c.minPolarAngle = 0.35; c.maxPolarAngle = Math.PI / 2 + 0.02;
    c.minDistance = pose.dist * 0.55; c.maxDistance = pose.dist * 1.5;
  }

  /* ------------------------------------------------------------------ */
  /* Durumlar                                                           */
  /* ------------------------------------------------------------------ */
  async intro(free) {
    const pose = this.overviewPose(free);
    this.viewOffset = { ...pose.offset }; this._applyOffset();
    this.camera.position.copy(pose.target).add(new THREE.Vector3(0, pose.dist * 0.55, pose.dist * 1.55));
    this.controls.target.copy(pose.target);
    this.camera.lookAt(pose.target);

    // Robotlar ışık taramasıyla sahneye gelir
    this.robots.forEach((R, i) => {
      R.reveal = 0;
      const tw = window.gsap.to(R, { reveal: 1, duration: 1.5, delay: 0.5 + i * 0.28, ease: 'power2.inOut' });
      this._tweensIntro = (this._tweensIntro || []).concat(tw);
    });
    await this._flyTo(pose, 2.8, 0);
    this.mode = 'overview';
    this._setOverviewControls(pose);
    this.mirrorRoot.visible = !this.lowPower;
  }

  overview(free, animate = true) {
    this.mode = 'overview';
    const prev = this.selected;
    this.selected = -1; this.spin = false;
    this.robots.forEach(R => { R.dimTarget = 1; });
    if (prev >= 0) this._turnRobot(this.robots[prev], 0, 1.3);
    const pose = this.overviewPose(free);
    if (!animate) { this._jump(pose); this._setOverviewControls(pose); return Promise.resolve(); }
    return this._flyTo(pose, 1.7, 0.2).then(() => this._setOverviewControls(pose));
  }

  focus(index, free, animate = true) {
    const R = this.robots[index];
    if (!R || R.status !== 'ok') return Promise.resolve();
    const prev = this.selected;
    this.mode = 'inspect';
    this.selected = index;
    this.robots.forEach((r, i) => { r.dimTarget = i === index ? 1 : 0.18; });
    if (prev >= 0 && prev !== index) this._turnRobot(this.robots[prev], 0, 1.2);
    const pose = this.inspectPose(index, free);
    this.focusLight.color.copy(R.accent);
    this.focusLight.position.set(R.root.position.x, PED_H + 0.25, R.root.position.z + R.radius + 0.6);
    if (!animate) { this._jump(pose); this._setInspectControls(pose); return Promise.resolve(); }
    // Robot, kamera yaklaşırken izleyiciye döner (aynı süre ve eğri)
    this._turnRobot(R, pose.yaw, 1.8);
    return this._flyTo(pose, 1.8, 0.35).then(() => this._setInspectControls(pose));
  }

  // Panel açılıp kapanınca serbest alan değişir: robotu yeniden ortala
  reframe(free, animate = true) {
    if (this.mode === 'intro') return;
    const pose = this.mode === 'inspect' ? this.inspectPose(this.selected, free) : this.overviewPose(free);
    if (!animate) {
      // Kullanıcı kamerayı çevirmiş olabilir: yönü koru, yalnızca mesafe + ofset
      this.viewOffset = { ...pose.offset }; this._applyOffset();
      if (this.mode === 'overview') this._jump(pose);
      return;
    }
    const st = { ...this.viewOffset };
    this._tweens.push(window.gsap.to(st, {
      x: pose.offset.x, y: pose.offset.y, duration: 0.7, ease: 'power3.inOut',
      onUpdate: () => { this.viewOffset.x = st.x; this.viewOffset.y = st.y; this._applyOffset(); },
    }));
    if (this.mode === 'inspect') {
      // mesafeyi yumuşakça yeni kadraja uyarla, kullanıcının açısını koru
      const cam = this.camera, tgt = this.controls.target;
      const dir = cam.position.clone().sub(tgt).normalize();
      const to = tgt.clone().addScaledVector(dir, pose.dist);
      this._tweens.push(window.gsap.to(cam.position, { x: to.x, y: to.y, z: to.z, duration: 0.7, ease: 'power3.inOut' }));
      this._setInspectControls(pose);
    }
  }

  _jump(pose) {
    this._killTweens();
    this.camera.position.copy(pose.pos);
    this.controls.target.copy(pose.target);
    this.viewOffset = { ...pose.offset }; this._applyOffset();
    this.camera.lookAt(pose.target);
    this.controls.enabled = true; this.controls.update();
  }

  _turnRobot(R, yaw, duration) {
    // en kısa yoldan dön
    let cur = R.yaw % (Math.PI * 2);
    if (cur > Math.PI) cur -= Math.PI * 2; if (cur < -Math.PI) cur += Math.PI * 2;
    R.yaw = cur;
    if (R._turn) R._turn.kill();
    R._turn = window.gsap.to(R, { yaw, duration, ease: 'power3.inOut' });
  }

  setSpin(on) {
    this.spin = on;
    const R = this.robots[this.selected];
    if (R && R._turn) R._turn.kill();
  }

  /* ------------------------------------------------------------------ */
  /* Etkileşim                                                          */
  /* ------------------------------------------------------------------ */
  _initPointer() {
    this.ray = new THREE.Raycaster();
    this.ndc = new THREE.Vector2();
    let down = null;
    this.canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
    this.canvas.addEventListener('pointerup', e => {
      if (!down) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      const quick = performance.now() - down.t < 600;
      down = null;
      if (moved > 8 || !quick) return;               // sürükleme ise seçme
      const i = this._pick(e);
      if (i >= 0) this.hooks.onPick?.(i);
    });
    this.canvas.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || this.mode === 'intro') return;
      const i = this._pick(e);
      if (i !== this.hovered) {
        this.hovered = i;
        this.canvas.style.cursor = i >= 0 && i !== this.selected ? 'pointer' : '';
      }
    });
    this.canvas.addEventListener('pointerleave', () => { this.hovered = -1; this.canvas.style.cursor = ''; });
  }

  _pick(e) {
    if (this.mode === 'intro') return -1;
    const r = this.canvas.getBoundingClientRect();
    this.ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(this.ndc, this.camera);
    const hits = this.ray.intersectObjects(this.robots.map(R => R.hit), false);
    return hits.length ? hits[0].object.userData.index : -1;
  }

  // Robot etiketinin ekran konumu (CSS piksel)
  labelPoint(index) {
    const R = this.robots[index];
    tmpV.set(R.root.position.x, PED_H + R.height + 0.08, R.root.position.z).project(this.camera);
    return { x: (tmpV.x * 0.5 + 0.5) * this.width, y: (-tmpV.y * 0.5 + 0.5) * this.height, visible: tmpV.z < 1 };
  }

  /* ------------------------------------------------------------------ */
  resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.width = w; this.height = h;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this._applyOffset();
    this._relayout();
    this.hooks.onResize?.();
  }

  setActive(on) { this.running = on; if (on) this.clock.getDelta(); }

  _frame() {
    if (!this.running) return;
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.elapsedTime;

    this._adaptQuality(dt);
    if (this.controls.enabled) this.controls.update();

    this.floorMat.uniforms.uTime.value = t;
    const pp = this.particles.geometry.attributes.position.array;
    this.particleSeed.forEach((s, i) => {
      const y = (s[2] + t * s[3] * 0.25) % 1;
      pp[i * 3] = s[0] + Math.sin(t * 0.2 + i) * 0.2; pp[i * 3 + 1] = y * 4.5; pp[i * 3 + 2] = s[1];
    });
    this.particles.geometry.attributes.position.needsUpdate = true;

    let mirrorsOk = true;
    this.robots.forEach((R, i) => {
      const isSel = i === this.selected;
      const isHover = i === this.hovered && this.mode === 'overview';
      R.sel += ((isSel ? 1 : 0) - R.sel) * Math.min(1, dt * 3);
      R.hover += ((isHover ? 1 : 0) - R.hover) * Math.min(1, dt * 6);
      R.dim.value += (R.dimTarget - R.dim.value) * Math.min(1, dt * 3);

      if (isSel && this.spin) R.yaw += dt * 0.55;
      R.holder.rotation.y = R.yaw;
      if (R.mirror) R.mirror.rotation.y = R.yaw;

      // Sahneye giriş (ışık taraması)
      const rv = clamp(R.reveal, 0, 1);
      R.clip.constant = rv >= 1 ? 100 : PED_H + rv * (R.height + 0.05);
      if (rv < 1) mirrorsOk = false;

      const base = R.status === 'error' ? 0.5 : 0.35 + 0.65 * R.dim.value;
      const glow = base * (1 + R.hover * 0.8 + R.sel * 1.2) * Math.min(1, R.reveal * 2 + 0.25);
      R.ledMat.color.copy(R.status === 'error' ? new THREE.Color(0xff3355) : R.accent).multiplyScalar(0.25 + 1.6 * glow);
      R.holoMat.uniforms.uTime.value = t; R.holoMat.uniforms.uI.value = 0.55 * glow;
      R.ringMat.uniforms.uTime.value = t; R.ringMat.uniforms.uI.value = (0.35 + R.hover * 0.6 + R.sel * 0.8) * base;
      R.ring.rotation.z = t * 0.1 * (i % 2 ? 1 : -1);
      const scan = rv > 0 && rv < 1 ? Math.sin(rv * Math.PI) : 0;
      R.beamMat.uniforms.uTime.value = t;
      R.beamMat.uniforms.uI.value = R.sel * 0.42 + R.hover * 0.18 + scan * 0.9;
      R.shadow.material.opacity = 0.8 * Math.min(1, rv * 1.5) * (R.status === 'ok' ? 1 : 0);
    });
    this.mirrorRoot.visible = !this.lowPower && mirrorsOk;
    const sel = this.robots[this.selected];
    this.focusLight.intensity += ((sel ? 3.2 : 0) - this.focusLight.intensity) * Math.min(1, dt * 3);

    this.renderer.render(this.scene, this.camera);
    this.hooks.onFrame?.();
  }

  // Düşük FPS'te çözünürlüğü otomatik azalt
  _adaptQuality(dt) {
    this._fpsAcc = (this._fpsAcc || 0) + dt; this._fpsN = (this._fpsN || 0) + 1;
    if (this._fpsAcc < 2) return;
    const fps = this._fpsN / this._fpsAcc; this._fpsAcc = 0; this._fpsN = 0;
    if (fps < 38 && this.dpr > 1) {
      this.dpr = Math.max(1, this.dpr - 0.25);
      this.renderer.setPixelRatio(this.dpr); this.resize();
    } else if (fps < 30 && !this.lowPower) {
      this.lowPower = true; this.mirrorRoot.visible = false;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Bellek temizliği                                                   */
  /* ------------------------------------------------------------------ */
  disposeRobot(index) {
    const R = this.robots[index];
    if (!R || !R.model) return;
    const seen = new Set();
    R.model.traverse(o => {
      if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); }
      const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      mats.forEach(m => {
        if (seen.has(m)) return; seen.add(m);
        for (const k in m) { const v = m[k]; if (v && v.isTexture) v.dispose(); }
        m.dispose();
      });
    });
    R.holder.remove(R.model); R.model = null;
    if (R.mirror) { R.mirror.parent?.parent?.remove(R.mirror.parent); R.mirror = null; }
    R.status = 'disposed';
  }

  dispose() {
    this.renderer.setAnimationLoop(null);
    this._ro.disconnect();
    this.robots.forEach((_, i) => this.disposeRobot(i));
    this.scene.traverse(o => {
      o.geometry?.dispose?.();
      const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      mats.forEach(m => m.dispose?.());
    });
    this.envTex.dispose(); this.shadowTex.dispose(); this.particleTex.dispose();
    this.controls.dispose();
    this.renderer.dispose();
  }
}

function describeLoadError(err, path) {
  const msg = String(err?.message || err || '');
  if (/404|not found/i.test(msg)) return `Model dosyası bulunamadı: ${path}`;
  if (/JSON|magic|Unexpected token|glTF/i.test(msg)) return `Model dosyası okunamadı (geçerli bir GLB değil): ${path}`;
  if (/Failed to fetch|NetworkError|network/i.test(msg)) return `Ağ hatası nedeniyle model indirilemedi: ${path}`;
  return `Model yüklenemedi: ${path}`;
}
