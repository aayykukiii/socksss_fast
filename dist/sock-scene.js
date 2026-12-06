import * as THREE from './vendor/three.module.min.js'

const TAU = Math.PI * 2
const ANGLES = 192
const WALL = .064
const entrancePalette = { yarn: '#606559', stripe: '#a5b777', rim: '#bbff38' }

const profile = [
  [0, 1.15, .37, .29],
  [.025, .97, .381, .256],
  [.056, .79, .37, .22],
  [.073, .59, .332, .168],
  [.068, .36, .302, .13],
  [.027, .10, .291, .124],
  [-.048, -.15, .323, .149],
  [-.062, -.37, .354, .171],
  [.014, -.57, .341, .15],
  [.165, -.75, .307, .14],
  [.339, -.91, .278, .147],
  [.497, -1.09, .246, .15],
  [.548, -1.24, .168, .117],
  [.56, -1.36, .002, .002]
]
const spine = new THREE.CatmullRomCurve3(
  profile.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'catmullrom'
)
const smooth = (from, to, value) => THREE.MathUtils.smoothstep(value, from, to)
const blend = THREE.MathUtils.lerp

function radiusAt(t, axis) {
  const position = t * (profile.length - 1)
  const index = Math.min(Math.floor(position), profile.length - 2)
  const fraction = position - index
  const previous = profile[Math.max(0, index - 1)][axis]
  const start = profile[index][axis]
  const end = profile[index + 1][axis]
  const next = profile[Math.min(index + 2, profile.length - 1)][axis]
  if (index === profile.length - 2) {
    return end + (start - end) * Math.sqrt(1 - fraction * fraction)
  }
  return Math.max(.002, blend(start, end, fraction) +
    .5 * fraction * (1 - fraction) *
    ((1 - fraction) * (end - previous - 2 * (end - start)) +
      fraction * (2 * (end - start) - next + start)))
}

function createSockGeometry() {
  const rings = []
  const positions = []
  const yarnWeights = []
  const uvs = []
  const indices = []

  for (let i = 0; i <= 44; i++) {
    const t = .32 * (1 - i / 44)
    rings.push({ t, offset: -WALL, rise: 0, cavity: true, closing: 1 - smooth(.272, .32, t) })
  }
  const cavityIndexCount = (rings.length - 1) * ANGLES * 6
  for (let i = 1; i <= 10; i++) {
    const angle = Math.PI * (1 - i / 10)
    rings.push({ t: 0, offset: .5 * WALL * (Math.cos(angle) - 1),
      rise: .046 * Math.sin(angle), cavity: false, closing: 1 })
  }
  const cuffRow = rings.length - 1
  for (let i = 1; i <= 158; i++) {
    rings.push({ t: i / 158, offset: 0, rise: 0, cavity: false, closing: 1 })
  }

  rings.forEach(({ t, offset, rise, cavity, closing }, row) => {
    const center = spine.getPoint(t)
    // Average the tangent across the bend so adjacent rings do not cross at the heel.
    const down = spine.getPoint(Math.min(1, t + .10))
      .sub(spine.getPoint(Math.max(0, t - .10))).normalize()
    const radial = new THREE.Vector3(-down.y, down.x, 0)
    const rib = (1 - smooth(.125, .216, t)) * (cavity ? .36 : 1)
    const stripe = smooth(.092, .101, t) * (1 - smooth(.113, .124, t))
    const heel = smooth(.397, .44, t) * (1 - smooth(.53, .60, t))
    const toe = smooth(.855, .911, t)
    const tension = (1 - smooth(.012, .24, t)) * closing
    const looseFabric = smooth(.12, .28, t) * (1 - smooth(.86, .99, t))
    const width = (radiusAt(t, 2) + offset) * closing
    const depth = (radiusAt(t, 3) + offset) * closing

    for (let col = 0; col <= ANGLES; col++) {
      const u = col / ANGLES
      const theta = u * TAU
      const side = Math.cos(theta)
      const liftedEdge = .5 - .5 * side
      const cuffLift = tension * (.27 * liftedEdge ** 3 - .08 * (1 - liftedEdge))
      const cuffPinch = 1 - tension * .34 * liftedEdge ** 2
      const folds = looseFabric * (.024 * Math.sin(theta * 5 + t * 11) +
        .017 * Math.sin(theta * 3 - t * 16) + .016 * heel * Math.cos(t * 41 + theta * 2))
      const seamDistance = (t - .92 - side * .014) / .012
      const toeSeam = .008 * Math.exp(-(seamDistance ** 2))
      const knit = (.009 * Math.cos(theta * 48) * rib +
        .0011 * Math.sin(theta * 84 + t * 61) * (1 - rib)) * (1 - smooth(.95, 1, t))
      const thickness = (knit + toeSeam + folds) * closing
      positions.push(
        center.x + radial.x * (width + thickness) * side,
        center.y + rise + cuffLift + radial.y * (width + thickness) * side +
          .029 * looseFabric * closing * Math.sin(theta * 2 + t * 15),
        (depth + thickness) * Math.sin(theta) * cuffPinch
      )
      const mottling = 1 + .036 * Math.sin(theta * 12 + t * 29) +
        .027 * Math.sin(theta * 7 - t * 44)
      const reinforced = Math.max(toe, heel * smooth(.15, .88, -side))
      yarnWeights.push(cavity ? 0 : mottling * (1 + .1 * rib) * (1 - .31 * reinforced), stripe)
      uvs.push(u, t + (cavity ? .09 : 0) + rise * .44)

      if (row < rings.length - 1 && col < ANGLES) {
        const a = row * (ANGLES + 1) + col
        const b = a + ANGLES + 1
        indices.push(a, a + 1, b, b, a + 1, b + 1)
      }
    }
  })

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(positions.length), 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.addGroup(0, cavityIndexCount, 1)
  geometry.addGroup(cavityIndexCount, indices.length - cavityIndexCount, 0)
  computeSockNormals(geometry, rings.length)
  addClothMorphs(geometry, rings)
  const grip = new THREE.Vector3().fromBufferAttribute(
    geometry.getAttribute('position'), cuffRow * (ANGLES + 1) + ANGLES / 2
  )
  return { geometry, yarnWeights, grip }
}

function computeSockNormals(geometry, ringCount) {
  geometry.computeVertexNormals()

  // The texture seam duplicates each ring's first point, so join its shading too.
  const normals = geometry.getAttribute('normal')
  const from = new THREE.Vector3()
  const to = new THREE.Vector3()
  for (let row = 0; row < ringCount; row++) {
    const first = row * (ANGLES + 1)
    const last = first + ANGLES
    from.fromBufferAttribute(normals, first)
    to.fromBufferAttribute(normals, last)
    from.add(to).normalize()
    normals.setXYZ(first, from.x, from.y, from.z)
    normals.setXYZ(last, from.x, from.y, from.z)
  }
}

function addClothMorphs(geometry, rings) {
  const rest = geometry.getAttribute('position')
  const lowerCuff = spine.getPoint(.24)
  const bend = new THREE.Matrix4()
  const point = new THREE.Vector3()
  const targets = [
    { axis: new THREE.Vector3(1, 0, 0), angle: .28 },
    { axis: new THREE.Vector3(0, 0, 1), angle: .25 }
  ]
  geometry.morphAttributes.position = []
  geometry.morphAttributes.normal = []

  // The cuff holds its shape while the rest of the cloth bends below it.
  for (const { axis, angle } of targets) {
    const shape = new THREE.BufferGeometry()
    const positions = rest.clone()
    rings.forEach(({ t }, row) => {
      if (t <= .24) return
      bend.makeRotationAxis(axis, angle * smooth(.24, .96, t))
      const first = row * (ANGLES + 1)
      for (let i = first; i <= first + ANGLES; i++) {
        point.fromBufferAttribute(rest, i).sub(lowerCuff).applyMatrix4(bend).add(lowerCuff)
        positions.setXYZ(i, point.x, point.y, point.z)
      }
    })
    shape.setAttribute('position', positions)
    shape.setIndex(geometry.index)
    computeSockNormals(shape, rings.length)
    geometry.morphAttributes.position.push(positions)
    geometry.morphAttributes.normal.push(shape.getAttribute('normal'))
  }
}

function stepSpring(spring, target, dt, stiffness, damping) {
  spring.speed += ((target - spring.offset) * stiffness - spring.speed * damping) * dt
  spring.offset += spring.speed * dt
}

function yarnTexture(bump, anisotropy) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas texture unavailable')
  ctx.fillStyle = bump ? '#393939' : '#9c9d96'
  ctx.fillRect(0, 0, 512, 512)
  ctx.lineCap = 'round'
  const columns = 16
  const rows = 16
  const spacing = 512 / columns
  const height = 512 / rows

  for (let row = -1; row <= rows; row++) {
    for (let col = -1; col <= columns; col++) {
      const x = (col + .5) * spacing
      const y = row * height
      const variation = Math.sin((row % rows) * TAU / rows * 7 + (col % columns) * TAU / columns * 5)
      for (const side of [-1, 1]) {
        const thread = (shift, weight, color) => {
          ctx.strokeStyle = color
          ctx.lineWidth = weight
          ctx.beginPath()
          ctx.moveTo(x + side * 2 + shift, y + height * .98)
          ctx.bezierCurveTo(x + side * 16 + shift, y + height * .78,
            x + side * 14 + shift, y + height * .43,
            x + side * 7 + shift, y + height * .07)
          ctx.stroke()
        }
        const light = Math.round((bump ? 166 : 207) + variation * 16)
        thread(1.3, 13, bump ? '#545454' : '#75776e')
        thread(0, 9, 'rgb(' + light + ',' + light + ',' + (light - 2) + ')')
        thread(-2, 1.3, bump ? '#e5e5e5' : '#e1e2dd')
        thread(2.6, .9, bump ? '#747474' : '#b5b6b1')
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(4.5, 5)
  texture.anisotropy = anisotropy
  if (!bump) texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

export function createSockScene(canvas, {
  hotspot, curtain, palette = entrancePalette,
  reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
} = {}) {
  const studio = !hotspot
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.setClearColor(0x000000, 0)
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.8))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.35

  const world = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(33, 1, .035, 40)
  const orbit = new THREE.Group()
  const display = new THREE.Group()
  const opening = spine.getPoint(0)
  opening.y += .05
  const hangingAngle = -.24
  const target = new THREE.Vector3()
  const view = new THREE.Vector3(.16, .365, .92).normalize()
  const projected = new THREE.Vector3()
  const widthLimit = 2.9
  let size = { width: 0, height: 0 }
  let yaw = -.24
  let pitch = .19
  let drag
  let frame = 0
  let previousFrameTime
  let swayPhase = 0
  const sway = { offset: 0, speed: 0 }
  const flex = { offset: 0, speed: 0 }
  let inView = true
  let diving = false
  let stopped = false
  const listeners = new AbortController()

  function fillLight(color, intensity, x, y, z) {
    const light = new THREE.DirectionalLight(color, intensity)
    light.position.set(x, y, z)
    world.add(light)
    return light
  }
  world.add(studio
    ? new THREE.HemisphereLight('#f2efdf', '#484745', 1.2)
    : new THREE.HemisphereLight('#e1f9da', '#293622', .92))
  fillLight(studio ? '#fff7eb' : '#e2efd5', studio ? 2.4 : 1.85, -3.1, 3.7, 4.5)
  const rimLight = fillLight(palette.rim, studio ? 3.3 : 4.75, 2.2, 2, -3.2)
  const sideLight = fillLight(studio ? palette.rim : '#a4d362', 1.1, -3.6, .2, -1)
  fillLight('#cad9ce', .26, 3, -1.2, 3)

  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  const map = yarnTexture(false, anisotropy)
  const bumpMap = yarnTexture(true, anisotropy)
  const material = new THREE.MeshPhysicalMaterial({
    vertexColors: true, map, bumpMap, bumpScale: .012, roughness: .82,
    specularIntensity: .38, sheen: .68, sheenRoughness: .72
  })
  const { geometry, yarnWeights, grip } = createSockGeometry()
  const cavityMaterial = new THREE.MeshBasicMaterial({
    color: 0x000000, side: THREE.DoubleSide, toneMapped: false
  })
  const sock = new THREE.Mesh(geometry, [material, cavityMaterial])
  // Pin the raised edge of the cuff so the rest of the garment can swing below it.
  sock.position.copy(grip).negate()
  display.rotation.z = hangingAngle
  display.add(sock)
  orbit.position.set(-.12, 1.39, 0)
  orbit.rotation.set(pitch, yaw, 0, 'YXZ')
  orbit.add(display)
  world.add(orbit)

  function homeCamera() {
    const vertical = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    const distance = Math.max(studio ? 6.45 : 7.25, widthLimit / (2 * vertical * camera.aspect))
    camera.position.copy(view).multiplyScalar(distance)
    camera.lookAt(target)
    camera.updateMatrixWorld()
  }

  function resize() {
    const { width, height } = canvas.getBoundingClientRect()
    if (!width || !height || (width === size.width && height === size.height)) return
    size = { width, height }
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    renderer.setSize(width, height, false)
    if (!diving) homeCamera()
    render()
  }

  function render() {
    renderer.render(world, camera)
    if (diving || !hotspot || !size.width) return
    sock.localToWorld(projected.copy(opening)).project(camera)
    const x = THREE.MathUtils.clamp((projected.x + 1) * size.width / 2, 25, size.width - 25)
    const y = THREE.MathUtils.clamp((1 - projected.y) * size.height / 2, 25, size.height - 25)
    hotspot.style.setProperty('--pin-x', x + 'px')
    hotspot.style.setProperty('--pin-y', y + 'px')
    hotspot.dataset.side = x > size.width - 145 ? 'left' : 'right'
  }

  function tintModel({ yarn, stripe, rim }) {
    const base = new THREE.Color(yarn)
    const band = new THREE.Color(stripe)
    const shade = new THREE.Color()
    const colors = geometry.getAttribute('color')
    for (let i = 0; i < colors.count; i++) {
      const lightness = yarnWeights[i * 2]
      shade.copy(base).lerp(band, yarnWeights[i * 2 + 1]).multiplyScalar(lightness)
      colors.setXYZ(i, shade.r, shade.g, shade.b)
    }
    colors.needsUpdate = true
    material.sheenColor.copy(base).lerp(new THREE.Color('#dad7c9'), .53)
    rimLight.color.set(rim)
    if (studio) sideLight.color.set(rim)
  }

  function setPalette(nextPalette) {
    tintModel(nextPalette)
    render()
  }

  function canAnimate() {
    return inView && !document.hidden && !diving && !stopped
  }

  function animateSock(now) {
    frame = 0
    if (!canAnimate()) return
    const dt = THREE.MathUtils.clamp((now - (previousFrameTime ?? now - 1000 / 60)) / 1000, 1 / 240, 1 / 30)
    previousFrameTime = now
    const still = reducedMotion.matches
    const ease = still ? 1 : 1 - .72 ** (dt * 60)
    const previousYaw = orbit.rotation.y
    const previousPitch = orbit.rotation.x
    orbit.rotation.y = blend(orbit.rotation.y, yaw, ease)
    orbit.rotation.x = blend(orbit.rotation.x, pitch, ease)

    if (still) {
      swayPhase = sway.offset = sway.speed = flex.offset = flex.speed = 0
    } else {
      swayPhase = (swayPhase + dt * 1.56) % (TAU * 4)
      const turnSpeed = (orbit.rotation.y - previousYaw) / dt
      const tiltSpeed = (orbit.rotation.x - previousPitch) / dt
      const swayTarget = THREE.MathUtils.clamp(-turnSpeed * .18, -.95, .95)
      const flexTarget = THREE.MathUtils.clamp(tiltSpeed * .32 + turnSpeed * .10, -.9, .9)
      stepSpring(sway, swayTarget, dt, 96, 6.3)
      stepSpring(flex, flexTarget, dt, 125, 7.2)
    }

    const swing = Math.sin(swayPhase)
    display.rotation.z = hangingAngle + .046 * swing + .041 * flex.offset
    display.rotation.x = .03 * Math.sin(swayPhase * .75) + .043 * sway.offset
    sock.morphTargetInfluences[0] = sway.offset + .076 * Math.sin(swayPhase * 2)
    sock.morphTargetInfluences[1] = flex.offset + .10 * swing
    rimLight.position.x = 2.2 + .55 * Math.sin(swayPhase * .5)
    render()
    if (!still) frame = requestAnimationFrame(animateSock)
  }

  function queueAnimation() {
    if (frame || !canAnimate()) return
    previousFrameTime = undefined
    frame = requestAnimationFrame(animateSock)
  }

  function syncVisibility() {
    if (diving || stopped) return
    if (canAnimate()) {
      queueAnimation()
    } else {
      cancelAnimationFrame(frame)
      frame = 0
    }
  }

  function startDrag(event) {
    if (diving || drag || event.button !== 0) return
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY }
    canvas.setPointerCapture(event.pointerId)
  }

  function moveDrag(event) {
    if (diving || drag?.id !== event.pointerId) return
    yaw += (event.clientX - drag.x) * .012
    pitch = THREE.MathUtils.clamp(pitch + (event.clientY - drag.y) * .008, -.29, .65)
    drag.x = event.clientX
    drag.y = event.clientY
    queueAnimation()
  }

  function endDrag(event) {
    if (drag?.id === event.pointerId) drag = undefined
  }

  function rotateWithKeys(event) {
    if (diving) return
    const offsets = { ArrowLeft: [-.25, 0], ArrowRight: [.25, 0],
      ArrowUp: [0, -.13], ArrowDown: [0, .13] }
    const offset = offsets[event.key]
    if (!offset) return
    event.preventDefault()
    rotate(offset[0], offset[1])
  }

  function rotate(horizontal, vertical = 0) {
    if (stopped || diving) return
    yaw += horizontal
    pitch = THREE.MathUtils.clamp(pitch + vertical, -.29, .65)
    queueAnimation()
  }

  const options = { signal: listeners.signal }
  canvas.addEventListener('pointerdown', startDrag, options)
  canvas.addEventListener('pointermove', moveDrag, options)
  canvas.addEventListener('lostpointercapture', endDrag, options)
  canvas.addEventListener('keydown', rotateWithKeys, options)
  document.addEventListener('visibilitychange', syncVisibility, options)
  reducedMotion.addEventListener('change', queueAnimation, options)
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  const visibilityObserver = 'IntersectionObserver' in window
    ? new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      syncVisibility()
    })
    : null
  visibilityObserver?.observe(canvas)
  tintModel(palette)
  resize()
  if (!reducedMotion.matches) queueAnimation()

  function dive() {
    diving = true
    cancelAnimationFrame(frame)
    const start = camera.position.clone()
    const mouth = sock.localToWorld(opening.clone())
    const mouthAxis = sock.localToWorld(opening.clone().add(new THREE.Vector3(0, 1, 0)))
      .sub(mouth).normalize()
    const approach = mouth.clone().addScaledVector(mouthAxis, 1.18)
    const inside = mouth.clone().addScaledVector(mouthAxis, -.70)
    const look = new THREE.Vector3()
    const up = new THREE.Vector3(0, 1, 0)
    const portalUp = new THREE.Vector3(0, 0, -1)
    const startedAt = performance.now()

    return new Promise((resolve, reject) => {
      function animate(now) {
        const elapsed = Math.min(1, (now - startedAt) / 1450)
        if (elapsed < .69) {
          const align = smooth(0, .69, elapsed)
          camera.position.lerpVectors(start, approach, align)
          look.lerpVectors(target, mouth, align)
        } else {
          const descent = (elapsed - .69) / .31
          camera.position.lerpVectors(approach, inside, descent * descent)
          look.copy(mouth).addScaledVector(mouthAxis, -.90 * descent)
        }
        camera.up.lerpVectors(up, portalUp, smooth(.30, .69, elapsed)).normalize()
        camera.lookAt(look)
        curtain.style.setProperty('--darkness', smooth(.73, .91, elapsed))
        try {
          render()
        } catch (error) {
          reject(error)
          return
        }
        if (elapsed < 1) frame = requestAnimationFrame(animate)
        else resolve()
      }
      frame = requestAnimationFrame(animate)
    })
  }

  function dispose() {
    stopped = true
    cancelAnimationFrame(frame)
    observer.disconnect()
    visibilityObserver?.disconnect()
    listeners.abort()
    material.dispose()
    cavityMaterial.dispose()
    geometry.dispose()
    map.dispose()
    bumpMap.dispose()
    renderer.dispose()
  }

  return { dive, dispose, rotate, setPalette }
}
