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
