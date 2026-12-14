// Draws the body in a few batched draw calls.
//
// Structures share large vertex and index buffers ("pages"). Each page has one mesh per material in use, and that
// mesh draws just the ranges of the structures wearing the material, at the detail their size on screen needs,
// with a single multi-draw. What differs between structures (colour, roughness, highlight) lives in a texture
// indexed by structure, so it costs no draw calls.
import * as THREE from 'three';
import {fetchPack, breathe} from './pack.js';

const FULL = 0, COARSE = 3;
const PAGE_VERTICES = 65535; // so indices fit in 16 bits: WebGL 2 reads index 65535 as "restart"
const MAX_ERROR_PX = 0.6;    // device pixels a simplified surface may stray by while the body moves
const GLASS_ERROR_PX = 1.2;  // faint glass hides more
const DRAW_FIRST = {muscles: 0, skeleton: 1}; // outer layers first, so what they cover fails the depth test early

// The female figure is the stored one moved by a warp, sampled from a small 3D texture. morph: 0 male, 1 female.
// Shared by every material that draws the body, so all of them move together.
const FIGURE_GLSL = `uniform highp sampler3D warpTex; uniform vec3 warpOrigin; uniform vec3 warpSize; uniform float warpStep; uniform vec4 stored; uniform float morph;
vec3 warpShift(vec3 w){ vec3 g = (vec3(abs(w.x), w.yz) - warpOrigin) / warpStep;
  vec3 d = texture(warpTex, (clamp(g, vec3(0.), warpSize - 1.) + .5) / warpSize).xyz;
  if (w.x < 0.) d.x = -d.x;
  return d * morph; }
vec3 figurePosition(vec3 raw){ return morph == 0. ? raw : raw + warpShift(raw * stored.w + stored.xyz) / stored.w; }
vec3 figureNormal(vec3 raw, vec3 n){ if (morph == 0.) return n;
  vec3 w = raw * stored.w + stored.xyz; float e = warpStep * .5;
  mat3 j = mat3(1.) + mat3(warpShift(w + vec3(e,0,0)) - warpShift(w - vec3(e,0,0)), warpShift(w + vec3(0,e,0)) - warpShift(w - vec3(0,e,0)), warpShift(w + vec3(0,0,e)) - warpShift(w - vec3(0,0,e))) / (2. * e);
  return mat3(cross(j[1], j[2]), cross(j[2], j[0]), cross(j[0], j[1])) * n; }
`;
const figureUniforms = {warpTex: {value: null}, warpOrigin: {value: new THREE.Vector3()}, warpSize: {value: new THREE.Vector3(1, 1, 1)}, warpStep: {value: 1}, stored: {value: new THREE.Vector4(0, 0, 0, 1)}, morph: {value: 0}};
// For the app's own shader materials: the vertex shader calls figurePosition and figureNormal.
export const figured = {glsl: FIGURE_GLSL, uniforms: figureUniforms};

// Lets a standard material take its colour, roughness and highlight from the structure texture.
function perPart(material, table, muscle = false, section = false, painted = false) {
  material.onBeforeCompile = (sh) => {
    sh.uniforms.partTable = {value: table};
    Object.assign(sh.uniforms, figureUniforms);
    sh.vertexShader = FIGURE_GLSL + 'attribute float part;\nuniform sampler2D partTable;\nvarying vec4 vPart;\nvarying vec3 vGlow;\n' + sh.vertexShader
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = figureNormal(position, objectNormal);')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
transformed = figurePosition(transformed);
ivec2 partAt = ivec2(int(part + 0.5), 0);
vPart = texelFetch(partTable, partAt, 0);
vGlow = texelFetch(partTable, partAt + ivec2(0, 1), 0).rgb;`);
    let colour = 'diffuseColor.rgb = vPart.rgb;', rough = 'roughnessFactor = vPart.a;';
    if (muscle) {
      // belly separates red muscle from pale, glossier tendon.
      sh.uniforms.tendon = {value: new THREE.Color('#e4d8c2')};
      sh.vertexShader = 'attribute float belly;\nvarying float vBelly;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBelly = belly;');
      sh.fragmentShader = 'uniform vec3 tendon;\nvarying float vBelly;\n' + sh.fragmentShader;
      colour = 'float bellyK = smoothstep(0.15, 0.85, vBelly);\ndiffuseColor.rgb = mix(tendon, vPart.rgb, bellyK);';
      rough = 'roughnessFactor = mix(0.32, vPart.a, bellyK);';
    }
    if (painted) {
      // uv and belly are a linear colour multiplier, halved: brows, lips, flush and hairline.
      sh.vertexShader = 'attribute float belly;\nvarying vec3 vPaint;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPaint = 2.0 * vec3(uv, belly);');
      sh.fragmentShader = 'varying vec3 vPaint;\n' + sh.fragmentShader;
      colour = 'diffuseColor.rgb = vPart.rgb * vPaint;';
    }
    sh.fragmentShader = 'varying vec4 vPart;\nvarying vec3 vGlow;\n' + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>\n${colour}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${rough}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vGlow;');
    // Where a closed surface is cut away, its inside shows: drawn flat, it reads as the cut face of solid tissue.
    if (section) sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', '#include <opaque_fragment>\nif (!gl_FrontFacing) gl_FragColor.rgb = mix(vPart.rgb, vec3(1.0), 0.16) + vGlow;');
  };
  material.customProgramCacheKey = () => painted ? 'body-painted' : muscle ? 'body-muscle' : section ? 'body-section' : 'body-part';
  return material;
}

export class Body {
  constructor(renderer, parts, fibre) {
    this.renderer = renderer;
    this.group = new THREE.Group();
    this.items = [];
    this.systems = [];

    this.byId = new Map(parts.map((p) => [p.id, p]));
    this.width = parts.length;
    this.table = new THREE.DataTexture(new Float32Array(this.width * 2 * 4), this.width, 2, THREE.RGBAFormat, THREE.FloatType);
    this.lit = -1;

    this.solid = perPart(new THREE.MeshStandardMaterial({metalness: 0}), this.table);
    this.muscle = perPart(new THREE.MeshStandardMaterial({metalness: 0, normalMap: fibre, normalScale: new THREE.Vector2(0.85, 0.85)}), this.table, true);
    this.clear = perPart(new THREE.MeshPhysicalMaterial({transparent: true, opacity: 0.16, metalness: 0, clearcoat: 1, depthWrite: false}), this.table);

    this.painted = perPart(new THREE.MeshStandardMaterial({metalness: 0, defines: {STANDARD: '', USE_UV: ''}}), this.table, false, false, true);

    // The cutaway: draws only what lies on the positive side of the plane.
    this.plane = new THREE.Plane();
    this.section = perPart(new THREE.MeshStandardMaterial({metalness: 0, side: THREE.DoubleSide, clippingPlanes: [this.plane]}), this.table, false, true);
    renderer.localClippingEnabled = true;

    this.frustum = new THREE.Frustum();
    this.matrix = new THREE.Matrix4();
    this.forward = new THREE.Vector3();
    this.raycaster = new THREE.Raycaster();
    this.hit = new THREE.Vector3();
    this.warp = null;
    this.warped = new WeakMap();  // page.pos -> the female positions of the parts picked so far
  }

  setWarp(warp) {
    this.warp = warp;
    const [x, y, z] = warp.size, tex = new THREE.Data3DTexture(warp.texels(), x, y, z);
    Object.assign(tex, {format: THREE.RGBAFormat, type: THREE.FloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter});
    if (!this.renderer.extensions.has('OES_texture_float_linear')) {  // half floats always filter
      tex.image.data = Uint16Array.from(tex.image.data, THREE.DataUtils.toHalfFloat);
      tex.type = THREE.HalfFloatType;
    }
    tex.needsUpdate = true;
    figureUniforms.warpTex.value = tex;
    figureUniforms.warpOrigin.value.set(...warp.origin);
    figureUniforms.warpSize.value.set(x, y, z);
    figureUniforms.warpStep.value = warp.step;
  }

  // The parts' bounds have already moved to the figure being shown.
  setFigure(female) {
    this.female = female;
    for (const item of this.items) this.fitSphere(item);
  }
  setMorph(amount) { figureUniforms.morph.value = amount; }

  fitSphere(item) {
    new THREE.Box3(new THREE.Vector3(...item.part.min), new THREE.Vector3(...item.part.max)).getBoundingSphere(item.sphere);
    item.sphere.radius += 0.002;
  }

  // An item's vertices as they stand in the figure on show, warped on first need.
  positions(item) {
    const {pos} = item.page;
    if (!this.female) return pos;
    let store = this.warped.get(pos);
    if (!store) this.warped.set(pos, store = {pos: new Float32Array(pos.length), done: new Set()});
    if (!store.done.has(item.base)) {
      store.done.add(item.base);
      const {x, y, z} = this.origin, s = this.step, v = [0, 0, 0], to = [0, 0, 0];
      for (let i = item.base * 4, end = i + item.held * 4; i < end; i += 4) {
        v[0] = x + pos[i] * s; v[1] = y + pos[i + 1] * s; v[2] = z + pos[i + 2] * s;
        this.warp.point(v, 0, to, 0);
        store.pos[i] = (to[0] - x) / s; store.pos[i + 1] = (to[1] - y) / s; store.pos[i + 2] = (to[2] - z) / s;
      }
    }
    return store.pos;
  }

  setLook(part, colour, roughness) {
    this.table.image.data.set([colour.r, colour.g, colour.b, roughness], part.idx * 4);
    this.table.needsUpdate = true;
  }

  // At most one structure is highlighted.
  highlight(part, colour, amount = 0) {
    const idx = part?.idx ?? -1;
    if (idx === this.lit) return;
    const data = this.table.image.data;
    if (this.lit >= 0) data.fill(0, (this.width + this.lit) * 4, (this.width + this.lit) * 4 + 3);
    if (idx >= 0) data.set([colour.r * amount, colour.g * amount, colour.b * amount], (this.width + idx) * 4);
    this.lit = idx;
    this.table.needsUpdate = true;
  }

  // ---------- Loading ----------

  // The whole body at its coarsest level.
  async loadPreview(url) {
    const pack = await fetchPack(url);
    const {origin, step, errors, systems} = pack.header;
    this.origin = new THREE.Vector3(...origin);
    this.step = step;
    figureUniforms.stored.value.set(...origin, step);
    this.errors = errors;
    for (const {name, uv, parts} of systems) {
      const sys = {name, uv, pages: [], items: []};
      for (const r of parts) {
        const part = this.byId.get(r.id);
        const item = {part, count: r.n, coarse: r.coarse, counts: r.counts, uv: !!r.uv, idx: part ? part.idx : 0,
          ranges: [null, null, null, null], level: COARSE, visible: false, material: null, depth: 0};
        if (part) {
          item.sphere = new THREE.Sphere();
          this.fitSphere(item);
          item.solid = !item.uv ? this.solid : name === 'skin' ? this.painted : this.muscle;
          this.items.push(item);
        }
        sys.items.push(item);
      }
      const streams = this.readVertices(pack, `${name}.`, sys, (it) => it.coarse);
      streams.levels = [];
      streams.levels[COARSE] = this.readLevel(pack, `${name}.i3`, sys, COARSE);
      await this.buildPages(sys, streams, (it) => it.coarse);
      this.systems.push(sys);
      await breathe();
    }
    return this.items;
  }

  // Swaps one system's preview for its full detail.
  async loadDetail(name, url) {
    const pack = await fetchPack(url), sys = this.systems.find((s) => s.name === name);
    if (!sys) return;
    const rest = this.readVertices(pack, '', sys, (it) => it.count - it.coarse);
    await breathe();

    // Every structure's preview vertices, then the ones this pack adds.
    const total = sys.items.reduce((n, it) => n + it.count, 0);
    const pos = new Uint16Array(total * 4), normal = new Int8Array(total * 4), extra = sys.uv ? new Uint16Array(total * 4) : null;
    let at = 0, from = 0;
    for (const it of sys.items) {
      const {page, base} = it, a = base * 4, b = a + it.coarse * 4, to = at + it.coarse * 4, added = (it.count - it.coarse) * 4;
      pos.set(page.pos.subarray(a, b), at);
      pos.set(rest.pos.subarray(from, from + added), to);
      normal.set(page.normal.subarray(a, b), at);
      normal.set(rest.normal.subarray(from, from + added), to);
      if (extra) {
        if (page.extra) extra.set(page.extra.subarray(a, b), at);
        extra.set(rest.extra.subarray(from, from + added), to);
      }
      at = to + added; from += added;
    }

    const levels = [];
    levels[COARSE] = sys.items.map((it) => {
      const [start, count] = it.ranges[COARSE];
      const out = new Uint32Array(count);
      for (let i = 0; i < count; i++) out[i] = it.page.index[start + i] - it.base;
      return out;
    });
    for (let level = COARSE - 1; level >= FULL; level--) {
      await breathe();
      levels[level] = this.readLevel(pack, `i${level}`, sys, level);
    }
    await this.buildPages(sys, {pos, normal, extra, levels}, (it) => it.count);
  }

  readVertices(pack, prefix, sys, size) {
    const n = sys.items.reduce((a, it) => a + size(it), 0);
    return {
      pos: new Uint16Array(pack.vertices(`${prefix}pos`, n, 8).buffer),
      normal: new Int8Array(pack.vertices(`${prefix}nor`, n, 4, 'OCTAHEDRAL').buffer),
      extra: sys.uv ? new Uint16Array(pack.vertices(`${prefix}extra`, n, 8).buffer) : null,
    };
  }

  readLevel(pack, key, sys, level) {
    const all = pack.indices(key, sys.items.reduce((a, it) => a + it.counts[level], 0));
    let at = 0;
    return sys.items.map((it) => all.subarray(at, at += it.counts[level]));
  }

  async buildPages(sys, streams, size) {
    const drafts = [], open = new Map();
    let from = 0;
    sys.items.forEach((item, i) => {
      const n = size(item), indices = streams.levels.reduce((a, lists) => a + lists[i].length, 0);
      let d = open.get(item.uv);
      if (!d || d.vertices + n > PAGE_VERTICES) {
        d = {members: [], vertices: 0, indices: 0, uv: item.uv};
        drafts.push(d);
        open.set(item.uv, d);
      }
      d.members.push({item, i, n, from, base: d.vertices});
      d.vertices += n; d.indices += indices; from += n;
    });

    // Built aside and swapped in at once, so no frame sees a half-built system.
    const built = [];
    for (const d of drafts) {
      built.push(this.buildPage(sys, d, streams));
      await breathe();
    }
    const old = sys.pages;
    sys.pages = built.map(({page, placed}) => {
      for (const {item, n, base, ranges} of placed) Object.assign(item, {page, held: n, base, ranges});
      return page;
    });
    for (const page of old) {
      for (const batch of page.batches.values()) this.group.remove(batch.mesh);
      page.geometry.dispose();
    }
  }

  buildPage(sys, draft, streams) {
    const {members, vertices, uv} = draft;
    const pos = new Uint16Array(vertices * 4), normal = new Int8Array(vertices * 4), extra = uv ? new Uint16Array(vertices * 4) : null;
    const index = vertices > PAGE_VERTICES ? new Uint32Array(draft.indices) : new Uint16Array(draft.indices);
    const placed = [];
    let end = 0;
    for (const {item, i, n, from, base} of members) {
      const a = from * 4, b = a + n * 4, o = base * 4;
      pos.set(streams.pos.subarray(a, b), o);
      for (let j = o + 3; j < o + n * 4; j += 4) pos[j] = item.idx;
      normal.set(streams.normal.subarray(a, b), o);
      extra?.set(streams.extra.subarray(a, b), o);
      const ranges = [null, null, null, null];
      for (let level = COARSE; level >= FULL; level--) {
        const list = streams.levels[level]?.[i];
        if (list?.length) {
          ranges[level] = [end, list.length];
          for (let j = 0; j < list.length; j++) index[end++] = list[j] + base;
        } else if (level < COARSE) ranges[level] = ranges[level + 1]; // no data of its own: same as the next coarser level
        else ranges[level] = [end, 0];
      }
      placed.push({item, n, base, ranges});
    }

    const geometry = new THREE.BufferGeometry();
    const p = new THREE.InterleavedBuffer(pos, 4), n = new THREE.InterleavedBuffer(normal, 4);
    geometry.setAttribute('position', new THREE.InterleavedBufferAttribute(p, 3, 0));
    geometry.setAttribute('part', new THREE.InterleavedBufferAttribute(p, 1, 3));
    geometry.setAttribute('normal', new THREE.InterleavedBufferAttribute(n, 3, 0, true));
    if (extra) {
      const e = new THREE.InterleavedBuffer(extra, 4);
      geometry.setAttribute('uv', new THREE.InterleavedBufferAttribute(e, 2, 0, true));
      geometry.setAttribute('belly', new THREE.InterleavedBufferAttribute(e, 1, 2, true));
    }
    geometry.setIndex(new THREE.BufferAttribute(index, 1));
    geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(32768, 32768, 32768), 56756);
    geometry.setDrawRange(0, 0); // three binds everything, then draw() issues the real ranges

    const page = {geometry, pos, normal, extra, index, batches: new Map(), capacity: members.length, order: DRAW_FIRST[sys.name] ?? 2};
    return {page, placed};
  }

  // ---------- Drawing ----------

  batchFor(page, material) {
    let batch = page.batches.get(material);
    if (batch) return batch;
    const mesh = new THREE.Mesh(page.geometry, material);
    batch = {mesh, n: 0, starts: new Int32Array(page.capacity), counts: new Int32Array(page.capacity)};
    mesh.position.copy(this.origin);
    mesh.scale.setScalar(this.step);
    mesh.updateMatrix();
    mesh.matrixAutoUpdate = false;
    mesh.frustumCulled = false;
    // Opaque pages go outside in. Glass goes over them and needs no sorting: it is all one colour, so any order blends the same.
    mesh.renderOrder = !material.transparent ? page.order - 3 : material === this.clear ? 1 : material.userData.order ?? 5;
    mesh.onAfterRender = (renderer) => this.draw(renderer, page, batch);
    this.group.add(mesh);
    page.batches.set(material, batch);
    return batch;
  }

  draw(renderer, page, {n, starts, counts}) {
    if (!n) return;
    const gl = renderer.getContext();
    const type = page.index.BYTES_PER_ELEMENT === 4 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
    if (renderer.extensions.has('WEBGL_multi_draw')) renderer.extensions.get('WEBGL_multi_draw').multiDrawElementsWEBGL(gl.TRIANGLES, counts, 0, type, starts, 0, n);
    else for (let i = 0; i < n; i++) gl.drawElements(gl.TRIANGLES, counts[i], type, starts[i]);
  }

  // Run before each render: chooses what each batch draws and at which level.
  // While the body moves the levels follow size on screen; a still body is always drawn in full.
  update(camera, moving) {
    for (const sys of this.systems) {
      for (const page of sys.pages) for (const batch of page.batches.values()) batch.n = 0;
    }
    camera.updateMatrixWorld();
    this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    camera.getWorldDirection(this.forward);
    const pxPerMetre = this.renderer.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));

    const eye = this.forward.dot(camera.position), seen = [];
    for (const item of this.items) {
      if (!item.visible || !this.frustum.intersectsSphere(item.sphere)) continue;
      item.depth = this.forward.dot(item.sphere.center) - eye - item.sphere.radius;
      let level = moving ? COARSE : FULL;
      const maxPx = item.material.transparent && item.material !== this.clear ? GLASS_ERROR_PX : MAX_ERROR_PX;
      const allowed = maxPx * Math.max(item.depth, camera.near) / pxPerMetre;
      while (level > FULL && this.errors[level] > allowed) level--;
      item.level = level;
      seen.push(item);
    }
    seen.sort((a, b) => a.depth - b.depth);
    for (const item of seen) {
      const [start, count] = item.ranges[item.level];
      if (!count) continue;
      const batch = this.batchFor(item.page, item.material);
      batch.starts[batch.n] = start * item.page.index.BYTES_PER_ELEMENT;
      batch.counts[batch.n++] = count;
    }

    for (const sys of this.systems) {
      for (const page of sys.pages) for (const batch of page.batches.values()) batch.mesh.visible = batch.n > 0;
    }
  }

  // Compiles every program the app can need, so the first selection doesn't stall on it.
  async warm(materials, camera, scene) {
    const pages = this.systems.flatMap((s) => s.pages);
    const plain = pages.find((p) => !p.extra), fibred = pages.find((p) => p.extra), set = new THREE.Group();
    for (const material of materials) {
      const page = material === this.muscle ? fibred : plain;
      if (page) set.add(new THREE.Mesh(page.geometry, material));
    }
    await this.renderer.compileAsync(set, camera, scene);
  }

  // ---------- Queries ----------

  // The structure under a screen point, found on the CPU so nothing waits for the GPU to read pixels back.
  pick(ndc, camera, pickable) {
    camera.updateMatrixWorld();
    this.raycaster.setFromCamera(ndc, camera);
    const {ray} = this.raycaster, candidates = [];
    for (const item of this.items) {
      if (!item.visible || !ray.intersectsSphere(item.sphere) || !pickable(item)) continue;
      const along = this.hit.subVectors(item.sphere.center, ray.origin).dot(ray.direction);
      candidates.push({item, near: (along - item.sphere.radius) / this.step});
    }
    candidates.sort((a, b) => a.near - b.near);

    const origin = this.hit.subVectors(ray.origin, this.origin).divideScalar(this.step);
    // What the near plane clips isn't drawn, so it can't be picked either.
    const clip = camera.near / ray.direction.dot(camera.getWorldDirection(this.forward)) / this.step;
    const side = this.plane.distanceToPoint(ray.origin) / this.step, rate = this.plane.normal.dot(ray.direction);
    let best = Infinity, found = null;
    for (const {item, near} of candidates) {
      if (near >= best) break;
      // A cut part exists on one side of the plane only, and its inside can be hit.
      const cut = item.material === this.section, cross = -side / rate;
      if (cut && side < 0 && rate <= 0) continue;
      const from = cut && side < 0 ? Math.max(clip, cross) : clip, to = cut && side >= 0 && rate < 0 ? Math.min(best, cross) : best;
      const t = nearestHit(origin, ray.direction, this.positions(item), item.page.index, item.ranges[item.level], from, to, cut);
      if (cut && t === to) continue;
      if (t < best) { best = t; found = item; }
    }
    return found?.part ?? null;
  }

  // The point on a structure's surface nearest to target.
  closestVertex(item, target, out) {
    const pos = this.positions(item), {held} = item; // until its detail arrives a page holds only a structure's coarse vertices
    const t = this.hit.subVectors(target, this.origin).divideScalar(this.step);
    let best = Infinity, at = item.base * 4;
    for (let i = item.base * 4, end = i + held * 4; i < end; i += 4) {
      const d = (pos[i] - t.x) ** 2 + (pos[i + 1] - t.y) ** 2 + (pos[i + 2] - t.z) ** 2;
      if (d < best) { best = d; at = i; }
    }
    return out.set(pos[at], pos[at + 1], pos[at + 2]).multiplyScalar(this.step).add(this.origin);
  }
}

// Möller–Trumbore over one index range, in storage units. Back faces count only where they are drawn.
function nearestHit(o, d, pos, index, [start, count], clip, best, bothFaces = false) {
  const ox = o.x, oy = o.y, oz = o.z, dx = d.x, dy = d.y, dz = d.z;
  for (let i = start, end = start + count; i < end; i += 3) {
    const a = index[i] * 4, b = index[i + 1] * 4, c = index[i + 2] * 4;
    const ax = pos[a], ay = pos[a + 1], az = pos[a + 2];
    const ux = pos[b] - ax, uy = pos[b + 1] - ay, uz = pos[b + 2] - az;
    const vx = pos[c] - ax, vy = pos[c + 1] - ay, vz = pos[c + 2] - az;
    const px = dy * vz - dz * vy, py = dz * vx - dx * vz, pz = dx * vy - dy * vx;
    const det = ux * px + uy * py + uz * pz;
    if (bothFaces ? det === 0 : det <= 0) continue;
    const sign = det < 0 ? -1 : 1, size = det * sign;
    const sx = ox - ax, sy = oy - ay, sz = oz - az, u = (sx * px + sy * py + sz * pz) * sign;
    if (u < 0 || u > size) continue;
    const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, v = (dx * qx + dy * qy + dz * qz) * sign;
    if (v < 0 || u + v > size) continue;
    const t = (vx * qx + vy * qy + vz * qz) / det;
    if (t > clip && t < best) best = t;
  }
  return best;
}
