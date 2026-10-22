// v4: watch-movement lock in three stages on the lid, plain lid lining, a spot over the lid while it runs
const fs = require('fs')
const must = (t, a, label) => { if (t.split(a).length !== 2) throw new Error(label + ' not unique: ' + a.slice(0, 90)) }
let p = fs.readFileSync('box3-part4.js', 'utf8')
const rep = (a, b) => { must(p, a, 'part4'); p = p.replace(a, b) }
// splice the new movement in place of the v3 top lock
const i0 = p.indexOf('// ── Top lock'), i1 = p.indexOf('// ── Lid stays')
if (i0 < 0 || i1 < 0) throw new Error('lock markers')
p = p.slice(0, i0) + fs.readFileSync('box4-mech.js', 'utf8').trimEnd() + '\n\n' + p.slice(i1)
rep(`const lining = reg(new THREE.MeshStandardMaterial({ map: liningTex, metalnessMap: liningMetal, metalness: 0.65, roughness: 0.5 }), 0.3)`,
    `const lining = reg(new THREE.MeshPhysicalMaterial({ color: '#17171c', roughness: 0.95, sheen: 0.7, sheenRoughness: 0.5, sheenColor: new THREE.Color('#44444f') }), 0.2)   // plain suede`)
rep(`// ── Lid: a deep cap hinged along the back; plain black top, notebook liner inside ──`, `// ── Lid: a deep cap hinged along the back; plain black top, plain suede inside ──`)
rep(`const lamp = new THREE.PointLight('#fff2e2', 0, 9, 2); lamp.position.set(0.4, 3.4, 1.6); body.add(lamp)`,
    `const lamp = new THREE.PointLight('#fff2e2', 0, 9, 2); lamp.position.set(0.4, 3.4, 1.6); body.add(lamp)
// a narrow spot over the lid while the movement runs: its parts throw small shadows and read clearly
const mechSpot = new THREE.SpotLight('#fff6ea', 0, 0, 0.38, 0.6, 0)
mechSpot.position.set(0.3, 10, 1.4); mechSpot.target.position.set(0, HINGE_Y + TOP, 0)
mechSpot.castShadow = true; mechSpot.shadow.mapSize.set(2048, 2048)
mechSpot.shadow.bias = -0.0003; mechSpot.shadow.normalBias = 0.01; mechSpot.shadow.radius = 2
Object.assign(mechSpot.shadow.camera, { near: 4, far: 16 })
scene.add(mechSpot, mechSpot.target)`)

const src = fs.readFileSync('envelope-studio.html', 'utf8').split(/\r?\n/)
const at = (s) => { const i = src.findIndex((l) => l.startsWith(s)); if (i < 0) throw new Error('marker ' + s); return i }
let head = src.slice(0, at('// ── Dimensions')).join('\n')
const sub = (a, b) => { must(head, a, 'head'); head = head.replace(a, b) }
sub('<title>Phong bì tốt nghiệp</title>', '<title>Hộp thư mời</title>')
sub('/* Layout: full-bleed WebGL stage; black envelope centred, letter flies out toward the camera. Thin DOM chrome on top. */', '/* Layout: full-bleed WebGL stage; a black metal box with a three-stage watch-movement lock opens onto five compartments, letter flies out toward the camera. Thin DOM chrome on top. */')
sub('aria-label="Phong bì tốt nghiệp ba chiều"', 'aria-label="Hộp thư mời tốt nghiệp ba chiều"')
sub('Bản thử · phong bì đen 3D', 'Bản thử · hộp kim loại 3D')
sub('id="kbOpen">Mở phong bì<', 'id="kbOpen">Mở hộp<')
const dims = `// ── Dimensions (world units): y is up, the box sits on y = 0 and its front faces +z ──
const BW = 5.6, BD = 3.9, BH = 0.7    // box footprint and base height
const LID_T = 0.14, LID_WALL = 0.5, WALL = 0.1, BR = 0.14   // the lid is a deep cap
const LID_OPEN = THREE.MathUtils.degToRad(104)
const LW = 4.6, LH = 2.9              // letter: full sheet is LW × 2·LH, folded once to LW × LH
`
let mid = src.slice(at('// ── Renderer / scene'), at('// ── "Jacquard" stock')).join('\n')
mid = mid.replace('nên không hiển thị được phong bì 3D.', 'nên không hiển thị được hộp 3D.')
let letter = src.slice(at('// ── Letter: one sheet'), at('// ── Lighting / effect state')).join('\n')
const lsub = (a, b) => { must(letter, a, 'letter'); letter = letter.replace(a, b) }
lsub('rig.add(letter)\n', '')
lsub('const Lt = { x: 0, y: REST_Y, z: LETTER_Z,', 'const Lt = { x: 0, y: 0, z: 0,')

let tail = fs.readFileSync('box2-tail.js', 'utf8')
const tsub = (a, b) => { must(tail, a, 'tail'); tail = tail.replace(a, b) }
tsub("  drawDial(dialTex.image.getContext('2d'), 512, 512); dialTex.needsUpdate = true", '  redrawFaces()')
tsub("  drawEmblem(emblemTex.image.getContext('2d'), 1024, 1024); emblemTex.needsUpdate = true\n", '')
tsub("setChip(coarse ? 'Chạm vào núm xoay để mở' : 'Nhấn vào núm xoay để mở')", "setChip(coarse ? 'Chạm vào hộp để lên dây cót' : 'Nhấn vào hộp để lên dây cót')")
tsub('const target = hoverDial ? 1.08 : 1', 'const target = hoverDial ? 1.15 : 1')
tsub('tl.to(dial.scale, { x: 0.94, y: 0.94, z: 0.94,', 'tl.to(dial.scale, { x: 0.9, y: 0.9, z: 0.9,')
tsub('CAM_OPEN = { el: 0.3, ty: 1.75 }', 'CAM_OPEN = { el: 0.3, ty: 1.75 }\nconst CAM_MECH = { el: 1.0, ty: 1.3, k: 0.8 }   // leaning in over the lid while the movement runs (k: share of camDist)')
tsub('  lamp.intensity = 7 * lit * LAMP.v\n', '  lamp.intensity = 7 * lit * LAMP.v\n  mechSpot.intensity = 1.6 * lit * MECHL.v\n')
tsub('  for (const m of envMats) m.envMapIntensity = m.userData.env * (0.12 + 0.88 * lit)\n', '  for (const m of envMats) m.envMapIntensity = m.userData.env * (0.12 + 0.88 * lit)\n  metalBlack.envMapIntensity *= 1 - 0.7 * MECHL.v   // leaning in, the black case would mirror the studio floor; keep it black under the spot\n')
tsub('  animateContents(time, dt, LIVE.v)\n', '  animateContents(time, dt, LIVE.v)\n  animateMovement(time, dt)\n')
tsub(`  // the lock: dial and pinion turn, the racks draw both bolt posts out of the lid's hooks
  const M = { u: MECH.u }
  tl.to(M, { u: 1, duration: 1.1, ease: 'power3.inOut', onUpdate: () => setMech(M.u) }, 0.05)

  // the lid is released with a small pop, then swings up on its stays
  tl.addLabel('lid', 1.2)`,
`  // the movement, in three stages, under the spot, with the camera leaning in over the lid
  const M = { u: MECH.u }
  const upd = () => setMech(M.u)
  tl.to(MECHL, { v: 1, duration: 0.8, ease: 'sine.out' }, 0)
  tl.to(CAM, { el: CAM_MECH.el, ty: CAM_MECH.ty, dist: () => camDist * CAM_MECH.k, duration: 1.4 }, 0)
  tl.to(M, { u: 1 / 3, duration: 2.4, ease: 'power1.inOut', onUpdate: upd }, 0.3)   // I: wind, the escapement starts
  tl.to(RUN, { v: 1, duration: 0.8, ease: 'sine.out' }, 1.8)
  tl.to(M, { u: 2 / 3, duration: 1.7, ease: 'power2.inOut', onUpdate: upd }, 3.0)   // II: gears and racks draw the bolts
  tl.to(M, { u: 1, duration: 1.5, ease: 'power2.inOut', onUpdate: upd }, 5.0)       // III: the medallion screws up, release

  // the lid is released with a small pop, then swings up on its stays
  tl.addLabel('lid', 6.7)
  tl.to(MECHL, { v: 0, duration: 1.4, ease: 'sine.inOut' }, 'lid+=0.4')`)
tsub(`tl.to(CAM, { el: CAM_REVEAL.el, ty: CAM_REVEAL.ty, duration: 2.6, ease: 'power2.inOut' }, 'lid')`,
     `tl.to(CAM, { el: CAM_REVEAL.el, ty: CAM_REVEAL.ty, dist: () => camDist, duration: 2.6, ease: 'power2.inOut' }, 'lid')`)
tsub(`  tl.to(M, { u: 0, duration: 1.0, ease: 'power3.inOut', onUpdate: () => setMech(M.u) }, '>-0.3')`,
`  tl.to(MECHL, { v: 1, duration: 0.8 }, '>-0.6')
  tl.to(M, { u: 0, duration: 3.0, ease: 'power2.inOut', onUpdate: () => setMech(M.u) }, '<0.2')
  tl.to(RUN, { v: 0, duration: 1.0, ease: 'sine.inOut' }, '>-1.0')
  tl.to(MECHL, { v: 0, duration: 1.0 }, '>')`)

const out = [head, dims, mid, p.trimEnd(), '', letter, tail].join('\n')
fs.writeFileSync('box4-part4.js', p)
fs.writeFileSync('box-studio.html', out)
console.log('ok', out.split('\n').length)
