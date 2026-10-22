// The letter waits in a sleeve on the inside of the lid, like a card on a screen, until it is lifted out
const slot = new THREE.Object3D()
slot.position.set(0, LID_WALL - 0.045, BD / 2 - LH / 2)
slot.rotation.x = Math.PI / 2
lid.add(slot)
slot.add(letter)
let letterFree = false
const tmpE = new THREE.Euler()
function freeLetter() {
  scene.attach(letter)
  tmpE.setFromQuaternion(letter.quaternion, 'XYZ')
  Object.assign(Lt, { x: letter.position.x, y: letter.position.y, z: letter.position.z, rx: tmpE.x, ry: tmpE.y, rz: tmpE.z })
  letterFree = true
}

// ── Lighting / effect / camera state, driven by GSAP ──
const L = { lit: 0 }
const FX = { breath: 0 }
const B = { y: 0, z: 0 }
const CAM_CLOSED = { el: 0.6, ty: 0.5 }, CAM_REVEAL = { el: 0.86, ty: 0.8 }, CAM_OPEN = { el: 0.3, ty: 1.75 }
const LIVE = { v: 0 }   // how alive the compartments are (0 shut, 1 open)
const LAMP = { v: 0 }   // the lamp over the compartments; dimmed while the letter is in the air
const CAM = { ...CAM_CLOSED, dist: 14 }
const LETTER_GAP = 4.2   // how far in front of the box the open letter floats
function applyFx() {
  const lit = L.lit
  key.intensity = 0.15 + 2.6 * lit
  rimL.intensity = 1.4 * lit
  fill.intensity = 0.03 + 0.7 * lit
  lamp.intensity = 7 * lit * LAMP.v
  for (const m of envMats) m.envMapIntensity = m.userData.env * (0.12 + 0.88 * lit)
  const br = FX.breath
  halo.material.opacity = 0.05 + 0.3 * br
  halo.scale.setScalar(0.97 + 0.06 * br)
  body.position.set(0, B.y, B.z)
}

// ── Framing ──
let camDist = 14, distL = 8, readDist = 18
function layout() {
  const w = innerWidth, h = innerHeight, aspect = w / h
  renderer.setSize(w, h, false); composer.setSize(w, h)
  camera.aspect = aspect
  const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
  camDist = Math.max((BW / 0.66) / (2 * tanH * aspect), (5.0 / 0.8) / (2 * tanH))
  distL = Math.max((LH * 2 / 0.84) / (2 * tanH), (LW / 0.9) / (2 * tanH * aspect))
  readDist = distL + LETTER_GAP
  CAM.dist = state === 'reading' ? readDist : camDist
  camera.updateProjectionMatrix()
}
// where the open letter ends up: square to the camera's final pose, filling the view
function letterTarget() {
  const d = LETTER_GAP
  return { x: 0, y: CAM_OPEN.ty + Math.sin(CAM_OPEN.el) * d, z: Math.cos(CAM_OPEN.el) * d, rx: -CAM_OPEN.el }
}

// ── Pointer: tilt follows the cursor, taps open / interact ──
let tx = 0, ty = 0, cx = 0, cy = 0, moved = false
let down = null
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2()
function pick(e, objects) {
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1)
  ray.setFromCamera(ndc, camera)
  return ray.intersectObjects(objects, true)[0]
}
function letterRegion(e) {
  const hit = pick(e, [letterMeshF])
  if (!hit || !hit.uv) return ''
  const px = hit.uv.x * CW, py = (1 - hit.uv.y) * CH
  for (const k of ['name', 'replay', 'next']) { const r = hits[k]; if (r && px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) return k }
  return ''
}
let hoverDial = false
canvas.addEventListener('pointermove', (e) => {
  tx = (e.clientX / innerWidth - 0.5) * 2; ty = (e.clientY / innerHeight - 0.5) * 2; moved = true
  if (e.pointerType !== 'mouse') return
  let cursor = 'default'
  if (state === 'armed' && pick(e, [boxParts])) cursor = 'pointer'
  if (state === 'reading') {
    const reg = letterRegion(e)
    if (reg) cursor = reg === 'name' ? 'text' : 'pointer'
    if (reg !== ui.hover) { ui.hover = reg; drawLetter() }
  }
  canvas.style.cursor = cursor
  hoverDial = state === 'armed' && cursor === 'pointer'
})
canvas.addEventListener('pointerleave', () => { tx = 0; ty = 0; moved = false })
canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY } })
canvas.addEventListener('pointerup', (e) => {
  if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10) { down = null; return }
  down = null
  if (state === 'armed' && pick(e, [boxParts])) { open(); return }
  if (state === 'reading') {
    const reg = letterRegion(e)
    if (reg === 'name') nameInput.focus({ preventScroll: true })
    else if (reg === 'replay') closeUp()
    else if (reg === 'next') showToast('Trên website, nút này sẽ chuyển sang trang /home.')
    else nameInput.blur()
  }
})

nameInput.addEventListener('input', () => { ui.name = nameInput.value; drawLetter() })
nameInput.addEventListener('focus', () => { ui.focused = true; ui.caret = true; drawLetter() })
nameInput.addEventListener('blur', () => { ui.focused = false; drawLetter() })
nameInput.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === 'Escape') nameInput.blur() })
setInterval(() => { if (ui.focused) { ui.caret = !ui.caret; drawLetter() } }, 530)
$('kbOpen').addEventListener('click', () => { if (state === 'armed') open() })
$('kbReplay').addEventListener('click', () => { if (state === 'reading') closeUp() })
$('kbNext').addEventListener('click', () => { if (state === 'reading') showToast('Trên website, nút này sẽ chuyển sang trang /home.') })

const setChip = (text) => { if (text) chip.textContent = text; chip.classList.toggle('show', !!text) }
function showToast(text) { toast.textContent = text; toast.classList.add('show'); clearTimeout(showToast.t); showToast.t = setTimeout(() => toast.classList.remove('show'), 2600) }

// ── Sequences ──
let state = 'intro', master = null
window.__box = { get state() { return state }, get master() { return master } }

function arm() {
  state = 'armed'
  setChip(coarse ? 'Chạm vào núm xoay để mở' : 'Nhấn vào núm xoay để mở')
  master = gsap.timeline({ repeat: -1 })
  master.to(FX, { breath: 1, duration: 1.9, ease: 'sine.inOut' }).to(FX, { breath: 0.25, duration: 1.9, ease: 'sine.inOut' })
}

function intro() {
  state = 'intro'
  const tl = gsap.timeline({ onComplete: arm })
  master = tl
  tl.to(L, { lit: 1, duration: 1.8, ease: 'power2.out' })
  tl.to(FX, { breath: 0.25, duration: 1.2, ease: 'sine.out' }, '<0.5')
}

const normalOf = () => new THREE.Vector3(0, 0, 1).applyQuaternion(letter.quaternion)
function open() {
  if (master) master.kill()
  state = 'opening'
  setChip('')
  canvas.style.cursor = 'default'
  const P = { p: lidP }
  const T = letterTarget()
  const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' } })
  master = tl
  tl.to(FX, { breath: 0.12, duration: 0.9, ease: 'sine.out' }, 0)
  // the clasp: press, then a quarter turn to unlock
  tl.to(dial.scale, { x: 0.94, y: 0.94, z: 0.94, duration: 0.12, yoyo: true, repeat: 1, ease: 'power1.out' }, 0)
  // the lock: dial and pinion turn, the racks draw both bolt posts out of the lid's hooks
  const M = { u: MECH.u }
  tl.to(M, { u: 1, duration: 1.1, ease: 'power3.inOut', onUpdate: () => setMech(M.u) }, 0.05)

  // the lid is released with a small pop, then swings up on its stays
  tl.addLabel('lid', 1.2)
  tl.to(P, { p: 0.03, duration: 0.22, ease: 'power2.out', onUpdate: () => setLid(P.p) }, 'lid')
  tl.to(P, { p: 1, duration: 2.4, ease: 'power2.inOut', onUpdate: () => setLid(P.p) }, 'lid+=0.3')
  tl.to(CAM, { el: CAM_REVEAL.el, ty: CAM_REVEAL.ty, duration: 2.6, ease: 'power2.inOut' }, 'lid')

  // the centre dome blooms, the turntable rises, everything inside comes to life
  const Bl = { p: BLOOM.p }
  tl.addLabel('bloom', 'lid+=2.0')
  tl.to(Bl, { p: 1, duration: 2.0, ease: 'power1.inOut', onUpdate: () => setBloom(Bl.p) }, 'bloom')
  tl.to(LIVE, { v: 1, duration: 1.6, ease: 'sine.inOut' }, 'bloom+=0.6')
  tl.to(LAMP, { v: 1, duration: 1.8, ease: 'sine.inOut' }, 'lid+=0.6')

  // after a moment to look around, the letter slides up out of the lid's sleeve, then moves forward
  tl.addLabel('lift', 'bloom+=4.2')
  tl.to(CAM, { el: CAM_OPEN.el, ty: CAM_OPEN.ty, duration: 2.6, ease: 'power2.inOut' }, 'lift-=0.4')
  const lift = {}
  tl.add(() => { freeLetter(); const n = normalOf(); lift.y = Lt.y + n.y * 0.7 + 0.25; lift.z = Lt.z + n.z * 0.7 }, 'lift')
  tl.to(LAMP, { v: 0, duration: 1.2, ease: 'sine.inOut' }, 'lift')
  tl.to(Lt, { y: () => lift.y, z: () => lift.z, duration: 1.0 }, 'lift')

  // clear of the box: arc up and toward the camera, paper flexing
  tl.addLabel('arc', 'lift+=0.95')
  tl.to(Lt, { y: '+=0.5', z: '+=2.2', rx: T.rx - 0.3, rz: 0.06, curl: 0.35, wave: 0.25, duration: 1.0, ease: 'power2.out' }, 'arc')

  // drift down in front of the box like a falling sheet, settling with its folded face centred on the target
  const fy = T.y - Math.cos(T.rx) * LH / 2, fz = T.z - Math.sin(T.rx) * LH / 2
  tl.addLabel('fall', 'arc+=0.85')
  tl.to(Lt, { y: fy, z: fz, duration: 2.5, ease: 'sine.inOut' }, 'fall')
  tl.to(Lt, {
    keyframes: {
      x: [0, 0.55, -0.42, 0.16, 0],
      rz: [0.06, 0.13, -0.1, 0.04, 0],
      ry: [0, -0.3, 0.24, -0.08, 0],
      rx: [T.rx - 0.3, T.rx + 0.18, T.rx - 0.16, T.rx + 0.06, T.rx],
      wave: [0.25, 0.5, 0.35, 0.15, 0],
      curl: [0.35, -0.2, 0.25, -0.05, 0],
      easeEach: 'sine.inOut',
    },
    duration: 2.5,
  }, 'fall')
  tl.to(B, { y: -0.5, z: -1.2, duration: 2.2 }, 'fall+=0.1')
  tl.to(CAM, { dist: () => readDist, duration: 2.6 }, 'arc+=0.3')

  // land and unfold to full page
  tl.addLabel('unfold', 'fall+=2.4')
  tl.to(Lt, { fold: 0, duration: 1.15, ease: 'power3.inOut' }, 'unfold')
  tl.to(Lt, { y: T.y, z: T.z, duration: 1.15 }, 'unfold')
  tl.add(() => { state = 'reading'; if (!coarse) nameInput.focus({ preventScroll: true }) })
}

function closeUp() {
  if (master) master.kill()
  nameInput.blur()
  state = 'closing'
  ui.hover = ''; drawLetter()
  const P = { p: lidP }
  const T = letterTarget()
  const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' }, onComplete: arm })
  master = tl
  tl.to(Lt, { fold: 1, y: T.y - Math.cos(T.rx) * LH / 2, z: T.z - Math.sin(T.rx) * LH / 2, duration: 1.0, ease: 'power3.inOut' })
  tl.addLabel('lift')
  tl.to(Lt, { y: '+=1.3', z: '-=0.9', rx: T.rx - 0.25, wave: 0.2, duration: 1.2 }, 'lift')
  tl.to(B, { y: 0, z: 0, duration: 1.4 }, 'lift')
  tl.to(CAM, { dist: () => camDist, duration: 1.8 }, 'lift')

  // home: fly to a point just above the sleeve (live, so the box's tilt is followed), then slide down into it
  const H0 = { u: 0, off: 0.75 }
  const p0 = new THREE.Vector3(), q0 = new THREE.Quaternion(), sp = new THREE.Vector3(), sq = new THREE.Quaternion(), su = new THREE.Vector3()
  const pose = () => {
    slot.getWorldPosition(sp); slot.getWorldQuaternion(sq)
    su.set(0, 0, 1).applyQuaternion(sq)
    sp.addScaledVector(su, H0.off)
    const k = H0.u * H0.u * (3 - 2 * H0.u)
    letter.position.lerpVectors(p0, sp, k)
    letter.quaternion.slerpQuaternions(q0, sq, k)
  }
  tl.addLabel('home', 'lift+=1.3')
  tl.add(() => { letterFree = false; p0.copy(letter.position); q0.copy(letter.quaternion) }, 'home')
  tl.to(Lt, { wave: 0, curl: 0, duration: 1.0 }, 'home')
  tl.to(H0, { u: 1, duration: 1.3, ease: 'none', onUpdate: pose }, 'home')
  tl.to(H0, { off: 0, duration: 0.9, onUpdate: pose }, '>')
  tl.add(() => { slot.attach(letter); letter.position.set(0, 0, 0); letter.rotation.set(0, 0, 0) })

  // the centre folds back into its dome, the lid comes down, the lock turns back
  const Bl = { p: BLOOM.p }, M = { u: MECH.u }
  tl.addLabel('fold', '>')
  tl.to(LIVE, { v: 0, duration: 1.2, ease: 'sine.inOut' }, 'fold')
  tl.to(LAMP, { v: 1, duration: 1.0, ease: 'sine.inOut' }, 'home')
  tl.to(LAMP, { v: 0, duration: 1.6, ease: 'sine.inOut' }, 'fold+=1.6')
  tl.to(Bl, { p: 0, duration: 1.8, ease: 'power1.inOut', onUpdate: () => setBloom(Bl.p) }, 'fold+=0.2')
  tl.to(CAM, { el: CAM_REVEAL.el, ty: CAM_REVEAL.ty, duration: 1.8 }, 'fold')
  tl.addLabel('shut', 'fold+=2.0')
  tl.to(P, { p: 0, duration: 2.3, onUpdate: () => setLid(P.p) }, 'shut')
  tl.to(CAM, { el: CAM_CLOSED.el, ty: CAM_CLOSED.ty, duration: 2.6 }, 'shut')
  tl.to(M, { u: 0, duration: 1.0, ease: 'power3.inOut', onUpdate: () => setMech(M.u) }, '>-0.3')
}

// ── Loop ──
const clock = new THREE.Clock()
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05), time = clock.elapsedTime
  let gx = tx, gy = ty
  if (!moved) { gx = Math.sin(time * 0.45) * 0.3; gy = Math.cos(time * 0.37) * 0.2 }
  cx += (gx - cx) * 0.06; cy += (gy - cy) * 0.06
  const amp = reduced ? 0 : state === 'reading' ? 0.3 : 1
  rig.rotation.y = cx * 0.32 * amp
  rig.rotation.x = cy * 0.1 * amp
  camera.position.set(cx * 0.25 * amp, CAM.ty + Math.sin(CAM.el) * CAM.dist, Math.cos(CAM.el) * CAM.dist)
  camera.lookAt(0, CAM.ty, 0)

  const target = hoverDial ? 1.08 : 1
  if (state === 'armed') dial.scale.setScalar(dial.scale.x + (target - dial.scale.x) * 0.15)

  animateContents(time, dt, LIVE.v)
  if (Lt.wave > 0.001) phase += dt * 3.2
  deformLetter()
  if (letterFree) {
    letter.position.set(Lt.x, Lt.y, Lt.z)
    letter.rotation.set(Lt.rx, Lt.ry, Lt.rz)
  }
  applyFx()
  composer.render()
  requestAnimationFrame(frame)
}

// ── Boot ──
addEventListener('resize', layout)
layout()
setLid(0)
setMech(0)
setBloom(0)
deformLetter()
const fontsReady = Promise.race([
  Promise.all(['400 58px Newsreader', 'italic 400 58px Newsreader', '400 150px "Pinyon Script"', '500 30px Geist'].map((f) => document.fonts.load(f))),
  new Promise((r) => setTimeout(r, 2500)),
])
fontsReady.then(() => {
  bodyLayout = null
  drawLetter()
  drawDial(dialTex.image.getContext('2d'), 512, 512); dialTex.needsUpdate = true
  drawEmblem(emblemTex.image.getContext('2d'), 1024, 1024); emblemTex.needsUpdate = true
  requestAnimationFrame(frame)
  setTimeout(intro, 300)
})
</script>
