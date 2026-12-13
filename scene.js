import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { landing, directions, reach } from './engine.js'
const canvas = document.querySelector('canvas')
const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
const scene = new T.Scene(),
  camera = new T.OrthographicCamera(-5, 5, 5, -5, 0.1, 100)
const vector = (...v) => new T.Vector3(...v)
const point = (i, y = 0) => vector((i % 6) - 2.5, y, Math.floor(i / 6) - 2.5)
const ink = 0x172652
const cache = new Map()
function cached(k, create) {
  if (!cache.has(k)) cache.set(k, create())
  return cache.get(k)
}
function attach(parent, obj, x = 0, y = 0, z = 0) {
  parent.add(obj)
  obj.position.set(x, y, z)
  return obj
}
const group = (parent, ...pos) => attach(parent, new T.Group(), ...pos)
function mesh(parent, geo, color, ...pos) {
  const mat = color.isMaterial
    ? color
    : cached(
        color,
        () => new T.MeshStandardMaterial({ color, roughness: 0.62 }),
      )
  const m = attach(parent, new T.Mesh(geo, mat), ...pos)
  m.castShadow = m.receiveShadow = true
  return m
}
function box(p, c, w, h, d, x = 0, y = 0, z = 0, r = 0.05) {
  return mesh(
    p,
    cached([w, h, d, r].join(), () => new RoundedBoxGeometry(w, h, d, 2, r)),
    c,
    x,
    y,
    z,
  )
}
function ball(p, c, r, x, y, z) {
  return mesh(
    p,
    cached('ball' + r, () => new T.SphereGeometry(r, 24, 16)),
    c,
    x,
    y,
    z,
  )
}
const light = attach(scene, new T.DirectionalLight(0xfff3db, 2.25), -4, 10, 5)
light.castShadow = true
Object.assign(light.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7 })
light.shadow.mapSize.set(2048, 2048)
light.shadow.normalBias = 0.018
light.shadow.bias = -0.0002
light.shadow.radius = 3
scene.add(new T.HemisphereLight(0xfffaff, 0xc0cfff, 1.94))
attach(scene, new T.DirectionalLight(0xbdefff, 1.4), 3, 4, -6)
const base = group(scene)
box(base, ink, 6.53, 0.55, 6.53, 0, -0.46, 0, 0.2)
box(base, 0x3477c9, 6.56, 0.23, 6.56, 0, -0.35, 0, 0.1)
box(base, 0xd4e9ff, 6.6, 0.24, 6.6, 0, -0.21, 0, 0.11)
box(base, ink, 6.23, 0.12, 6.23, 0, -0.13, 0)
for (let i = 0; i < 36; i++) {
  const { x, z } = point(i)
  box(
    base,
    (i + Math.floor(i / 6)) % 2 ? 0x486598 : 0x526fa4,
    0.955,
    0.16,
    0.955,
    x,
    -0.08,
    z,
    0.06,
  )
  box(base, 0x7291ba, 0.12, 0.02, 0.12, x, 0.001, z, 0.01).rotation.y =
    Math.PI / 4
}
for (const x of [-3.12, 3.12])
  for (const z of [-3.12, 3.12]) ball(base, 0x7493bf, 0.075, x, -0.1, z)
const pieces = group(scene)
const palette = [
  ,
  ,
  [0xffbb12, 0xe37805],
  [0x20dfa0, 0x009879],
  [0xb47aff, 0x773bce],
]
function crate(i, h) {
  const p = group(pieces, ...point(i).toArray())
  p.userData.cell = i
  const [trim, inner] = palette[h]
  for (let n = 0; n < h; n++) {
    const block = group(p, 0, n + 0.5, 0)
    box(block, inner, 0.93, 0.97, 0.93)
    for (let s = 0; s < 4; s++) {
      const side = group(block)
      side.rotation.y = (s * Math.PI) / 2
      for (const sign of [-1, 1]) {
        box(side, trim, 0.98, 0.14, 0.08, 0, sign * 0.402, 0.45, 0.03)
        box(side, trim, 0.13, 0.8, 0.08, sign * 0.416, 0, 0.45, 0.03)
        box(side, trim, 0.135, 0.94, 0.06, 0, 0, 0.46, 0.025).rotation.z =
          (sign * Math.PI) / 4
      }
    }
    box(block, trim, 0.97, 0.09, 0.97, 0, 0.45, 0)
  }
  return p
}
const red = 0xff3049,
  white = 0xfff9eb
// Reuse the exhaust meshes across board redraws. Flames follow the ship,
// while each puff stays in the pad's coordinate system after emission.
const jets = new T.Group()
const plume = new T.Group()
const flameShape = new T.ConeGeometry(1, 1, 12)
flameShape.rotateZ(Math.PI)
flameShape.translate(0, -0.5, 0)
const flames = [0xff4915, 0xffaa0a, 0xfffa93].map((color, i) => {
  const part = attach(
    jets,
    new T.Mesh(flameShape, new T.MeshBasicMaterial({ color })),
  )
  part.position.y = 0.1
  return part
})
const vapor = new T.SphereGeometry(1, 12, 8)
const puffs = Array.from({ length: 42 }, (_, i) => {
  const material = new T.MeshStandardMaterial({
    color: i % 2 ? 0xf6faff : 0xe0e8ff,
    transparent: true,
    depthWrite: false,
  })
  const puff = attach(plume, new T.Mesh(vapor, material))
  puff.raycast = () => {}
  return puff
})
const hover = 1.39
const ascent = (t) => 11 * t ** 3
let flight = 0
function exhaust(now) {
  const flicker = Math.sin(now * 0.043) * 0.11 + Math.sin(now * 0.079) * 0.07
  const thrust = Math.min(1, flight * 7)
  const length = Math.min(
    rocket.position.y - 0.6,
    (0.62 + 2.2 * thrust) * (1 + flicker),
  )
  flames.forEach((part, i) => {
    const radius = (0.24 - i * 0.056) * (1 + 0.6 * thrust)
    part.position.z = i * 0.095 * (1 + 0.6 * thrust)
    part.scale.set(radius, length * (1 - 0.21 * i), radius * 0.4)
    part.rotation.z = Math.sin(now * 0.031) * 0.045
  })
  plume.visible = rocket.visible
  puffs.forEach((puff, i) => {
    const idle = flight === 0
    const trail = i >= 24
    const born = trail ? 0.32 + (i - 24) * 0.032 : i * 0.015
    const age = idle
      ? (now / 1050 + i / 6) % 1
      : (flight - born) / (trail ? 0.32 : 0.62)
    puff.visible = idle ? i < 6 : age >= 0 && age < 1
    if (!puff.visible) return
    const theta = i * 2.4 + (idle ? now * 0.0007 : 0)
    const spread = idle
      ? 0.18 + age * 0.6
      : trail
        ? age * 0.55
        : 0.22 + age * 1.65
    const height = !idle && trail ? ascent(born) : 0
    puff.position.set(
      Math.cos(theta) * spread,
      0.81 + height + age * (idle ? 0.17 : 0.52),
      Math.sin(theta) * spread,
    )
    puff.scale.setScalar(
      (idle ? 0.18 : 0.48) * (0.25 + age) * (1 + 0.2 * Math.sin(i)),
    )
    puff.material.opacity = (idle ? 0.58 : 0.94) * (1 - age ** 2)
  })
}
function target(i) {
  const pad = group(pieces, ...point(i).toArray())
  pad.userData.cell = i
  box(pad, 0xb91242, 1, 0.62, 1, 0, 0.31, 0, 0.12)
  box(pad, red, 1.04, 0.23, 1.04, 0, 0.59, 0)
  box(pad, white, 0.78, 0.06, 0.78, 0, 0.71, 0)
  const rocket = group(pad, 0, 0.8, 0)
  ball(rocket, white, 0.36, 0, 0.59, 0).scale.y = 1.4
  mesh(rocket, new T.ConeGeometry(0.356, 0.57, 32), red, 0, 1.05, 0)
  for (const x of [-0.32, 0.32]) ball(rocket, red, 0.14, x, 0.23, 0).scale.y = 2
  ball(rocket, ink, 0.19, 0, 0.6, 0.317).scale.z = 0.45
  ball(rocket, 0x38dfff, 0.138, 0, 0.61, 0.37).scale.z = 0.5
  ball(rocket, white, 0.045, -0.04, 0.66, 0.43)
  rocket.add(jets)
  pad.add(plume)
  return rocket
}
const bot = group(scene),
  body = group(bot)
for (const s of [-1, 1]) {
  box(body, ink, 0.24, 0.17, 0.34, s * 0.18, 0.1, 0)
  ball(body, white, 0.13, s * 0.34, 0.34, 0)
  ball(body, 0xff6820, 0.13, s * 0.423, 0.78, 0)
}
box(body, 0xff6017, 0.49, 0.42, 0.4, 0, 0.35, 0, 0.12)
box(body, white, 0.92, 0.72, 0.69, 0, 0.82, 0, 0.2)
const face = group(body, 0, 0.87, 0.29)
face.rotation.x = -0.35
box(face, ink, 0.78, 0.51, 0.23, 0, 0, 0, 0.11)
const glow = new T.MeshBasicMaterial({ color: 0x54faff })
for (const x of [-0.17, 0.17])
  box(face, glow, 0.085, 0.17, 0.035, x, 0.025, 0.12)
box(body, ink, 0.054, 0.25, 0.054, 0, 1.25, 0)
ball(body, red, 0.104, 0, 1.4, 0)
const ring = mesh(
  scene,
  new T.TorusGeometry(0.55, 0.038, 8, 48),
  new T.MeshBasicMaterial({ color: 0xfffa74 }),
)
ring.rotation.x = Math.PI / 2
const defaultTilt = 1, defaultAngle = -0.42
let state,
  rocket,
  quarter = 0,
  overhead = false,
  angle = defaultAngle,
  tilt = defaultTilt,
  action,
  arrows = []
const deckHeight = (h) => (h === 5 ? 0.75 : h)
const pos = (i) => point(i, deckHeight(state.cells[i]))
let frame
function resize() {
  const w = innerWidth,
    h = innerHeight
  const top =
    document.querySelector('header').getBoundingClientRect().bottom + 18
  const bottom =
    (h <= 500
      ? document.querySelector('footer')
      : document.querySelector('#notice')
    ).getBoundingClientRect().top - 14
  frame = { w, h, top, bottom }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.setSize(w, h, false)
}
// Fit the silhouette between the HUD and the controls for every orientation.
function fit() {
  const { w, h, top, bottom } = frame
  const extent = Math.abs(Math.sin(angle)) + Math.abs(Math.cos(angle))
  const depth = 3.3 * extent * Math.sin(tilt)
  const low = -depth - 0.74 * Math.cos(tilt)
  let high = depth
  state.cells.forEach((v, i) => {
    if (!v) return
    const { x, z } = point(i)
    const height = v === 5 ? 2.84 : v + (i === state.robot ? 1.55 : 0)
    high = Math.max(
      high,
      (0.5 * extent - x * Math.sin(angle) - z * Math.cos(angle)) *
        Math.sin(tilt) +
        height * Math.cos(tilt),
    )
  })
  const scale = Math.min(w / 9.25, (bottom - top) / (high - low))
  camera.left = -w / scale / 2
  camera.right = -camera.left
  camera.top = (high + low) / 2 + (top + bottom) / 2 / scale
  camera.bottom = camera.top - h / scale
  camera.updateProjectionMatrix()
}
resize()
addEventListener('resize', resize)
export function rotate(n) {
  if (n) quarter += n
  else overhead = !overhead
  document.querySelector('#top').classList.toggle('active', overhead)
}
export function localDirection(index) {
  return directions[(index - (quarter % 4) + 4) % 4]
}
function project(v) {
  v.project(camera)
  return [((v.x + 1) * innerWidth) / 2, ((1 - v.y) * innerHeight) / 2]
}
const preview = group(scene)
const highlight = new T.MeshBasicMaterial({
  color: 0xffe235,
  transparent: true,
  opacity: 0.76,
  depthWrite: false,
})
function clearArrows() {
  preview.clear()
  for (const { el } of arrows) el.remove()
  arrows = []
}
export function show(s, onTip, focus, history) {
  state = s
  pieces.clear()
  clearArrows()
  state.cells.forEach((h, i) => {
    if (h === 5) rocket = target(i)
    else if (h === 1) {
      const before = history.find((old) => !old.cells[i])
      const [trim, inner] = palette[before.cells[before.robot]]
      const tile = box(pieces, inner, 0.97, 1, 0.97, ...point(i, 0.5).toArray())
      tile.userData.cell = i
      for (const sign of [-1, 1])
        box(tile, trim, 0.12, 0.045, 1.08, 0, 0.49, 0).rotation.y =
          (sign * Math.PI) / 4
    } else if (h) crate(i, h)
  })
  bot.position.copy(pos(s.robot))
  ring.position.copy(bot.position).y += 0.03
  ring.visible = s.cells[s.robot] !== 5
  if (!ring.visible) rocket.visible = false
  for (const d of directions) {
    const tiles = landing(s.cells, s.robot, d)
    if (!tiles) continue
    const el = document.createElement('button')
    el.className = 'arrow' + (focus === d ? ' focus' : '')
    el.title =
      'Tip ' + ['north', 'east', 'south', 'west'][directions.indexOf(d)]
    el.innerHTML =
      '<svg viewBox="0 0 40 40"><path d="M20 3L37 21H27V36H13V21H3Z" fill="currentColor" stroke="currentColor" stroke-linejoin="round"/></svg>'
    el.onpointerenter = el.onfocus = () => {
      preview.clear()
      for (const i of tiles)
        box(preview, highlight, 0.86, 0.04, 0.86, ...point(i, 0.045).toArray())
    }
    el.onpointerleave = el.onblur = () => preview.clear()
    el.onclick = () => onTip(d)
    document.body.append(el)
    arrows.push({ d, el })
  }
}
export function launch() {
  bot.visible = false
  rocket.visible = true
  const start = performance.now()
  return new Promise((resolve) => {
    action = (now) => {
      const t = Math.max(0, (now - start) / 1250)
      flight = t
      rocket.position.y = hover + ascent(t)
      if (t >= 1) {
        action = null
        flight = 0
        rocket.visible = false
        bot.visible = true
        resolve()
      }
    }
  })
}
export function animate(path, d) {
  clearArrows()
  ring.visible = false
  const points = [bot.position.clone(), ...path.map(pos)]
  let pivot, axis
  if (d) {
    const from = state.robot
    const delta = point(from + d).sub(point(from))
    axis = vector(delta.z, 0, -delta.x)
    const piece = pieces.children.find((p) => p.userData.cell === from)
    pivot = group(pieces, ...point(from).addScaledVector(delta, 0.5).toArray())
    pivot.attach(piece)
    points.push(point(from + d * state.cells[from], 1))
  }
  return new Promise((resolve) => {
    const start = performance.now(),
      duration = d ? 540 : 180 * (points.length - 1)
    action = (now) => {
      const t = T.MathUtils.clamp((now - start) / duration, 0, 1)
      if (d) pivot.setRotationFromAxisAngle(axis, (t * t * Math.PI) / 2)
      const f = t * (points.length - 1),
        i = Math.min(Math.floor(f), points.length - 2)
      bot.position.lerpVectors(points[i], points[i + 1], f - i)
      bot.position.y += Math.sin(Math.PI * (f - i)) * (d ? 1.15 : 0.45)
      if (t === 1) {
        action = null
        resolve()
      }
    }
  })
}
const ray = new T.Raycaster()
export function pick(e) {
  ray.setFromCamera(
    {
      x: (e.clientX / innerWidth) * 2 - 1,
      y: 1 - (e.clientY / innerHeight) * 2,
    },
    camera,
  )
  let obj = ray.intersectObjects(pieces.children, true)[0]?.object
  while (obj && obj.userData.cell === undefined) obj = obj.parent
  return obj?.userData.cell
}
canvas.onpointermove = (e) => {
  canvas.style.cursor = reach(state).has(pick(e)) ? 'pointer' : 'default'
}
renderer.setAnimationLoop((now) => {
  const targetAngle = (quarter * Math.PI) / 2 + (overhead ? 0 : defaultAngle)
  angle += (targetAngle - angle) * 0.14
  action?.(now)
  tilt += ((flight ? 0.57 : overhead ? Math.PI / 2 : defaultTilt) - tilt) * 0.14
  if (!state) return
  fit()
  const center = vector(0, flight ? Math.min(3, ascent(flight) * 0.68) : 0, 0)
  camera.position
    .setFromSphericalCoords(20, Math.PI / 2 - tilt, angle)
    .add(center)
  // Keep the chosen heading even when looking straight down.
  camera.rotation.set(-tilt, angle, 0, 'YXZ')
  camera.updateMatrixWorld()
  body.rotation.y = angle + 0.13 * Math.sin(now * 0.002)
  body.rotation.order = 'YXZ'
  body.rotation.x = overhead ? -0.65 : 0
  body.position.y = 0.045 + 0.045 * Math.sin(now * 0.005)
  if (rocket) {
    rocket.rotation.y = angle
    if (!flight) rocket.position.y = hover + 0.065 * Math.sin(now * 0.004)
    exhaust(now)
  }
  for (const { d, el } of arrows) {
    const origin = pos(state.robot)
    const delta = point(state.robot + d).sub(point(state.robot))
    const [a, b] = project(origin.clone())
    const [x, y] = project(
      origin.addScaledVector(delta, 1.54 + 0.05 * Math.sin(now * 0.005)),
    )
    el.style.transform =
      'translate(-50%,-50%) translate(' +
      x +
      'px,' +
      y +
      'px) rotate(' +
      Math.atan2(x - a, b - y) +
      'rad)'
  }
  renderer.render(scene, camera)
})
new ResizeObserver(resize).observe(document.querySelector('#notice'))
