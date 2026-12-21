// Usage: node optimize2.mjs <src.glb> <out.glb> <targetTris> <maxErr> <creaseDeg> <texSize>
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, textureCompress, draco } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import draco3d from 'draco3dgltf';
import sharp from 'sharp';

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'draco3d.decoder': await draco3d.createDecoderModule(),
  'draco3d.encoder': await draco3d.createEncoderModule(),
});
await MeshoptSimplifier.ready;
const [src, out, targetTris, maxErr, creaseDeg, texSize] = process.argv.slice(2);
const doc = await io.read(src);
const prims = [];
for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) prims.push(p);
function hasTexture(mat) {
  if (!mat) return false;
  return !!(mat.getBaseColorTexture() || mat.getNormalTexture() || mat.getEmissiveTexture() ||
    mat.getMetallicRoughnessTexture() || mat.getOcclusionTexture());
}
const triCount = p => (p.getIndices() ? p.getIndices().getCount() : p.getAttribute('POSITION').getCount()) / 3;
const totalTris = prims.reduce((a, p) => a + triCount(p), 0);
const simpTris = prims.filter(p => { const m = p.getMaterial(); return p.getMode() === 4 && !hasTexture(m) && !(m && m.getAlphaMode() !== 'OPAQUE') && triCount(p) >= 25000; }).reduce((a, p) => a + triCount(p), 0);
const ratio = Math.min(1, Math.max(0.01, (+targetTris - (totalTris - simpTris)) / simpTris));
const cosC = Math.cos(+creaseDeg * Math.PI / 180);
let outTris = 0;


for (const p of prims) {
  // Küçük, dokulu veya saydam parçalar olduğu gibi kalır
  const mat = p.getMaterial();
  if (p.getMode() !== 4 || hasTexture(mat) || (mat && mat.getAlphaMode() !== 'OPAQUE') || triCount(p) < 25000) { outTris += triCount(p); continue; }
  const posA = p.getAttribute('POSITION');
  const P = posA.getArray();
  const n = P.length / 3;
  const I = p.getIndices() ? p.getIndices().getArray() : Uint32Array.from({ length: n }, (_, i) => i);
  if (process.env.KEEP_NORMALS && p.getAttribute('NORMAL')) {
    // Orijinal normalleri koru: konum+normal ile birleştir, normal duyarlı sadeleştir
    const N = p.getAttribute('NORMAL').getArray();
    const map = new Map(); const remap = new Uint32Array(n); const np = [], nn = [];
    for (let i = 0; i < n; i++) {
      const k = P[3*i].toFixed(6)+','+P[3*i+1].toFixed(6)+','+P[3*i+2].toFixed(6)+'|'+Math.round(N[3*i]*64)+','+Math.round(N[3*i+1]*64)+','+Math.round(N[3*i+2]*64);
      let j = map.get(k);
      if (j === undefined) { j = np.length/3; map.set(k, j); np.push(P[3*i],P[3*i+1],P[3*i+2]); nn.push(N[3*i],N[3*i+1],N[3*i+2]); }
      remap[i] = j;
    }
    const pos = new Float32Array(np), nor = new Float32Array(nn);
    let idx = [];
    for (let t = 0; t < I.length; t += 3) { const a=remap[I[t]], b=remap[I[t+1]], c=remap[I[t+2]]; if (a!==b && b!==c && a!==c) idx.push(a,b,c); }
    idx = new Uint32Array(idx);
    const target = Math.max(3, Math.floor(idx.length * ratio / 3) * 3);
    const [simp] = MeshoptSimplifier.simplifyWithAttributes(idx, pos, 3, nor, 3, [0.6,0.6,0.6], null, target, +maxErr, process.env.LOCK ? ['LockBorder'] : []);
    const used = new Map(); const oP = [], oN = [], oI = new Uint32Array(simp.length);
    for (let k = 0; k < simp.length; k++) { const v = simp[k]; let j = used.get(v);
      if (j === undefined) { j = oP.length/3; used.set(v, j); oP.push(pos[3*v],pos[3*v+1],pos[3*v+2]); oN.push(nor[3*v],nor[3*v+1],nor[3*v+2]); }
      oI[k] = j; }
    outTris += simp.length/3;
    for (const s of p.listSemantics()) if (s !== 'POSITION') p.setAttribute(s, null);
    posA.setArray(new Float32Array(oP));
    p.setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(new Float32Array(oN)).setBuffer(posA.getBuffer()));
    const iA = p.getIndices() || doc.createAccessor().setType('SCALAR').setBuffer(posA.getBuffer());
    iA.setArray(oP.length/3 > 65535 ? oI : new Uint16Array(oI)); p.setIndices(iA);
    continue;
  }
  // 1) weld by position (orijinal normaller aday olarak saklanır)
  const ON = process.env.TRANSFER && p.getAttribute('NORMAL') ? p.getAttribute('NORMAL').getArray() : null;
  const cand = [];
  const map = new Map(); const remap = new Uint32Array(n); const np = [];
  for (let i = 0; i < n; i++) {
    const k = P[3 * i].toFixed(6) + ',' + P[3 * i + 1].toFixed(6) + ',' + P[3 * i + 2].toFixed(6);
    let j = map.get(k);
    if (j === undefined) { j = np.length / 3; map.set(k, j); np.push(P[3 * i], P[3 * i + 1], P[3 * i + 2]); cand.push([]); }
    remap[i] = j;
    if (ON) cand[j].push(ON[3 * i], ON[3 * i + 1], ON[3 * i + 2]);
  }
  const pos = new Float32Array(np);
  let idx = [];
  for (let t = 0; t < I.length; t += 3) {
    const a = remap[I[t]], b = remap[I[t + 1]], c = remap[I[t + 2]];
    if (a !== b && b !== c && a !== c) idx.push(a, b, c);
  }
  idx = new Uint32Array(idx);
  // 2) simplify
  const target = Math.max(3, Math.floor(idx.length * ratio / 3) * 3);
  const [simp] = MeshoptSimplifier.simplify(idx, pos, 3, target, +maxErr, []);
  // 3) creased normals, split vertices where faces meet at sharp angles
  const T = simp.length / 3;
  const fn = new Float32Array(T * 3);
  const vf = new Map();
  for (let t = 0; t < T; t++) {
    const a = simp[3 * t], b = simp[3 * t + 1], c = simp[3 * t + 2];
    const ux = pos[3 * b] - pos[3 * a], uy = pos[3 * b + 1] - pos[3 * a + 1], uz = pos[3 * b + 2] - pos[3 * a + 2];
    const vx = pos[3 * c] - pos[3 * a], vy = pos[3 * c + 1] - pos[3 * a + 1], vz = pos[3 * c + 2] - pos[3 * a + 2];
    fn[3 * t] = uy * vz - uz * vy; fn[3 * t + 1] = uz * vx - ux * vz; fn[3 * t + 2] = ux * vy - uy * vx; // area weighted
    for (const v of [a, b, c]) { let l = vf.get(v); if (!l) vf.set(v, l = []); l.push(t); }
  }
  const unit = t => { const x = fn[3 * t], y = fn[3 * t + 1], z = fn[3 * t + 2]; const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
  const outPos = [], outNor = [], outIdx = []; const key = new Map();
  for (let t = 0; t < T; t++) {
    const nt = unit(t);
    for (let k = 0; k < 3; k++) {
      const v = simp[3 * t + k];
      let sx = 0, sy = 0, sz = 0;
      if (ON && cand[v].length) {
        // Orijinal normali geri aktar: yüzey yönüne en uygun aday
        const c = cand[v]; let best = -2;
        for (let q = 0; q < c.length; q += 3) { const d = c[q] * nt[0] + c[q + 1] * nt[1] + c[q + 2] * nt[2]; if (d > best) { best = d; sx = c[q]; sy = c[q + 1]; sz = c[q + 2]; } }
        if (best > 0.2) {
          const kk = v + '|' + Math.round(sx * 500) + ',' + Math.round(sy * 500) + ',' + Math.round(sz * 500);
          let j = key.get(kk);
          if (j === undefined) { j = outPos.length / 3; key.set(kk, j); outPos.push(pos[3 * v], pos[3 * v + 1], pos[3 * v + 2]); outNor.push(sx, sy, sz); }
          outIdx.push(j); continue;
        }
        sx = sy = sz = 0;
      }
      for (const g of vf.get(v)) { const ng = unit(g); if (nt[0] * ng[0] + nt[1] * ng[1] + nt[2] * ng[2] >= cosC) { sx += fn[3 * g]; sy += fn[3 * g + 1]; sz += fn[3 * g + 2]; } }
      const l = Math.hypot(sx, sy, sz) || 1; sx /= l; sy /= l; sz /= l;
      const kk = v + '|' + Math.round(sx * 500) + ',' + Math.round(sy * 500) + ',' + Math.round(sz * 500);
      let j = key.get(kk);
      if (j === undefined) { j = outPos.length / 3; key.set(kk, j); outPos.push(pos[3 * v], pos[3 * v + 1], pos[3 * v + 2]); outNor.push(sx, sy, sz); }
      outIdx.push(j);
    }
  }
  outTris += T;
  // write back (drop attributes no longer meaningful: UV without texture, vertex colors kept? none present)
  for (const s of p.listSemantics()) if (s !== 'POSITION') p.setAttribute(s, null);
  posA.setArray(new Float32Array(outPos));
  const nAcc = doc.createAccessor().setType('VEC3').setArray(new Float32Array(outNor)).setBuffer(posA.getBuffer());
  p.setAttribute('NORMAL', nAcc);
  const iAcc = p.getIndices() || doc.createAccessor().setType('SCALAR').setBuffer(posA.getBuffer());
  iAcc.setArray(outPos.length / 3 > 65535 ? new Uint32Array(outIdx) : new Uint16Array(outIdx));
  p.setIndices(iAcc);
}
doc.getRoot().listExtensionsUsed().filter(e => e.extensionName === 'KHR_draco_mesh_compression').forEach(e => e.dispose());
await doc.transform(
  dedup(), prune(),
  // Dokular orijinal biçiminde korunur (görünüm birebir aynı kalsın)
  draco({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 12, method: 'edgebreaker' }),
);
await io.write(out, doc);
console.log(out.split('/').pop(), 'tris', Math.round(totalTris), '->', Math.round(outTris));
