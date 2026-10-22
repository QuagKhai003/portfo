// ── Materials ──
// every material is registered with its own environment strength (scaled by the intro light-up) and, where it can
// catch a hot highlight, its HDR output is capped below the bloom threshold: metal glints, it never glows
const envMats = []
const reg = (m, env) => { m.userData.env = env; envMats.push(m); return m }
const capped = (m, v = 0.9) => {
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>\n  gl_FragColor.rgb = min(gl_FragColor.rgb, vec3(${v.toFixed(2)}));`) }
  m.customProgramCacheKey = () => 'cap' + v
  return m
}
const metalBlack = capped(reg(new THREE.MeshPhysicalMaterial({ color: '#1d1d22', metalness: 0.92, roughness: 0.27, anisotropy: 0.55, anisotropyRotation: Math.PI / 2 }), 0.9))
const metalSatin = capped(reg(new THREE.MeshPhysicalMaterial({ color: '#1e1e24', metalness: 0.85, roughness: 0.52 }), 0.5))
const steel = capped(reg(new THREE.MeshPhysicalMaterial({ color: '#80818b', metalness: 0.9, roughness: 0.46 }), 0.8), 0.72)
const piano = capped(reg(new THREE.MeshPhysicalMaterial({ color: '#0b0b0e', metalness: 0.5, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08 }), 1.0), 0.85)
const gold = capped(reg(new THREE.MeshPhysicalMaterial({ color: '#e9be62', metalness: 0.72, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.15 }), 1.6), 0.92)
const lining = reg(new THREE.MeshPhysicalMaterial({ color: '#17171c', roughness: 0.95, sheen: 0.7, sheenRoughness: 0.5, sheenColor: new THREE.Color('#44444f') }), 0.2)   // plain suede
const led = (color) => { const m = new THREE.MeshStandardMaterial({ color: '#111', emissive: color, emissiveIntensity: 0.5 }); m.userData.keepEmissive = true; return m }
// the toy town inside: flat-shaded, matte, one shared material per colour
const toys = {}
const toy = (hex) => (toys[hex] ||= capped(reg(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.8, flatShading: true }), 0.6), 0.95))

// ── Groups ──
const rig = new THREE.Group(); scene.add(rig)
const body = new THREE.Group(); rig.add(body)
const boxParts = new THREE.Group(); body.add(boxParts)
const TAU = Math.PI * 2
const mesh = (geo, mat, parent, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m }
const group = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g }
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d)
const cyl = (rt, rb, h, seg = 24) => new THREE.CylinderGeometry(rt, rb, h, seg)

function roundedRect(w, h, r) {
  const s = new THREE.Shape()
  s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r)
  s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2)
  s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r)
  s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2)
  return s
}
const extrudeY = (shape, depth, opts = {}) => { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 12, ...opts }); g.rotateX(-Math.PI / 2); return g }
const worldUvXZ = (geo) => { const p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), p.getZ(i)) }
// a flat-lying spur gear: teeth of height toothH around radius r, a hub hole and lightening holes, thickness up +y
function gearGeo(r, teeth, depth, toothH, spokes = 5) {
  const s = new THREE.Shape()
  for (let i = 0; i < teeth * 4; i++) {
    const a = (i / (teeth * 4)) * TAU, rr = i % 4 === 1 || i % 4 === 2 ? r : r - toothH
    i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr)
  }
  const h = new THREE.Path(); h.absarc(0, 0, r * 0.18, 0, TAU, true); s.holes.push(h)
  for (let k = 0; k < spokes; k++) { const a = (k / spokes) * TAU, p = new THREE.Path(); p.absarc(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.16, 0, TAU, true); s.holes.push(p) }
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2, curveSegments: 8 })
  g.rotateX(-Math.PI / 2)
  return g
}

// ── Base: machined black ring, satin floor plate, the toy town's lavender ground ──
const ringShape = roundedRect(BW, BD, BR)
ringShape.holes.push(roundedRect(BW - 2 * WALL, BD - 2 * WALL, BR * 0.4))
const baseGeo = extrudeY(ringShape, BH - 0.02, { bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.012, bevelSegments: 3 }); baseGeo.translate(0, 0.01, 0)
mesh(baseGeo, [metalSatin, metalBlack], boxParts)
mesh(extrudeY(roundedRect(BW, BD, BR), 0.05), metalSatin, boxParts)
const FLOOR = 0.052
const PAL = {
  ground: '#b3a9d9', road: '#8f86bf', walk: '#eeeaf7', white: '#fbfaff', cream: '#fff0d4',
  grass: '#79c94f', leaf: '#3faa4f', leaf2: '#6cc244', trunk: '#8b5a3a',
  coral: '#ff6f4f', yellow: '#ffc533', teal: '#22c3ad', sky: '#4c9dff', pink: '#ff7fae', red: '#ec3f3a',
  orange: '#ff9330', purple: '#8b6cf5', navy: '#2c3566', slate: '#5d6680', dark: '#2a2833', glass: '#9fd4ff',
  kraft: '#d29d5c', tape: '#a8743c', truck: '#3a78e6', lilac: '#c9b8ff', mint: '#9fe6c8',
  skin: ['#f4c9a2', '#dca277', '#9c6644'], hair: ['#2a201c', '#6e4325', '#e3b45a', '#c2442c'],
}
const bedGeo = new THREE.PlaneGeometry(BW - 2 * WALL, BD - 2 * WALL); bedGeo.rotateX(-Math.PI / 2)
mesh(bedGeo, toy(PAL.ground), boxParts, 0, FLOOR, 0).castShadow = false

// ── Lid: a deep cap hinged along the back; plain black top, plain suede inside ──
const HINGE_Y = BH + 0.006
const lid = group(boxParts, 0, HINGE_Y, -BD / 2)
const lidRing = roundedRect(BW, BD, BR); lidRing.holes.push(roundedRect(BW - 2 * WALL, BD - 2 * WALL, BR * 0.4))
const lidWallGeo = extrudeY(lidRing, LID_WALL); lidWallGeo.translate(0, 0, BD / 2)
mesh(lidWallGeo, [metalSatin, metalBlack], lid)
const lidGeo = extrudeY(roundedRect(BW, BD, BR), LID_T, { bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 4 })
lidGeo.translate(0, LID_WALL + 0.02, BD / 2)
mesh(lidGeo, metalBlack, lid)
const lidLinGeo = new THREE.PlaneGeometry(BW - 2 * WALL, BD - 2 * WALL); lidLinGeo.rotateX(Math.PI / 2); worldUvXZ(lidLinGeo)
mesh(lidLinGeo, lining, lid, 0, LID_WALL - 0.002, BD / 2).castShadow = false
for (const x of [-1.9, 0, 1.9]) { const k = mesh(cyl(0.05, 0.05, 0.5), metalBlack, boxParts, x, HINGE_Y, -BD / 2 - 0.01); k.rotation.z = Math.PI / 2 }

// ── Top movement, on the face of the lid. It opens in three stages, like a watch being wound and set:
//    I   the crown winds the mainspring through a ratchet, the click pawl snapping tooth by tooth; the power-reserve
//        hand fills, the escapement starts to beat, and two brake pawls lift off the ring gear;
//    II  a transmission wheel turns the ring gear and bezel; the racks run out in opposite directions and draw their
//        bolts out of the keepers rising from the base; idlers ride the racks;
//    III the KN medallion screws up a full turn, four release pins drop, a fly governor whirs; the lid is free.
//    A stage dial at the front counts I · II · III. ──
const TOP = LID_WALL + LID_T + 0.04
const topG = group(lid, 0, TOP, BD / 2)
const blued = capped(reg(new THREE.MeshPhysicalMaterial({ color: '#22379c', metalness: 1, roughness: 0.28 }), 0.8), 0.8)
const ruby = capped(reg(new THREE.MeshPhysicalMaterial({ color: '#a3122c', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 }), 0.9), 0.85)
const plateMat = capped(reg(new THREE.MeshPhysicalMaterial({ color: '#2b2b32', metalness: 0.85, roughness: 0.42 }), 0.7), 0.8)
const bridgeMat = capped(reg(new THREE.MeshPhysicalMaterial({ color: '#9a9ba4', metalness: 1, roughness: 0.32, anisotropy: 0.5 }), 0.8), 0.78)
const faceMat = (map) => capped(reg(new THREE.MeshStandardMaterial({ map, metalness: 0.3, roughness: 0.45 }), 0.5), 0.9)
const clamp01 = (x) => Math.min(1, Math.max(0, x))
const ease = (x) => x * x * (3 - 2 * x)
const V = (x, z) => new THREE.Vector2(x, z)
const toward = (from, dx, dz, dist) => { const l = Math.hypot(dx, dz); return V(from.x + dx / l * dist, from.y + dz / l * dist) }
const screw = (parent, x, y, z, r = 0.022) => { const s = mesh(cyl(r, r, 0.012, 14), blued, parent, x, y + 0.006, z); mesh(box(r * 1.7, 0.004, r * 0.28), metalBlack, s, 0, 0.006, 0).rotation.y = x * 7 + z * 3; return s }
const jewel = (parent, x, y, z, r = 0.018) => mesh(new THREE.SphereGeometry(r, 12, 6, 0, TAU, 0, Math.PI / 2), ruby, parent, x, y, z)
const wheel = (p, r, teeth, y = 0.008, mat = steel, spokes = 5, depth = 0.022) => {
  const g = group(topG, p.x, y, p.y)
  mesh(gearGeo(r, teeth, depth, Math.min(TOOTH, r * 0.14), spokes), mat, g)
  mesh(cyl(0.014, 0.014, 0.05, 10), steel, g, 0, 0.02, 0)   // arbor
  return g
}
// a bridge: a chain of rounded bars between points, raised on pillars, jewelled at each point, screwed at the ends
function bridge(pts, w, y, t = 0.02) {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], len = a.distanceTo(b)
    const m = mesh(extrudeY(roundedRect(len + w, w, w / 2 - 0.002), t, { curveSegments: 6 }), bridgeMat, topG, (a.x + b.x) / 2, y, (a.y + b.y) / 2)
    m.rotation.y = Math.atan2(-(b.y - a.y), b.x - a.x)
  }
  for (const p of [pts[0], pts[pts.length - 1]]) { mesh(cyl(0.03, 0.03, y, 12), steel, topG, p.x, y / 2, p.y); screw(topG, p.x, y + t, p.y) }
  for (const p of pts.slice(1, -1)) jewel(topG, p.x, y + t, p.y)
}
function escapeGeo(r, n) {
  const s = new THREE.Shape(), step = TAU / n
  for (let i = 0; i < n; i++) {
    const a = i * step, pt = (aa, rr) => [Math.cos(aa) * rr, Math.sin(aa) * rr]
    const p0 = pt(a, r * 0.76), p1 = pt(a + step * 0.6, r), p2 = pt(a + step * 0.72, r * 0.95)
    i ? s.lineTo(...p0) : s.moveTo(...p0); s.lineTo(...p1); s.lineTo(...p2)
  }
  s.closePath()
  const h = new THREE.Path(); h.absarc(0, 0, r * 0.12, 0, TAU, true); s.holes.push(h)
  for (let k = 0; k < 4; k++) { const p = new THREE.Path(), a0 = (k / 4) * TAU + 0.25; p.absarc(0, 0, r * 0.6, a0, a0 + TAU / 4 - 0.5, false); p.absarc(0, 0, r * 0.25, a0 + TAU / 4 - 0.5, a0, true); s.holes.push(p) }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: false, curveSegments: 6 }); g.rotateX(-Math.PI / 2)
  return g
}
const knurl = (geo, rMin, n, k) => { const pa = geo.attributes.position; for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), z = pa.getZ(i), r = Math.hypot(x, z); if (r < rMin) continue; const f = 1 + k * Math.max(0, Math.sin(Math.atan2(z, x) * n)); pa.setX(i, x * f); pa.setZ(i, z * f) } geo.computeVertexNormals(); return geo }

// mounting plates: a movement plate on the left, a complications plate on the right, the ring-gear seat at the centre
const plate = (x, z, w, d) => mesh(extrudeY(roundedRect(w, d, 0.08), 0.006, { curveSegments: 6 }), plateMat, topG, x, 0, z)
plate(-1.84, -0.62, 1.72, 2.5)
plate(1.84, 0.68, 1.72, 2.35)
mesh(cyl(0.94, 0.94, 0.006, 96), plateMat, topG, 0, 0.003, 0)

// ── centre: ring gear, knurled bezel, the KN medallion ──
const R_G = 0.8, TOOTH = 0.03, RACK_H = 0.07, IDL_R = 0.13, TRAVEL = 0.42
const RACK_IN = -0.15, RACK_OUT = BW / 2 - 0.08, RACK_LEN = RACK_OUT - RACK_IN, RACK_Z = R_G - TOOTH + RACK_H / 2 - 0.004
const R_P = R_G - TOOTH / 2   // pitch radius: rack travel = turn × R_P
const ringGear = mesh(gearGeo(R_G, 64, 0.03, TOOTH, 6), steel, topG, 0, 0.008, 0)
const bezel = group(topG, 0, 0.042, 0)
const bzPts = [[0.6, 0], [0.74, 0], [0.75, 0.01], [0.75, 0.045], [0.735, 0.06], [0.61, 0.06], [0.6, 0.05], [0.6, 0]].map(([x, y]) => new THREE.Vector2(x, y))
mesh(knurl(new THREE.LatheGeometry(bzPts, 360), 0.744, 90, 0.012), metalBlack, bezel)
for (let k = 0; k < 24; k++) { const a = (k / 24) * TAU, major = k % 6 === 0; const t = mesh(box(major ? 0.09 : 0.05, 0.006, major ? 0.016 : 0.01), steel, bezel, Math.cos(a) * (major ? 0.67 : 0.69), 0.062, Math.sin(a) * (major ? 0.67 : 0.69)); t.rotation.y = -a }
const medal = group(topG, 0, 0.042, 0)
const mdPts = [[0, 0], [0.58, 0], [0.58, 0.045], [0.56, 0.055], [0.4, 0.07], [0, 0.075]].map(([x, y]) => new THREE.Vector2(x, y))
mesh(new THREE.LatheGeometry(mdPts, 96), piano, medal)
mesh(cyl(0.05, 0.05, 0.08, 16), steel, medal, 0, -0.03, 0)   // the screw it rises on
function monogram(H) {
  const T = H * 0.17, t = H * 0.06, gap = H * 0.2, wK = H * 0.62, wN = H * 0.66, nx = wK + gap
  const quad = (pts) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s }
  const slant = (x0, y0, x1, y1, w) => quad([[x0, y0], [x0 + w, y0], [x1 + w, y1], [x1, y1]])
  const shapes = [
    quad([[0, 0], [T, 0], [T, H], [0, H]]),
    slant(T - t * 0.3, H * 0.36, wK - t * 1.4, H, t * 1.4),
    slant(T * 0.6, H * 0.55, wK - T * 1.15, 0, T * 1.15),
    quad([[nx, 0], [nx + t, 0], [nx + t, H], [nx, H]]),
    quad([[nx + wN - t, 0], [nx + wN, 0], [nx + wN, H], [nx + wN - t, H]]),
    slant(nx, H, nx + wN - T * 1.15, 0, T * 1.15),
  ]
  const g = new THREE.ExtrudeGeometry(shapes, { depth: 0.018, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.005, bevelSegments: 1 })
  g.translate(-(nx + wN) / 2, -H / 2, 0); g.rotateX(-Math.PI / 2)
  return g
}
mesh(monogram(0.4), gold, medal, 0, 0.07, 0)
// four release pins around the bezel; they drop in stage III
const pins = [0, 1, 2, 3].map((k) => { const a = (k / 4) * TAU + Math.PI / 4; return screw(topG, Math.cos(a) * 0.87, 0.006, Math.sin(a) * 0.87, 0.028) })
// brake pawls holding the ring gear until the end of stage I
const pawls = [1, -1].map((sx) => {
  const pv = V(sx * 0.883, 0.51), tip = V(sx * 0.742, 0.241), v = tip.clone().sub(pv)
  const g = group(topG, pv.x, 0.02, pv.y)
  const base = Math.atan2(-v.y, v.x)
  const arm = group(g); arm.rotation.y = base
  mesh(box(v.length(), 0.016, 0.04), bridgeMat, arm, v.length() / 2, 0, 0)
  mesh(box(0.04, 0.016, 0.06), bridgeMat, arm, v.length() - 0.01, 0, 0.012)
  mesh(cyl(0.035, 0.035, 0.03, 16), steel, g, 0, -0.004, 0)
  screw(g, 0, 0.01, 0, 0.02)
  return { g, base, dir: -sx }
})
// the transmission wheel that drives the ring gear in stage II
const TR_R = 0.26
const trans = wheel(toward(V(0, 0), -0.85, -0.53, R_G + TR_R - TOOTH), TR_R, 22)
jewel(trans, 0, 0.045, 0)

// ── racks, idlers, bolts and the keepers on the base ──
function rackGeo(len) {
  const p0 = TAU * R_P / 64, n = Math.round(len / p0), p = len / n, yb = -RACK_H / 2 + TOOTH, yt = -RACK_H / 2
  const s = new THREE.Shape()
  s.moveTo(-len / 2, RACK_H / 2); s.lineTo(len / 2, RACK_H / 2); s.lineTo(len / 2, yb)
  for (let i = n; i > 0; i--) { const x = -len / 2 + i * p; s.lineTo(x - p * 0.2, yt); s.lineTo(x - p * 0.5, yt); s.lineTo(x - p * 0.7, yb); s.lineTo(x - p, yb) }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.026, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 1 })
  g.rotateX(-Math.PI / 2)   // teeth face +z
  return g
}
const BOLT_Y = TOP + 0.008 + 0.013   // lid-local height of the bolts
const racks = [-1, 1].map((sz) => {
  const sx = -sz
  const g = group(topG, 0, 0.008, sz * RACK_Z)
  const m = mesh(rackGeo(RACK_LEN), steel, g)
  if (sz > 0) m.rotation.y = Math.PI   // teeth toward the gear, outer end toward the left wall
  const bolt = mesh(cyl(0.022, 0.022, 0.18, 12), bridgeMat, m, RACK_LEN / 2 + 0.07, 0.013, 0); bolt.rotation.z = Math.PI / 2
  mesh(box(RACK_LEN + TRAVEL + 0.12, 0.006, RACK_H + 0.05), plateMat, topG, sx * (RACK_IN - TRAVEL + RACK_OUT) / 2, 0.003, sz * RACK_Z)   // channel
  for (const x of [1.05, 2.35]) { mesh(box(0.06, 0.016, RACK_H + 0.07), bridgeMat, topG, sx * x, 0.046, sz * RACK_Z); for (const dz of [-1, 1]) screw(topG, sx * x, 0.054, sz * RACK_Z + dz * 0.045, 0.012) }
  const idler = wheel(V(sx * 1.7, sz * (RACK_Z - RACK_H / 2 - IDL_R + TOOTH)), IDL_R, 12)
  jewel(idler, 0, 0.045, 0)
  // keeper: a post climbing from the base, outside the lid's footprint, with a head the bolt slides into
  const kx = sx * (BW / 2 + 0.1), kz = sz * RACK_Z, ky = HINGE_Y + BOLT_Y
  mesh(box(0.05, 0.14, 0.16), metalBlack, boxParts, sx * (BW / 2 + 0.05), 0.45, kz)
  mesh(box(0.04, ky - 0.45, 0.05), metalBlack, boxParts, kx, (ky + 0.45) / 2, kz)
  mesh(box(0.115, 0.07, 0.1), metalBlack, boxParts, sx * (BW / 2 + 0.0825), ky, kz)
  return { g, sx, idler }
})

// ── the movement, on the left plate: barrel and ratchet, crown, train, escapement, balance ──
const pB = V(-2.2, 0.18)
const pC = toward(pB, 0.55, -0.835, 0.36 + 0.28 - 0.03)
const pT = toward(pC, 0.8, -0.6, 0.28 + 0.2 - 0.03)
const pF = toward(pT, -0.3, -0.95, 0.2 + 0.17 - 0.03)
const pE = toward(pF, -0.8, -0.6, 0.17 + 0.12 - 0.03)
const pP = toward(pE, -0.75, -0.66, 0.19)
const pBal = toward(pP, -0.6, -0.8, 0.4)
// barrel: a toothed drum, the ratchet wheel on top, the click pawl that lets it turn one way only
const barrel = wheel(pB, 0.36, 40, 0.008, steel, 0, 0.012)
mesh(cyl(0.3, 0.3, 0.026, 48), bridgeMat, barrel, 0, 0.02, 0)
const ratchet = group(topG, pB.x, 0.036, pB.y)
mesh(gearGeo(0.22, 36, 0.02, 0.022, 0), steel, ratchet)
screw(ratchet, 0, 0.02, 0, 0.045)
const clickPv = toward(pB, 0.3, 0.95, 0.29)
const click = group(topG, clickPv.x, 0.044, clickPv.y)
const CLICK0 = Math.atan2(-(pB.y - clickPv.y), pB.x - clickPv.x) + 0.55
click.rotation.y = CLICK0
mesh(box(0.12, 0.014, 0.03), bridgeMat, click, 0.05, 0, 0)
mesh(box(0.03, 0.014, 0.03), bridgeMat, click, 0.105, 0, 0.012)
screw(click, 0, 0.007, 0, 0.016)
// crown wheel meshing the ratchet, a winding stem out to a knurled crown on the lid's left edge
const pCW = V(pB.x - 0.3, pB.y)
const crownWheel = wheel(pCW, 0.1, 14, 0.036)
mesh(cyl(0.012, 0.012, 0.32, 10), steel, topG, (pCW.x - BW / 2 - 0.02) / 2, 0.046, pB.y).rotation.z = Math.PI / 2
const dial = group(topG, -BW / 2 - 0.07, 0.046, pB.y)   // the crown (named dial: it is what the pointer presses)
const crownGeo = knurl(new THREE.CylinderGeometry(0.075, 0.075, 0.1, 64, 1), 0.074, 24, 0.09); crownGeo.rotateZ(Math.PI / 2)
mesh(crownGeo, bridgeMat, dial)
mesh(new THREE.SphereGeometry(0.06, 20, 8, 0, TAU, 0, Math.PI / 2).rotateZ(Math.PI / 2), bridgeMat, dial, -0.05, 0, 0)
// the going train
const centerW = wheel(pC, 0.28, 30)
const thirdW = wheel(pT, 0.2, 24)
const fourthW = wheel(pF, 0.17, 20)
const escapeW = group(topG, pE.x, 0.01, pE.y); mesh(escapeGeo(0.12, 15), steel, escapeW); mesh(cyl(0.012, 0.012, 0.04, 8), steel, escapeW, 0, 0.02, 0)
bridge([V(-1.2, -1.62), pF, pT, pC, V(-1.62, 0.12)], 0.1, 0.08)
// seconds hand riding the fourth wheel, above the bridge
const secHand = group(fourthW, 0, 0.11, 0)
mesh(box(0.008, 0.006, 0.34), blued, secHand, 0, 0, -0.09)
mesh(cyl(0.022, 0.022, 0.012, 14), blued, secHand)
// pallet fork: a lever to the balance, two ruby pallets toward the escape wheel
const FORK0 = Math.atan2(-(pBal.y - pP.y), pBal.x - pP.x)
const fork = group(topG, pP.x, 0.03, pP.y)
mesh(box(0.22, 0.01, 0.022), bridgeMat, fork, 0.11, 0, 0)
for (const dz of [-1, 1]) mesh(box(0.035, 0.01, 0.012), bridgeMat, fork, 0.225, 0, dz * 0.022)
mesh(box(0.02, 0.01, 0.22), bridgeMat, fork, -0.04, 0, 0)
for (const dz of [-1, 1]) { const st = mesh(box(0.04, 0.014, 0.014), ruby, fork, -0.07, 0, dz * 0.1); st.rotation.y = dz * 0.5 }
jewel(fork, 0, 0.006, 0, 0.014)
// balance wheel with timing screws, a breathing hairspring, and its cock
const balance = group(topG, pBal.x, 0.03, pBal.y)
const rimPts = [[0.28, 0], [0.32, 0], [0.32, 0.03], [0.28, 0.03], [0.28, 0]].map(([x, y]) => new THREE.Vector2(x, y))
mesh(new THREE.LatheGeometry(rimPts, 64), bridgeMat, balance, 0, -0.015, 0)
for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU; const sp = mesh(box(0.28, 0.012, 0.024), bridgeMat, balance, Math.cos(a) * 0.14, 0, Math.sin(a) * 0.14); sp.rotation.y = -a }
for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU; const s = mesh(cyl(0.012, 0.012, 0.03, 8), blued, balance, Math.cos(a) * 0.335, 0, Math.sin(a) * 0.335); s.rotation.set(0, -a, Math.PI / 2) }
mesh(cyl(0.05, 0.05, 0.014, 20), steel, balance, 0, 0.012, 0)
const hsPts = []
for (let i = 0; i <= 300; i++) { const t = i / 300, a = t * TAU * 8, r = 0.05 + 0.15 * t; hsPts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r)) }
const hairspring = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hsPts), 500, 0.0028, 3), bridgeMat, topG, pBal.x, 0.058, pBal.y)
hairspring.castShadow = false
bridge([V(-2.62, -1.82), pBal, V(pBal.x, pBal.y)], 0.11, 0.085)
jewel(topG, pBal.x, 0.105, pBal.y, 0.024)
jewel(topG, pE.x, 0.03, pE.y, 0.012)
jewel(barrel, 0, 0.06, 0, 0.001)

// ── complications on the right plate: tourbillon, a pair of display wheels, power reserve; stage dial at the front ──
const pTb = V(1.75, 0.4)
mesh(cyl(0.38, 0.38, 0.01, 48), piano, topG, pTb.x, 0.011, pTb.y)
mesh(new THREE.TorusGeometry(0.38, 0.014, 8, 64).rotateX(Math.PI / 2), bridgeMat, topG, pTb.x, 0.016, pTb.y)
const cage = group(topG, pTb.x, 0.03, pTb.y)
mesh(new THREE.TorusGeometry(0.3, 0.012, 6, 48).rotateX(Math.PI / 2), bridgeMat, cage)
for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU; mesh(box(0.3, 0.012, 0.03), bridgeMat, cage, Math.cos(a) * 0.15, 0.04, Math.sin(a) * 0.15).rotation.y = -a; mesh(cyl(0.01, 0.01, 0.04, 6), steel, cage, Math.cos(a) * 0.29, 0.02, Math.sin(a) * 0.29) }
jewel(cage, 0, 0.046, 0, 0.022)
const tbBal = group(cage, 0, 0.012, 0)
mesh(new THREE.TorusGeometry(0.14, 0.012, 6, 32).rotateX(Math.PI / 2), bridgeMat, tbBal)
for (let k = 0; k < 2; k++) mesh(box(0.28, 0.008, 0.016), bridgeMat, tbBal, 0, 0, 0).rotation.y = k * Math.PI / 2
const tbEsc = group(cage, 0.21, 0.008, 0); mesh(escapeGeo(0.06, 12), steel, tbEsc)
const pW5 = V(1.3, 1.25), pW6 = toward(pW5, -0.5, 0.86, 0.22 + 0.17 - 0.03)
const w5 = wheel(pW5, 0.22, 26), w6 = wheel(pW6, 0.17, 20)
jewel(w5, 0, 0.045, 0); jewel(w6, 0, 0.045, 0)
// dial faces are drawn on canvas (and redrawn once the fonts arrive)
function drawStageFace(c, w, h) {
  const cx = w / 2, cy = h / 2, R = w / 2
  c.fillStyle = '#0d0d11'; c.fillRect(0, 0, w, h)
  c.strokeStyle = '#8d8e98'; c.fillStyle = '#c9cad2'
  c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, R * 0.93, 0, TAU); c.stroke()
  const at = (deg, r) => [cx + Math.sin(deg * Math.PI / 180) * r, cy - Math.cos(deg * Math.PI / 180) * r]
  for (let d = -105; d <= 105.1; d += 7) { const major = Math.abs((d + 105) % 70) < 0.1; c.lineWidth = major ? 5 : 2; c.beginPath(); c.moveTo(...at(d, R * (major ? 0.68 : 0.76))); c.lineTo(...at(d, R * 0.86)); c.stroke() }
  c.font = '400 64px Newsreader, Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'
  ;[['I', -35], ['II', 35], ['III', 105]].forEach(([s, d]) => c.fillText(s, ...at(d, R * 0.5)))
  c.beginPath(); c.arc(...at(-105, R * 0.52), 9, 0, TAU); c.fill()
}
function drawReserveFace(c, w, h) {
  const cx = w / 2, cy = h / 2, R = w / 2
  c.fillStyle = '#0d0d11'; c.fillRect(0, 0, w, h)
  c.strokeStyle = '#8d8e98'; c.fillStyle = '#c9cad2'
  c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, R * 0.93, 0, TAU); c.stroke()
  const at = (deg, r) => [cx + Math.sin(deg * Math.PI / 180) * r, cy - Math.cos(deg * Math.PI / 180) * r]
  for (let d = -70; d <= 70.1; d += 10) { const major = d % 70 === 0 || d === 0; c.lineWidth = major ? 5 : 2; c.beginPath(); c.moveTo(...at(d, R * (major ? 0.66 : 0.74))); c.lineTo(...at(d, R * 0.86)); c.stroke() }
  c.font = '500 40px Geist, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'
  c.fillText('0', ...at(-70, R * 0.48)); c.fillText('100', ...at(70, R * 0.45))
}
const stageTex = canvasTex(512, 512, drawStageFace), reserveTex = canvasTex(512, 512, drawReserveFace)
function redrawFaces() {
  drawStageFace(stageTex.image.getContext('2d'), 512, 512); stageTex.needsUpdate = true
  drawReserveFace(reserveTex.image.getContext('2d'), 512, 512); reserveTex.needsUpdate = true
}
const hands = []
function subDial(p, r, tex, a0, span, len, mat) {
  mesh(new THREE.CircleGeometry(r, 64).rotateX(-Math.PI / 2), faceMat(tex), topG, p.x, 0.012, p.y).castShadow = false
  mesh(new THREE.TorusGeometry(r, 0.016, 8, 64).rotateX(Math.PI / 2), bridgeMat, topG, p.x, 0.018, p.y)
  const hand = group(topG, p.x, 0.03, p.y)
  const s = new THREE.Shape(); s.moveTo(0, -0.08 * len); s.lineTo(0.016, 0); s.lineTo(0, len); s.lineTo(-0.016, 0); s.closePath()
  const hg = new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: false }); hg.rotateX(-Math.PI / 2)   // shape +y → -z (12 o'clock), thickness up
  mesh(hg, mat, hand)
  mesh(cyl(0.026, 0.026, 0.014, 16), mat, hand, 0, 0.004, 0)
  const h = { obj: hand, a0, span, x: 0, v: 0, target: 0 }
  hand.rotation.y = -a0
  hands.push(h)
  return h
}
const D2R = Math.PI / 180
const stageHand = subDial(V(0, 1.38), 0.42, stageTex, -105 * D2R, 70 * D2R, 0.34, bridgeMat)
const reserveHand = subDial(V(2.2, 1.38), 0.3, reserveTex, -70 * D2R, 140 * D2R, 0.24, blued)
// fly governor at the back: a wheel drives a pinion carrying two air-brake vanes
const pGw = V(-0.25, -1.42), pGp = toward(pGw, 1, 0, 0.2 + 0.07 - 0.02)
const govWheel = wheel(pGw, 0.2, 24)
const govPinion = wheel(pGp, 0.07, 10)
const vanes = group(govPinion, 0, 0.09, 0)
mesh(cyl(0.01, 0.01, 0.12, 8), steel, vanes, 0, -0.03, 0)
for (const sx of [-1, 1]) mesh(box(0.13, 0.07, 0.006), bridgeMat, vanes, sx * 0.075, 0.0, 0)
bridge([V(-0.62, -1.75), pGw, pGp, V(0.32, -1.72)], 0.09, 0.14)

const MECH = { u: 0 }   // 0 locked … 1 unlocked, in three stages
const RUN = { v: 0 }    // how hard the escapement is beating
const MECHL = { v: 0 }  // the spot over the lid
function setMech(u) {
  MECH.u = u
  const s1 = clamp01(u * 3), s2 = clamp01(u * 3 - 1), s3 = clamp01(u * 3 - 2)
  // I: wind — the crown turns four times, the ratchet steps a tooth at a time under the click
  dial.rotation.x = -s1 * TAU * 4
  const k = s1 * 14, f = k - Math.floor(k), snap = clamp01(f * 2.5)
  const rat = (Math.floor(k) + ease(snap)) * (TAU / 36)
  ratchet.rotation.y = -rat
  crownWheel.rotation.y = rat * (0.22 / 0.1)
  click.rotation.y = CLICK0 + (s1 < 1 ? 0.3 * Math.sin(Math.PI * snap) : 0)
  reserveHand.target = s1
  for (const p of pawls) p.g.rotation.y = p.dir * 0.6 * ease(clamp01((s1 - 0.65) / 0.35))
  // II: gears — the transmission wheel drives the ring gear; the racks draw the bolts
  const s = s2 * TRAVEL, phi = s / R_P
  ringGear.rotation.y = phi; bezel.rotation.y = phi; trans.rotation.y = -phi * R_G / TR_R
  for (const r of racks) { r.g.position.x = r.sx * (RACK_IN + RACK_LEN / 2 - s); r.idler.rotation.y = s / IDL_R }
  // III: release — the medallion screws up one turn, pins drop, the governor whirs
  medal.position.y = 0.042 + 0.07 * ease(s3); medal.rotation.y = -s3 * TAU
  for (const p of pins) p.position.y = 0.012 - 0.018 * s3
  govWheel.rotation.y = s3 * 5; govPinion.rotation.y = -s3 * 5 * (0.2 / 0.07)
  stageHand.target = s1 + s2 + s3
}
// beating escapement and the springy hands, every frame
let beat = 0
function animateMovement(time, dt) {
  for (const h of hands) { h.v += ((h.target - h.x) * 90 - h.v * 11) * dt; h.x += h.v * dt; h.obj.rotation.y = -(h.a0 + h.span * h.x) }
  if (RUN.v <= 0.001) return
  beat += dt * 5 * RUN.v
  const sw = Math.sin(beat * Math.PI)
  balance.rotation.y = 2.4 * RUN.v * sw
  hairspring.rotation.y = balance.rotation.y * 0.5
  hairspring.scale.set(1 + 0.05 * sw * RUN.v, 1, 1 + 0.05 * sw * RUN.v)
  fork.rotation.y = FORK0 + 0.14 * Math.tanh(sw * 5) * RUN.v
  const esc = (Math.floor(beat) + ease(clamp01((beat - Math.floor(beat)) * 5))) * (TAU / 30)
  escapeW.rotation.y = -esc
  fourthW.rotation.y = esc * (0.12 / 0.17)
  thirdW.rotation.y = -esc * (0.12 / 0.2)
  centerW.rotation.y = esc * (0.12 / 0.28)
  barrel.rotation.y = -esc * (0.12 / 0.36)
  cage.rotation.y -= dt * 0.5 * RUN.v
  tbBal.rotation.y = 2.2 * RUN.v * Math.sin(beat * Math.PI + 1)
  tbEsc.rotation.y = -esc * 2
  w5.rotation.y = esc * 0.5; w6.rotation.y = -esc * 0.5 * (0.22 / 0.17)
}

// ── Lid stays: two-bar linkages on each side; folded when shut, drawn straight when the lid is open ──
const STAY_A = new THREE.Vector2(BH - 0.22, -BD / 2 + 0.45) // (y, z) on the base side
const STAY_B = new THREE.Vector2(0.25, 0.7)                  // (y, z) in lid-local coords, on the lid's side wall
// bar length: the two bars are drawn (almost) straight at full opening
const stayB = (a) => new THREE.Vector2(HINGE_Y + STAY_B.x * Math.cos(a) + STAY_B.y * Math.sin(a), -BD / 2 - STAY_B.x * Math.sin(a) + STAY_B.y * Math.cos(a))
const STAY_L = STAY_A.distanceTo(stayB(LID_OPEN)) / 2 + 0.004
const stays = [-1, 1].map((sx) => {
  const x = sx * (BW / 2 + 0.035)
  const g = group(boxParts, x, 0, 0)
  const bar1 = mesh(box(0.025, 0.05, STAY_L), steel, g), bar2 = mesh(box(0.025, 0.045, STAY_L), metalBlack, g)
  bar2.position.x = sx * 0.02
  const pins = [0, 1, 2].map(() => { const p = mesh(cyl(0.03, 0.03, 0.07, 16), metalBlack, g); p.rotation.z = Math.PI / 2; return p })
  return { bar1, bar2, pins }
})
const placeBar = (bar, p, q) => { bar.position.y = (p.x + q.x) / 2; bar.position.z = (p.y + q.y) / 2; bar.rotation.x = Math.atan2(-(q.x - p.x), q.y - p.y) }
function setStays(a) {
  const B = stayB(a), A = STAY_A, d = Math.min(A.distanceTo(B), 2 * STAY_L - 1e-4)
  const mid = A.clone().add(B).multiplyScalar(0.5), h = Math.sqrt(Math.max(0, STAY_L * STAY_L - (d / 2) * (d / 2)))
  const dir = B.clone().sub(A).normalize(), perp = new THREE.Vector2(dir.y, -dir.x)   // knee bends toward the front
  if (perp.y < 0) perp.negate()
  const C = mid.clone().addScaledVector(perp, h)
  for (const s of stays) { placeBar(s.bar1, A, C); placeBar(s.bar2, C, B); [A, C, B].forEach((p, i) => { s.pins[i].position.y = p.x; s.pins[i].position.z = p.y }) }
}

// ── Compartments: a round centre well and four lots, satin dividers ──
const RC = 0.82, DIV_H = 0.5, IN_X = BW / 2 - WALL, IN_Z = BD / 2 - WALL
const drumMat = capped(reg(new THREE.MeshPhysicalMaterial({ color: '#1e1e24', metalness: 0.85, roughness: 0.52, side: THREE.DoubleSide }), 0.5))
mesh(new THREE.CylinderGeometry(RC, RC, DIV_H, 64, 1, true), drumMat, boxParts, 0, FLOOR + DIV_H / 2, 0)
mesh(new THREE.TorusGeometry(RC, 0.018, 8, 96).rotateX(Math.PI / 2), metalSatin, boxParts, 0, FLOOR + DIV_H, 0)
for (const [cx2, cz2, len, alongX] of [[0, (RC + IN_Z) / 2, IN_Z - RC, false], [0, -(RC + IN_Z) / 2, IN_Z - RC, false], [(RC + IN_X) / 2, 0, IN_X - RC, true], [-(RC + IN_X) / 2, 0, IN_X - RC, true]]) {
  const w = alongX ? len : 0.04, d = alongX ? 0.04 : len
  mesh(box(w, DIV_H, d), metalSatin, boxParts, cx2, FLOOR + DIV_H / 2, cz2)
}

// centre: a black dome of eight petals, each lined in its own pastel, that bloom open; then a little park rises
const PETALS = 8, DOME_H = 0.4, RIM_Y = FLOOR + DIV_H + 0.012
const petalTints = ['#ffb3c7', '#ffd27a', '#a8e6a1', '#9fd4ff', '#c9b8ff', '#ffb38a', '#9fe6c8', '#f7a8e0']
const petals = []
for (let k = 0; k < PETALS; k++) {
  const phi0 = (k / PETALS) * TAU, m = phi0 + Math.PI / PETALS
  const d = new THREE.Vector3(-Math.cos(m), 0, Math.sin(m))
  const hinge = group(boxParts, d.x * RC, RIM_Y, d.z * RC)
  hinge.rotation.y = Math.atan2(d.x, d.z)
  const pivot = group(hinge)
  const holder = group(pivot, 0, 0, -RC); holder.rotation.y = -hinge.rotation.y
  const g = new THREE.SphereGeometry(RC, 14, 10, phi0, TAU / PETALS, 0, Math.PI / 2); g.scale(1, DOME_H / RC, 1)
  mesh(g, metalBlack, holder)
  mesh(g, capped(reg(new THREE.MeshStandardMaterial({ color: petalTints[k], roughness: 0.75, side: THREE.BackSide }), 0.5), 0.95), holder)
  petals.push(pivot)
}

// ── Toy-town kit: low-poly pieces ──
const put = (geo, hex, parent, x = 0, y = 0, z = 0) => mesh(geo, toy(hex), parent, x, y, z)
const lbox = (w, h, d) => new THREE.BoxGeometry(w, h, d)
const lcyl = (rt, rb, h, seg = 8) => new THREE.CylinderGeometry(rt, rb, h, seg)
const lball = (r, detail = 0) => new THREE.IcosahedronGeometry(r, detail)
const lcone = (r, h, seg = 7) => new THREE.ConeGeometry(r, h, seg)
const pad = (parent, x, z, w, d, hex, h = 0.025) => put(extrudeY(roundedRect(w, d, 0.07), h, { curveSegments: 4 }), hex, parent, x, 0, z)
function tree(parent, x, z, s = 1, round = false) {
  const g = group(parent, x, 0, z); g.scale.setScalar(s)
  put(lcyl(0.016, 0.022, 0.07, 5), PAL.trunk, g, 0, 0.035, 0)
  const crown = put(lball(0.085, 1), round ? PAL.leaf2 : PAL.leaf, g, 0, round ? 0.15 : 0.2, 0)
  if (!round) crown.scale.set(0.75, 1.75, 0.75)
  return g
}
let personN = 0
function person(parent, x, z, o = {}) {
  const { shirt = PAL.coral, pants = PAL.navy, ry = 0, s = 1, y = 0, grad = false, dress = null } = o
  const k = personN++
  const skin = PAL.skin[k % 3], hair = PAL.hair[(k * 3 + 1) % 4]
  const g = group(parent, x, y, z); g.rotation.y = ry; g.scale.setScalar(s)
  let legs = []
  if (dress) put(lcone(0.07, 0.15, 7), dress, g, 0, 0.075, 0)
  else legs = [-1, 1].map((sx) => { const pv = group(g, sx * 0.022, 0.09, 0); put(lbox(0.03, 0.09, 0.034), pants, pv, 0, -0.045, 0); return pv })
  put(lcyl(0.036, 0.044, 0.1, 6), shirt, g, 0, 0.14, 0)
  const head = group(g, 0, 0.222, 0)
  put(lball(0.042, 1), skin, head)
  put(new THREE.SphereGeometry(0.046, 7, 4, 0, TAU, 0, Math.PI * 0.5), hair, head, 0, 0.004, -0.006)
  const arms = [-1, 1].map((sx) => { const pv = group(g, sx * 0.05, 0.182, 0); put(lbox(0.024, 0.08, 0.026), shirt, pv, 0, -0.04, 0); put(lball(0.015, 0), skin, pv, 0, -0.088, 0); return pv })
  let mortar = null
  if (grad) {
    mortar = group(head, 0, 0.04, 0)
    put(lcyl(0.034, 0.038, 0.022, 6), PAL.dark, mortar)
    put(lbox(0.105, 0.008, 0.105), PAL.dark, mortar, 0, 0.014, 0).rotation.y = Math.PI / 4
    put(lball(0.009, 0), PAL.yellow, mortar, 0.04, 0.004, 0)
  }
  return { g, head, armL: arms[0], armR: arms[1], legs, mortar, phase: k * 1.37 }
}
const stride = (p, t, a) => {
  if (p.legs.length) { p.legs[0].rotation.x = Math.sin(t) * a; p.legs[1].rotation.x = -Math.sin(t) * a }
  p.armL.rotation.x = -Math.sin(t) * a * 0.8; p.armR.rotation.x = Math.sin(t) * a * 0.8
}
const carton = (parent, x, y, z, s = 0.1, ry = 0) => { const c = group(parent, x, y, z); c.rotation.y = ry; put(lbox(s, s * 0.8, s), PAL.kraft, c, 0, s * 0.4, 0); put(lbox(s * 1.01, s * 0.81, 0.018), PAL.tape, c, 0, s * 0.4, 0); return c }
function shirtGeo() {
  const s = new THREE.Shape()
  s.moveTo(-0.03, 0.15); s.lineTo(-0.075, 0.13); s.lineTo(-0.1, 0.07); s.lineTo(-0.075, 0.06); s.lineTo(-0.06, 0.09); s.lineTo(-0.06, 0); s.lineTo(0.06, 0); s.lineTo(0.06, 0.09); s.lineTo(0.075, 0.06); s.lineTo(0.1, 0.07); s.lineTo(0.075, 0.13); s.lineTo(0.03, 0.15); s.lineTo(0, 0.13); s.closePath()
  return new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelEnabled: false })
}

// ── Centre: a round park on the turntable; five friends in caps dance round a fountain, balloons in hand ──
const turntable = group(boxParts, 0, FLOOR, 0)
put(lcyl(RC - 0.06, RC - 0.06, 0.035, 20), PAL.walk, turntable, 0, 0.0175, 0)
const spinner = group(turntable, 0, 0.035, 0)
put(lcyl(RC - 0.13, RC - 0.13, 0.014, 20), PAL.grass, spinner, 0, 0.007, 0)
const fountain = group(spinner, 0, 0.014, 0)
put(lcyl(0.2, 0.22, 0.06, 10), PAL.white, fountain, 0, 0.03, 0)
put(lcyl(0.18, 0.18, 0.004, 10), PAL.sky, fountain, 0, 0.061, 0)
put(lcyl(0.035, 0.045, 0.14, 6), PAL.white, fountain, 0, 0.13, 0)
put(lcyl(0.1, 0.06, 0.04, 8), PAL.white, fountain, 0, 0.2, 0)
put(lcyl(0.088, 0.088, 0.004, 8), PAL.sky, fountain, 0, 0.221, 0)
const spout = put(lball(0.035, 1), PAL.glass, fountain, 0, 0.245, 0)
for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU + 0.3; put(lball(0.055, 0), k % 3 ? PAL.leaf2 : PAL.pink, spinner, Math.sin(a) * 0.62, 0.04, Math.cos(a) * 0.62) }
const friendShirts = [PAL.coral, PAL.sky, PAL.yellow, PAL.purple, PAL.teal]
const friends = friendShirts.map((shirt, k) => {
  const a = (k / 5) * TAU
  const f = person(spinner, Math.sin(a) * 0.4, Math.cos(a) * 0.4, { shirt, pants: k % 2 ? PAL.navy : PAL.slate, ry: a, s: 1.5, y: 0.014, grad: true })
  return f
})
// a bunch of balloons in the first friend's raised hand
const balloons = group(friends[0].armR, 0, -0.09, 0); balloons.rotation.x = Math.PI; balloons.scale.setScalar(0.6)   // undo the raised arm, keep them under the closed dome
const balloonSet = [[PAL.red, -0.04, 0.2], [PAL.yellow, 0.04, 0.23], [PAL.sky, 0, 0.27]].map(([c, x, h]) => {
  const b = group(balloons, 0, 0, 0)
  const str = put(lcyl(0.002, 0.002, h, 3), PAL.white, b, x / 2, h / 2, 0); str.rotation.z = -x / h
  const ball = put(lball(0.045, 1), c, b, x, h + 0.04, 0); ball.scale.set(1, 1.18, 1)
  return b
})
friends[0].armR.rotation.x = Math.PI   // holding them up
friends[0].armR.rotation.z = 0.25

// quadrant anchors (x, z)
const Q = { media: group(boxParts, -1.82, FLOOR, -0.98), it: group(boxParts, 1.82, FLOOR, -0.98), fashion: group(boxParts, -1.82, FLOOR, 0.98), logistics: group(boxParts, 1.82, FLOOR, 0.98) }

// ── Media: a coral sound stage with a clapperboard on the roof, a red carpet, a star, a camera crew ──
const media = {}
{
  const q = Q.media
  pad(q, 0.02, 0.05, 1.66, 1.62, PAL.walk)
  const st = group(q, -0.32, 0.025, -0.42)
  put(lbox(0.8, 0.5, 0.56), PAL.coral, st, 0, 0.25, 0)
  put(lbox(0.86, 0.05, 0.62), PAL.cream, st, 0, 0.525, 0)
  put(lbox(0.34, 0.3, 0.02), PAL.slate, st, 0.1, 0.15, 0.285)
  for (let k = 0; k < 5; k++) put(lbox(0.34, 0.01, 0.024), PAL.navy, st, 0.1, 0.04 + k * 0.055, 0.29)
  put(lbox(0.16, 0.12, 0.02), PAL.glass, st, -0.24, 0.3, 0.285)
  media.onAir = led('#ff3b3b'); mesh(lbox(0.14, 0.05, 0.02), media.onAir, st, 0.1, 0.38, 0.29)
  const sign = group(st, 0.05, 0.55, 0.05); sign.rotation.x = -0.25
  put(lbox(0.4, 0.22, 0.04), PAL.dark, sign, 0, 0.12, 0)
  for (let k = 0; k < 2; k++) put(lbox(0.34, 0.012, 0.042), PAL.white, sign, 0, 0.06 + k * 0.06, 0)
  media.stick = group(sign, -0.2, 0.23, 0)
  for (let k = 0; k < 6; k++) put(lbox(0.067, 0.05, 0.04), k % 2 ? PAL.white : PAL.dark, media.stick, 0.0335 + k * 0.067, 0.025, 0)
  // red carpet with posts, and the star on it
  put(lbox(0.24, 0.01, 0.7), PAL.red, q, -0.22, 0.03, 0.21)
  for (const [x, z] of [[-0.38, 0], [-0.38, 0.4], [-0.06, 0], [-0.06, 0.4]]) { put(lcyl(0.01, 0.014, 0.1, 6), PAL.yellow, q, x, 0.075, z); put(lball(0.016, 0), PAL.yellow, q, x, 0.13, z) }
  media.star = person(q, -0.22, 0.42, { shirt: PAL.yellow, pants: PAL.dark, ry: 0.5, y: 0.035 })
  // camera on a tripod, aimed at the star
  const cam = group(q, 0.36, 0.025, 0.26)
  for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU; put(lcyl(0.007, 0.009, 0.3, 4), PAL.dark, cam, Math.sin(a) * 0.06, 0.14, Math.cos(a) * 0.06).rotation.set(-Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22) }
  media.head = group(cam, 0, 0.29, 0); media.head.rotation.y = -1.33
  put(lbox(0.11, 0.09, 0.17), PAL.dark, media.head, 0, 0.045, 0)
  put(lcyl(0.035, 0.045, 0.08, 8), PAL.slate, media.head, 0, 0.045, 0.12).rotation.x = Math.PI / 2
  put(lcyl(0.03, 0.03, 0.006, 8), PAL.glass, media.head, 0, 0.045, 0.162).rotation.x = Math.PI / 2
  media.reels = [-0.04, 0.05].map((z) => { const r = group(media.head, 0, 0.14, z); put(lcyl(0.05, 0.05, 0.014, 10), PAL.slate, r).rotation.z = Math.PI / 2; put(lcyl(0.015, 0.015, 0.02, 6), PAL.yellow, r).rotation.z = Math.PI / 2; return r })
  const op = person(q, 0.55, 0.3, { shirt: PAL.teal, pants: PAL.navy, ry: -Math.PI / 2 })
  op.armR.rotation.x = -1.1; op.armL.rotation.x = -0.9
  // director with a megaphone beside a folding chair
  const dir = person(q, 0.5, -0.2, { shirt: PAL.purple, pants: PAL.dark, ry: -1.0 })
  dir.armR.rotation.x = -1.4
  put(lcone(0.025, 0.08, 6), PAL.yellow, dir.armR, 0, -0.1, 0.03).rotation.x = -Math.PI / 2
  media.dir = dir
  const chair = group(q, 0.7, 0.025, -0.48); chair.rotation.y = -0.6
  for (const [x, z] of [[-0.05, -0.04], [0.05, -0.04], [-0.05, 0.04], [0.05, 0.04]]) put(lbox(0.012, 0.1, 0.012), PAL.trunk, chair, x, 0.05, z)
  put(lbox(0.12, 0.012, 0.1), PAL.red, chair, 0, 0.1, 0)
  put(lbox(0.12, 0.07, 0.012), PAL.red, chair, 0, 0.15, -0.05)
  // spotlight on a stand, swinging over the carpet
  const spot = group(q, 0.12, 0.025, -0.02)
  put(lcyl(0.008, 0.008, 0.36, 5), PAL.dark, spot, 0, 0.18, 0)
  for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU; put(lcyl(0.006, 0.006, 0.1, 4), PAL.dark, spot, Math.sin(a) * 0.04, 0.035, Math.cos(a) * 0.04).rotation.set(-Math.cos(a) * 0.9, 0, Math.sin(a) * 0.9) }
  media.spot = group(spot, 0, 0.37, 0); media.spot.rotation.set(0.9, -0.9, 0)
  put(new THREE.CylinderGeometry(0.045, 0.065, 0.11, 8, 1, true), PAL.yellow, media.spot).material = toy(PAL.yellow)
  mesh(new THREE.CircleGeometry(0.06, 8), led('#fff1c4'), media.spot, 0, -0.054, 0).rotation.x = Math.PI / 2
  // a big film reel turning on its stand, and a few trees
  const reelShape = new THREE.Shape(); reelShape.absarc(0, 0, 0.2, 0, TAU)
  for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU, p = new THREE.Path(); p.absarc(Math.cos(a) * 0.11, Math.sin(a) * 0.11, 0.05, 0, TAU, true); reelShape.holes.push(p) }
  const rg = new THREE.ExtrudeGeometry(reelShape, { depth: 0.03, bevelEnabled: false, curveSegments: 10 }); rg.translate(0, 0, -0.015)
  const reelStand = group(q, 1.32, 0.025, -0.48)
  put(lbox(0.16, 0.03, 0.1), PAL.dark, reelStand, 0, 0.015, 0)
  put(lbox(0.03, 0.2, 0.03), PAL.dark, reelStand, 0, 0.12, 0)
  media.bigReel = put(rg, PAL.purple, reelStand, 0, 0.23, 0.03)
  tree(q, 0.76, -0.68, 1.1); tree(q, -0.72, 0.72, 1, true); tree(q, 1.0, -0.15, 0.9); tree(q, 1.62, -0.62, 1.1); tree(q, 1.66, -0.2, 0.9, true)
}

// ── IT: a glass office tower with a turning dish, server racks, a laptop desk, a robot arm on a conveyor, a drone ──
const itp = {}
{
  const q = Q.it
  pad(q, -0.02, 0.05, 1.66, 1.62, PAL.walk)
  const tw = group(q, 0.38, 0.025, -0.45)
  put(lbox(0.58, 0.84, 0.48), PAL.white, tw, 0, 0.42, 0)
  for (let k = 0; k < 5; k++) put(lbox(0.6, 0.075, 0.5), PAL.sky, tw, 0, 0.13 + k * 0.15, 0)
  put(lbox(0.62, 0.035, 0.52), PAL.dark, tw, 0, 0.855, 0)
  put(lbox(0.16, 0.2, 0.02), PAL.glass, tw, 0, 0.1, 0.245)
  itp.dish = group(tw, -0.12, 0.873, 0.05)
  put(lcyl(0.015, 0.025, 0.06, 6), PAL.slate, itp.dish, 0, 0.03, 0)
  const dishG = new THREE.SphereGeometry(0.09, 10, 4, 0, TAU, 0, Math.PI * 0.32); dishG.rotateX(Math.PI)
  const dish = put(dishG, PAL.white, itp.dish, 0, 0.13, 0); dish.rotation.x = -0.9; dish.material = toy(PAL.white)
  put(lcyl(0.005, 0.005, 0.1, 4), PAL.slate, itp.dish, 0, 0.1, 0.03).rotation.x = -0.9
  put(lcyl(0.006, 0.006, 0.12, 4), PAL.slate, tw, 0.18, 0.93, -0.1)
  itp.beacon = led('#ff4848'); mesh(lball(0.016, 0), itp.beacon, tw, 0.18, 0.995, -0.1)
  // server racks
  itp.leds = []
  for (const x of [-0.44, -0.2]) {
    const r = group(q, x, 0.025, -0.58)
    put(lbox(0.19, 0.42, 0.19), PAL.purple, r, 0, 0.21, 0)
    put(lbox(0.2, 0.02, 0.2), PAL.dark, r, 0, 0.43, 0)
    for (let row = 0; row < 6; row++) {
      put(lbox(0.16, 0.045, 0.004), PAL.navy, r, 0, 0.06 + row * 0.062, 0.096)
      for (let k = 0; k < 3; k++) { const m = led(k === 2 ? '#ffc533' : '#39f0a0'); itp.leds.push(m); mesh(lbox(0.014, 0.014, 0.004), m, r, -0.055 + k * 0.022, 0.06 + row * 0.062, 0.099).castShadow = false }
    }
  }
  // desk with a laptop showing code, two developers
  const desk = group(q, -0.36, 0.025, 0.1)
  put(lbox(0.42, 0.022, 0.22), PAL.cream, desk, 0, 0.15, 0)
  for (const [x, z] of [[-0.19, -0.09], [0.19, -0.09], [-0.19, 0.09], [0.19, 0.09]]) put(lbox(0.016, 0.15, 0.016), PAL.slate, desk, x, 0.075, z)
  const lap = group(desk, 0, 0.161, 0.01)
  put(lbox(0.18, 0.01, 0.12), PAL.dark, lap, 0, 0.005, 0)
  const scr = group(lap, 0, 0.01, -0.06); scr.rotation.x = -0.25
  put(lbox(0.18, 0.12, 0.008), PAL.dark, scr, 0, 0.06, 0)
  const code = canvasTex(256, 160, (c, w, h) => {
    c.fillStyle = '#16142a'; c.fillRect(0, 0, w, h)
    const cols = ['#8b6cf5', '#ffc533', '#39f0a0', '#ff7fae', '#9fd4ff']
    for (let i = 0; i < 9; i++) { let x = 14 + (i % 3) * 14; const y = 14 + i * 16; for (let k = 0; k < 3; k++) { const ww = 14 + ((i * 13 + k * 29) % 50); c.fillStyle = cols[(i + k) % 5]; c.fillRect(x, y, ww, 7); x += ww + 8 } }
  })
  const screenMat = new THREE.MeshStandardMaterial({ color: '#000', emissive: '#ffffff', emissiveMap: code, emissiveIntensity: 0.6, map: code }); screenMat.userData.keepEmissive = true
  mesh(new THREE.PlaneGeometry(0.16, 0.1), screenMat, scr, 0, 0.06, 0.0045).castShadow = false
  put(lbox(0.06, 0.05, 0.05), PAL.coral, desk, -0.15, 0.186, -0.04)   // mug... or a tiny speaker
  itp.dev = person(q, -0.08, 0.2, { shirt: PAL.coral, pants: PAL.navy, ry: -1.2 })
  itp.dev.armR.rotation.x = -1.0; itp.dev.armL.rotation.x = -0.7
  itp.dev2 = person(q, -0.66, 0.24, { shirt: PAL.mint, pants: PAL.slate, ry: 1.0 })
  itp.dev2.armL.rotation.x = -0.6
  // conveyor with parcels of data, and an orange robot arm picking from it
  const conv = group(q, 0.3, 0.025, 0.42)
  put(lbox(0.72, 0.05, 0.16), PAL.slate, conv, 0, 0.07, 0)
  put(lbox(0.74, 0.012, 0.14), PAL.dark, conv, 0, 0.1, 0)
  for (const x of [-0.32, 0.32]) put(lbox(0.03, 0.07, 0.14), PAL.slate, conv, x, 0.035, 0)
  itp.parcels = [PAL.teal, PAL.yellow, PAL.pink, PAL.sky].map((c, k) => put(lbox(0.07, 0.06, 0.07), c, conv, 0, 0.136, 0))
  const arm = group(q, 0.5, 0.025, 0.12)
  put(lcyl(0.07, 0.08, 0.04, 8), PAL.dark, arm, 0, 0.02, 0)
  itp.yaw = group(arm, 0, 0.04, 0)
  put(lcyl(0.045, 0.055, 0.06, 8), PAL.orange, itp.yaw, 0, 0.03, 0)
  itp.sh = group(itp.yaw, 0, 0.07, 0)
  put(lball(0.035, 0), PAL.dark, itp.sh)
  put(lbox(0.045, 0.2, 0.045), PAL.orange, itp.sh, 0, 0.1, 0)
  itp.el = group(itp.sh, 0, 0.2, 0)
  put(lball(0.03, 0), PAL.dark, itp.el)
  put(lbox(0.038, 0.16, 0.038), PAL.orange, itp.el, 0, 0.08, 0)
  itp.wr = group(itp.el, 0, 0.16, 0)
  put(lcyl(0.024, 0.024, 0.03, 6), PAL.dark, itp.wr, 0, 0.015, 0)
  itp.fingers = [-1, 1].map((sx) => put(lbox(0.012, 0.05, 0.02), PAL.slate, itp.wr, sx * 0.018, 0.055, 0))
  // a drone circling over the lot
  itp.drone = group(q, 0, 0.55, 0.05)
  put(lbox(0.08, 0.03, 0.08), PAL.dark, itp.drone)
  put(lball(0.012, 0), PAL.red, itp.drone, 0, -0.005, 0.042)
  itp.rotors = []
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const armM = put(lbox(0.09, 0.008, 0.012), PAL.slate, itp.drone, x * 0.04, 0.008, z * 0.04); armM.rotation.y = -Math.atan2(z, x)
    const r = group(itp.drone, x * 0.072, 0.02, z * 0.072)
    put(lbox(0.09, 0.004, 0.014), PAL.white, r)
    itp.rotors.push(r)
  }
  tree(q, -0.78, -0.72, 1.1); tree(q, -1.05, -0.2, 0.9, true); tree(q, -1.6, -0.62, 1.1); tree(q, -1.3, -0.5, 0.9)
  const bench = group(q, -1.45, 0.0, -0.08); put(lbox(0.2, 0.014, 0.06), PAL.trunk, bench, 0, 0.06, 0); put(lbox(0.2, 0.05, 0.012), PAL.trunk, bench, 0, 0.09, -0.03); for (const x of [-0.08, 0.08]) put(lbox(0.012, 0.06, 0.05), PAL.dark, bench, x, 0.03, 0)
}

// ── Fashion: a pink boutique with a striped awning, a runway with a model, a rail of shirts, a dress form, a photographer ──
const fash = {}
{
  const q = Q.fashion
  pad(q, 0.02, -0.05, 1.66, 1.62, PAL.walk)
  const shop = group(q, -0.3, 0.025, -0.58)
  put(lbox(0.8, 0.44, 0.42), PAL.pink, shop, 0, 0.22, 0)
  put(lbox(0.86, 0.05, 0.48), PAL.cream, shop, 0, 0.465, 0)
  put(lbox(0.34, 0.2, 0.02), PAL.glass, shop, -0.17, 0.15, 0.215)
  put(lbox(0.14, 0.26, 0.02), PAL.purple, shop, 0.22, 0.13, 0.215)
  const aw = group(shop, 0, 0.34, 0.22)
  for (let k = 0; k < 8; k++) { const s = put(lbox(0.1, 0.012, 0.18), k % 2 ? PAL.white : PAL.pink, aw, -0.35 + k * 0.1, -0.035, 0.08); s.rotation.x = 0.42 }
  // sign: a gold-yellow board with a hanger on it
  const sg = group(shop, 0, 0.49, 0.08)
  put(lbox(0.36, 0.13, 0.03), PAL.yellow, sg, 0, 0.065, 0)
  const hanger = new THREE.Shape(); hanger.moveTo(-0.07, 0.025); hanger.lineTo(0.07, 0.025); hanger.lineTo(0, 0.075); hanger.closePath()
  const hp = new THREE.Path(); hp.moveTo(-0.055, 0.032); hp.lineTo(0, 0.064); hp.lineTo(0.055, 0.032); hp.closePath(); hanger.holes.push(hp)
  put(new THREE.ExtrudeGeometry(hanger, { depth: 0.008, bevelEnabled: false }), PAL.dark, sg, 0, 0, 0.016)
  put(lbox(0.008, 0.03, 0.008), PAL.dark, sg, 0, 0.088, 0.02)
  // shopping bags by the door
  for (const [x, c] of [[0.38, PAL.teal], [0.46, PAL.yellow], [0.43, PAL.coral]]) { const b = group(q, x - 0.6, 0.025, -0.24 + (c === PAL.coral ? 0.07 : 0)); put(lbox(0.06, 0.08, 0.035), c, b, 0, 0.04, 0); put(new THREE.TorusGeometry(0.018, 0.004, 4, 8, Math.PI), PAL.dark, b, 0, 0.08, 0) }
  // runway with footlights, the model walking it, a photographer at its end
  const rw = group(q, 0.42, 0.025, -0.25)
  put(lbox(0.26, 0.03, 1.02), PAL.white, rw, 0, 0.015, 0)
  fash.lights = []
  for (let k = 0; k < 6; k++) for (const x of [-0.14, 0.14]) { const m = led(k % 2 ? '#ff7fae' : '#ffd27a'); fash.lights.push(m); mesh(lbox(0.016, 0.016, 0.016), m, rw, x, 0.02, -0.45 + k * 0.18).castShadow = false }
  fash.model = person(q, 0.42, -0.25, { shirt: PAL.purple, dress: PAL.purple, y: 0.03, s: 1.1 })
  fash.model.armL.rotation.z = -0.15; fash.model.armR.rotation.z = 0.15
  fash.photo = person(q, 0.68, 0.36, { shirt: PAL.navy, pants: PAL.dark, ry: -2.5 })
  fash.photo.armR.rotation.x = -1.5; fash.photo.armL.rotation.x = -1.4
  put(lbox(0.05, 0.035, 0.03), PAL.dark, fash.photo.armR, -0.02, -0.1, 0.02)
  fash.flash = led('#ffffff'); mesh(lbox(0.02, 0.012, 0.012), fash.flash, fash.photo.armR, -0.02, -0.075, 0.02)
  // rail of shirts
  const rail = group(q, -0.42, 0.025, 0.06)
  for (const x of [-0.26, 0.26]) { put(lcyl(0.008, 0.008, 0.36, 5), PAL.dark, rail, x, 0.18, 0); put(lbox(0.012, 0.012, 0.12), PAL.dark, rail, x, 0.006, 0) }
  put(lcyl(0.007, 0.007, 0.54, 5), PAL.dark, rail, 0, 0.35, 0).rotation.z = Math.PI / 2
  fash.hangers = [PAL.coral, PAL.yellow, PAL.teal, PAL.sky].map((c, i) => {
    const h = group(rail, -0.18 + i * 0.12, 0.35, 0)
    put(lbox(0.1, 0.006, 0.006), PAL.dark, h, 0, -0.02, 0)
    put(shirtGeo(), c, h, 0, -0.17, -0.007)
    return h
  })
  // dress form turning on its stand
  fash.form = group(q, 0.02, 0.025, -0.02)
  put(lcyl(0.06, 0.07, 0.02, 8), PAL.dark, fash.form, 0, 0.01, 0)
  put(lcyl(0.008, 0.008, 0.18, 5), PAL.dark, fash.form, 0, 0.1, 0)
  const torso = [[0, 0.42], [0.02, 0.42], [0.05, 0.39], [0.06, 0.35], [0.045, 0.3], [0.055, 0.27], [0, 0.27]].map(([x, y]) => new THREE.Vector2(x, y))
  put(new THREE.LatheGeometry(torso, 7), PAL.cream, fash.form)
  put(lcone(0.12, 0.17, 8), PAL.yellow, fash.form, 0, 0.215, 0)
  tree(q, 1.05, 0.15, 0.9, true); tree(q, 1.35, 0.05, 1.1); tree(q, 1.65, 0.2, 1, true); tree(q, -0.76, -0.2, 0.9)
}

// ── Logistics: a depot with roll-up doors, a road with a delivery truck, a forklift, a worker with a hand truck ──
const logi = {}
{
  const q = Q.logistics
  pad(q, -0.02, -0.46, 1.66, 0.8, PAL.walk)
  const ROAD_Z = 0.12
  put(lbox(1.7, 0.012, 0.34), PAL.road, q, -0.02, 0.006, ROAD_Z)
  for (let k = 0; k < 6; k++) put(lbox(0.12, 0.004, 0.02), PAL.white, q, -0.72 + k * 0.28, 0.014, ROAD_Z)
  const wh = group(q, 0.24, 0.025, -0.6)
  put(lbox(0.98, 0.36, 0.48), PAL.cream, wh, 0, 0.18, 0)
  const roofS = new THREE.Shape(); roofS.moveTo(-0.28, 0); roofS.lineTo(0.28, 0); roofS.lineTo(0, 0.15); roofS.closePath()
  const roofG = new THREE.ExtrudeGeometry(roofS, { depth: 1.04, bevelEnabled: false }); roofG.translate(0, 0, -0.52); roofG.rotateY(Math.PI / 2)
  put(roofG, PAL.orange, wh, 0, 0.36, 0)
  for (const x of [-0.24, 0.2]) {
    put(lbox(0.28, 0.26, 0.012), PAL.slate, wh, x, 0.13, 0.243)
    for (let k = 0; k < 6; k++) put(lbox(0.28, 0.006, 0.016), PAL.white, wh, x, 0.03 + k * 0.042, 0.246)
  }
  put(lbox(0.3, 0.07, 0.02), PAL.truck, wh, -0.02, 0.31, 0.245)
  carton(wh, -0.02, 0.29, 0.26, 0.04, 0.4)
  // pallets of cartons by the doors
  for (const [px, pz] of [[-0.62, -0.28], [-0.4, -0.3]]) {
    const pal = group(q, px, 0.025, pz)
    put(lbox(0.18, 0.025, 0.18), PAL.trunk, pal, 0, 0.0125, 0)
    carton(pal, -0.045, 0.025, -0.045, 0.085); carton(pal, 0.045, 0.025, -0.045, 0.085, 0.1); carton(pal, -0.045, 0.025, 0.045, 0.085, -0.1); carton(pal, 0.045, 0.025, 0.045, 0.085)
    carton(pal, 0, 0.093, 0, 0.09, 0.3)
  }
  // the truck: blue cab, white box with an orange stripe
  logi.truck = group(q, 0, 0.012, ROAD_Z)
  const T = logi.truck
  put(lbox(0.5, 0.25, 0.2), PAL.white, T, -0.08, 0.2, 0)
  put(lbox(0.505, 0.035, 0.205), PAL.orange, T, -0.08, 0.15, 0)
  put(lbox(0.16, 0.18, 0.19), PAL.truck, T, 0.26, 0.165, 0)
  put(lbox(0.012, 0.075, 0.16), PAL.glass, T, 0.341, 0.205, 0)
  put(lbox(0.07, 0.06, 0.192), PAL.glass, T, 0.28, 0.21, 0)
  put(lbox(0.66, 0.035, 0.17), PAL.dark, T, 0.02, 0.065, 0)
  for (const z of [-0.06, 0.06]) mesh(lbox(0.006, 0.02, 0.03), led('#fff3c0'), T, 0.343, 0.11, z).castShadow = false
  logi.wheels = [-0.22, -0.06, 0.25].flatMap((x) => [-0.095, 0.095].map((z) => { const w = put(lcyl(0.045, 0.045, 0.035, 8), PAL.dark, T, x, 0.045, z); w.rotation.x = Math.PI / 2; put(lcyl(0.02, 0.02, 0.037, 6), PAL.white, w); return w }))
  // forklift lifting a pallet
  const fk = group(q, -0.32, 0.025, -0.02); fk.rotation.y = -2.6
  put(lbox(0.16, 0.09, 0.2), PAL.yellow, fk, 0, 0.08, 0)
  put(lbox(0.16, 0.07, 0.05), PAL.dark, fk, 0, 0.1, -0.1)
  for (const [x, z] of [[-0.07, -0.06], [0.07, -0.06], [-0.07, 0.06], [0.07, 0.06]]) put(lbox(0.012, 0.16, 0.012), PAL.dark, fk, x, 0.2, z)
  put(lbox(0.17, 0.012, 0.15), PAL.yellow, fk, 0, 0.285, 0)
  for (const x of [-0.05, 0.05]) put(lbox(0.016, 0.34, 0.016), PAL.dark, fk, x, 0.17, 0.11)
  for (const [x, z] of [[-0.085, -0.06], [0.085, -0.06], [-0.085, 0.07], [0.085, 0.07]]) put(lcyl(0.035, 0.035, 0.025, 8), PAL.dark, fk, x, 0.035, z).rotation.z = Math.PI / 2
  const drv = person(fk, 0, -0.02, { shirt: PAL.orange, pants: PAL.navy, s: 0.8, y: 0.06 })
  drv.armL.rotation.x = drv.armR.rotation.x = -0.9
  logi.forks = group(fk, 0, 0.03, 0.125)
  put(lbox(0.14, 0.07, 0.012), PAL.dark, logi.forks, 0, 0.035, 0)
  for (const x of [-0.04, 0.04]) put(lbox(0.02, 0.01, 0.15), PAL.dark, logi.forks, x, 0.005, 0.08)
  put(lbox(0.15, 0.02, 0.14), PAL.trunk, logi.forks, 0, 0.02, 0.085)
  carton(logi.forks, 0, 0.03, 0.085, 0.1, 0.2)
  // worker pushing a hand truck back and forth in front of the depot
  logi.worker = group(q, 0.2, 0.025, -0.16)
  const ht = group(logi.worker, 0, 0, 0.12); ht.rotation.x = -0.25
  for (const x of [-0.05, 0.05]) put(lcyl(0.006, 0.006, 0.3, 4), PAL.red, ht, x, 0.15, 0)
  put(lbox(0.12, 0.008, 0.06), PAL.red, ht, 0, 0.004, 0.03)
  for (const x of [-0.06, 0.06]) put(lcyl(0.026, 0.026, 0.018, 8), PAL.dark, ht, x, 0.026, -0.01).rotation.z = Math.PI / 2
  carton(ht, 0, 0.008, 0.04, 0.09); carton(ht, 0, 0.08, 0.04, 0.08, 0.15)
  logi.walker = person(logi.worker, 0, -0.04, { shirt: PAL.teal, pants: PAL.navy })
  logi.walker.armL.rotation.x = -1.0; logi.walker.armR.rotation.x = -1.0
  // traffic cones and trees
  for (const x of [-0.78, 0.74]) { put(lcone(0.03, 0.08, 6), PAL.orange, q, x, 0.052, ROAD_Z - 0.2); put(lbox(0.06, 0.008, 0.06), PAL.orange, q, x, 0.016, ROAD_Z - 0.2) }
  tree(q, -1.05, 0.12, 0.9, true); tree(q, -1.32, 0.05, 1.1); tree(q, -1.62, 0.2, 1, true); tree(q, 0.76, -0.75, 1.1)
}

// ── Opening state for the lid, the stays and the centre bloom ──
let lidP = 0
function setLid(p) {
  lidP = p
  const a = LID_OPEN * p
  lid.rotation.x = -a
  setStays(a)
}
const BLOOM = { p: 0 }
function setBloom(p) {
  BLOOM.p = p
  for (let k = 0; k < PETALS; k++) {
    const e = Math.min(1, Math.max(0, (p - k * 0.03) / 0.76))
    petals[k].rotation.x = 2.0 * e * e * (3 - 2 * e)   // swings up through vertical and opens out like a lotus
  }
  turntable.position.y = FLOOR + 0.36 * Math.min(1, Math.max(0, (p - 0.45) / 0.55)) ** 1.2
}

// contact shadow: a catcher plane under the box that shows only the key light's real shadow
const ground = new THREE.Mesh(new THREE.PlaneGeometry(18, 14).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.42 }))
ground.receiveShadow = true
body.add(ground)

// ── Breathing halo: soft light pooled behind the box, swelling in and out while it waits ──
const haloTex = canvasTex(512, 256, (c, w, h) => {
  c.setTransform(1, 0, 0, h / w, 0, 0)
  const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2)
  g.addColorStop(0, 'rgba(222, 216, 255, 1)'); g.addColorStop(0.4, 'rgba(200, 194, 240, .4)'); g.addColorStop(1, 'rgba(0, 0, 0, 0)')
  c.fillStyle = g; c.fillRect(0, 0, w, w)
})
const halo = new THREE.Mesh(
  new THREE.PlaneGeometry(15, 7.5),
  new THREE.MeshBasicMaterial({ map: haloTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
)
halo.position.set(0, 0.9, -3.4)
body.add(halo)

// ── Lights ──
const key = new THREE.DirectionalLight('#fffaf2', 0); key.position.set(-4, 9, 6)
key.castShadow = true
key.shadow.mapSize.set(2048, 2048)
Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 })
key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 3
scene.add(key)
const rimL = new THREE.DirectionalLight('#dfe3ff', 0); rimL.position.set(5, 4, -4); scene.add(rimL)
const fill = new THREE.HemisphereLight('#c9cbe0', '#050506', 0); scene.add(fill)
// a soft lamp over the open box so the toy town reads bright and sunny
const lamp = new THREE.PointLight('#fff2e2', 0, 9, 2); lamp.position.set(0.4, 3.4, 1.6); body.add(lamp)
// a narrow spot over the lid while the movement runs: its parts throw small shadows and read clearly
const mechSpot = new THREE.SpotLight('#fff6ea', 0, 0, 0.38, 0.6, 0)
mechSpot.position.set(0.3, 10, 1.4); mechSpot.target.position.set(0, HINGE_Y + TOP, 0)
mechSpot.castShadow = true; mechSpot.shadow.mapSize.set(2048, 2048)
mechSpot.shadow.bias = -0.0003; mechSpot.shadow.normalBias = 0.01; mechSpot.shadow.radius = 2
Object.assign(mechSpot.shadow.camera, { near: 4, far: 16 })
scene.add(mechSpot, mechSpot.target)

// ambient life inside the compartments, scaled by how open the box is
const smooth = (x) => x * x * (3 - 2 * x)
function animateContents(time, dt, live) {
  if (live <= 0.001) return
  // centre: the park turns, friends dance, caps fly, the fountain bubbles, balloons bob
  spinner.rotation.y += dt * 0.35 * live
  friends.forEach((f, i) => {
    const t = time * 2.2 + f.phase
    if (i) {
      f.armL.rotation.z = -(0.3 + 2.0 * live * (0.5 + 0.5 * Math.sin(t)))
      f.armR.rotation.z = 0.3 + 2.0 * live * (0.5 + 0.5 * Math.sin(t + 0.9))
    } else f.armL.rotation.z = -(0.3 + 1.6 * live * (0.5 + 0.5 * Math.sin(t)))
    f.g.position.y = 0.014 + live * 0.025 * Math.abs(Math.sin(time * 3.2 + f.phase))
    const toss = Math.max(0, Math.sin(time * 1.6 + f.phase))
    f.mortar.position.y = 0.04 + live * 0.22 * toss
    f.mortar.rotation.y = live * toss * 4
    f.mortar.rotation.x = live * 0.5 * toss * Math.sin(time * 5 + i)
  })
  spout.scale.setScalar(1 + 0.25 * live * Math.sin(time * 6))
  balloonSet.forEach((b, i) => { b.rotation.z = live * 0.12 * Math.sin(time * 1.3 + i * 2); b.rotation.x = live * 0.08 * Math.sin(time * 1.1 + i) })
  // media
  media.reels.forEach((r, i) => { r.rotation.x += dt * (i ? 2.4 : 3) * live })
  media.bigReel.rotation.z -= dt * 0.8 * live
  media.stick.rotation.z = live * 0.5 * Math.max(0, Math.sin(time * 1.4)) ** 0.5
  media.head.rotation.y = -1.33 + live * 0.22 * Math.sin(time * 0.5)
  media.spot.rotation.y = -0.9 + live * 0.35 * Math.sin(time * 0.7)
  media.onAir.emissiveIntensity = 0.2 + 0.7 * live * (Math.sin(time * 3) > 0 ? 1 : 0.2)
  media.star.armR.rotation.z = live * (1.6 + 0.6 * Math.sin(time * 4))
  media.star.armL.rotation.z = -live * 0.3
  media.dir.armL.rotation.z = -live * (0.3 + 0.3 * Math.sin(time * 2.5))
  // IT
  itp.dish.rotation.y += dt * 0.6 * live
  itp.beacon.emissiveIntensity = 0.15 + 0.85 * live * (Math.sin(time * 4) > 0.6 ? 1 : 0)
  itp.leds.forEach((m, i) => { m.emissiveIntensity = 0.15 + 0.55 * live * (Math.sin(time * (3 + (i % 5)) + i * 1.7) > 0.2 ? 1 : 0.2) })
  itp.yaw.rotation.y = live * (0.6 + 0.9 * Math.sin(time * 0.6))
  itp.sh.rotation.z = live * (0.35 + 0.25 * Math.sin(time * 0.9))
  itp.el.rotation.z = live * (0.9 + 0.4 * Math.sin(time * 0.9 + 1.2))
  itp.wr.rotation.z = live * 0.4 * Math.sin(time * 1.3)
  const grip = 0.018 + 0.01 * Math.sin(time * 2)
  itp.fingers[0].position.x = -grip; itp.fingers[1].position.x = grip
  itp.parcels.forEach((p, k) => { p.position.x = (((time * 0.12 * live + k / 4) % 1) - 0.5) * 0.62 })
  const da = time * 0.6
  itp.drone.position.set(Math.cos(da) * 0.3, 0.5 + 0.04 * Math.sin(time * 2.1), 0.05 + Math.sin(da) * 0.22)
  itp.drone.rotation.y = -da
  itp.rotors.forEach((r, i) => { r.rotation.y += dt * 30 * live * (i % 2 ? 1 : -1) })
  itp.dev.armR.rotation.x = -1.0 + 0.15 * live * Math.sin(time * 9)
  itp.dev.armL.rotation.x = -0.7 + 0.15 * live * Math.sin(time * 9 + 2)
  itp.dev2.armR.rotation.z = live * (0.4 + 0.3 * Math.sin(time * 1.8))
  // fashion: the model walks the runway and turns at each end
  const mw = time * 0.45
  fash.model.g.position.z = -0.25 + 0.36 * Math.sin(mw)
  const face = Math.cos(mw) >= 0 ? 0 : Math.PI
  fash.model.g.rotation.y += (face - fash.model.g.rotation.y) * Math.min(1, dt * 5)
  fash.model.armL.rotation.x = -0.4 * live * Math.sin(time * 5); fash.model.armR.rotation.x = 0.4 * live * Math.sin(time * 5)
  fash.model.g.position.y = 0.03 + 0.008 * live * Math.abs(Math.sin(time * 5))
  fash.hangers.forEach((h, i) => { h.rotation.z = live * 0.14 * Math.sin(time * 1.1 + i * 1.4) })
  fash.form.rotation.y += dt * 0.6 * live
  fash.flash.emissiveIntensity = live * (Math.sin(time * 2.3) > 0.93 ? 2.5 : 0.05)
  fash.lights.forEach((m, i) => { m.emissiveIntensity = 0.2 + 0.6 * live * (0.5 + 0.5 * Math.sin(time * 3 - i * 0.6)) })
  // logistics: the truck shuttles along the road, the forklift lifts, the worker pushes the hand truck
  const prevX = logi.truck.position.x
  logi.truck.position.x = live * 0.48 * Math.sin(time * 0.35)
  for (const w of logi.wheels) w.rotation.y -= (logi.truck.position.x - prevX) / 0.045
  logi.forks.position.y = 0.03 + 0.17 * live * smooth(0.5 - 0.5 * Math.cos(time * 0.8))
  const wv = Math.cos(time * 0.4)
  logi.worker.position.x = 0.2 + 0.32 * Math.sin(time * 0.4) * live
  const wf = wv >= 0 ? Math.PI / 2 : -Math.PI / 2
  logi.worker.rotation.y += (wf - logi.worker.rotation.y) * Math.min(1, dt * 4)
  stride(logi.walker, time * 6, 0.45 * live)
  logi.walker.armL.rotation.x = logi.walker.armR.rotation.x = -1.0
}
