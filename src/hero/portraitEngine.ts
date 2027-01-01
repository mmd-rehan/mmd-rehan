// ===== LIVING PORTRAIT =====
// A photo-like head on a soft sheet. Every expression, gaze and blink is a separately generated
// picture of the same face; the code only decides which one to show and makes the skin move.
//
// Ported from the spec's engine. The logic and its hard rules are unchanged:
// - only ONE picture is ever on screen, and a change is a crossfade of 70 ms at most;
// - the sheet never folds: every frame each row and column is forced back into order (untangle);
// - physics runs at a fixed 1/240 s step whatever the frame rate;
// - idle acts start only after 30 to 45 s with no input, and any input ends them.
// What changed: local pictures instead of the image proxy, the gaze map fix (nw is 'upleft'),
// the face map measured on Rehan's face, and a dispose function that undoes everything so
// React StrictMode and HMR can start and stop it freely. Browser only: call it from an effect.

import { GAZE_CENTRE, HEAD_CENTRE, SPOT, zoneAt, type Zone } from './faceMap'
import { createWaterBubble, type BubbleWords, type WaterBubble } from './waterBubble'

/** The 60 pictures in public/portrait/{640,1024}/<name>.webp. */
export const PICTURES = [
  'left', 'closed', 'shock', 'tongue', 'right', 'downleft', 'upright', 'up', 'downright', 'down',
  'half', 'cross', 'angry', 'scrunch', 'winkr', 'winkl', 'raised', 'puff', 'laugh', 'yawn', 'grin',
  'kiss', 'cry', 'smug', 'scared', 'fish', 'blue', 'dizzy', 'blonde', 'pink', 'wind', 'sse', 'nnw',
  'ese', 'ene', 'wnw', 'ssw', 'wsw', 'ouch', 'deadpan', 'yawn1', 'yawn2', 'whistle1', 'nne', 'yawn4',
  'sneeze1', 'gum1', 'gum2', 'whistle2', 'sneeze2', 'gum3', 'gumpop', 'hearts', 'stars', 'snore',
  'shy', 'sick', 'rest', 'upleft', 'blow',
] as const

export const pictureUrl = (name: string, width: 640 | 1024) => `/portrait/${width}/${name}.webp`

/** What the bubble says to someone who has not been here before. */
const HELLO: BubbleWords = { big: ['TAP', 'MY NOSE'], small: 'I dare you' }

/** A first visit is one where the cookie notice has never been answered (public/cookie-notice.js). */
function firstVisit() {
  try { return localStorage.getItem('mmd-rehan.cookies') !== 'ok' && !sessionStorage.getItem('mmd-rehan.hello') } catch { return true }
}

export interface PortraitElements {
  wrap: HTMLElement
  canvas: HTMLCanvasElement
  fallback: HTMLImageElement
  fly: SVGSVGElement
  hand: SVGSVGElement
}

type Vec = [number, number]
type Extra = { jolt?: [number, number, number, number, number?]; lean?: Vec; call?: (now: number) => void; wake?: number }
type Step = [string, number, number, Extra?]

// sixteen gaze directions plus half and closed lids: each is a whole picture, swapped like any other face
const RING = ['e', 'ene', 'ne', 'nne', 'n', 'nnw', 'nw', 'wnw', 'w', 'wsw', 'sw', 'ssw', 's', 'sse', 'se', 'ese']
const EYEFILE: Record<string, string> = {
  e: 'right', ene: 'ene', ne: 'upright', nne: 'nne', n: 'up', nnw: 'nnw', nw: 'upleft', wnw: 'wnw',
  w: 'left', wsw: 'wsw', sw: 'downleft', ssw: 'ssw', s: 'down', sse: 'sse', se: 'downright', ese: 'ese',
  half: 'half', closed: 'closed',
}
/** ms between opening his eyes and pursing his lips on a first visit */
const WAKE = 450
const HAIRS = ['pink', 'blue', 'blonde']

const OVER = 1.7, N = 72, M = N + 1, SPAN = OVER / N, ORIGIN = 0.5 - OVER / 2
const WOBBLE = 2.3 * 2 * Math.PI, REACH = 0.085 / SPAN, C = REACH * WOBBLE, GAMMA = 2 * 0.14 * WOBBLE, NU = 0.2 * C

const VS = `attribute vec2 a, d; attribute float s; varying vec2 vUv; varying float vS;
  uniform vec2 lean; uniform float overS;
  void main(){ vUv = a; vS = s; vec2 p = a + d + lean; gl_Position = vec4(vec2(p.x-.5, .5-p.y)*2./overS, 0., 1.); }`
const FS = `precision highp float; varying vec2 vUv; varying float vS;
  uniform sampler2D faceA, faceB;
  uniform float fade;
  void main(){
    if(vUv.x<0.||vUv.y<0.||vUv.x>1.||vUv.y>1.){ gl_FragColor = vec4(0.); return; }
    vec4 c = mix(texture2D(faceA,vUv), texture2D(faceB,vUv), fade);
    if(c.a<.004){ gl_FragColor = vec4(0.); return; }
    gl_FragColor = vec4(c.rgb*vS, c.a);
  }`

/** Starts the portrait. Returns a function that stops it and releases everything it made. */
export function startLivingPortrait(els: PortraitElements): () => void {
  const { wrap, canvas, fallback, fly, hand } = els
  const SHEETW: 640 | 1024 = innerWidth < 760 ? 640 : 1024
  const url = (name: string) => pictureUrl(name, SHEETW)

  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true })
  if (!gl) return () => {}
  const first = firstVisit() && !(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

  // everything to undo on dispose
  let disposed = false, raf = 0
  const undo: Array<() => void> = []
  const timers = new Set<number>()
  const on = <K extends string>(target: EventTarget, type: K, fn: (e: never) => void, opts?: AddEventListenerOptions) => {
    target.addEventListener(type, fn as EventListener, opts)
    undo.push(() => target.removeEventListener(type, fn as EventListener, opts))
  }
  const later = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => { timers.delete(id); if (!disposed) fn() }, ms)
    timers.add(id)
  }

  const sh = (t: number, s: string) => {
    const o = gl.createShader(t)!
    gl.shaderSource(o, s); gl.compileShader(o)
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o))
    return o
  }
  const vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS)
  const pr = gl.createProgram()!
  gl.attachShader(pr, vs); gl.attachShader(pr, fs)
  gl.linkProgram(pr); gl.useProgram(pr)
  const U = {
    over: gl.getUniformLocation(pr, 'overS'), lean: gl.getUniformLocation(pr, 'lean'),
    faceA: gl.getUniformLocation(pr, 'faceA'), faceB: gl.getUniformLocation(pr, 'faceB'), fade: gl.getUniformLocation(pr, 'fade'),
  }
  gl.uniform1f(U.over, OVER)
  gl.uniform1i(U.faceA, 0); gl.uniform1i(U.faceB, 1)

  // ---- the sheet: a damped wave equation on the displacement of each node ----
  const count = M * M, ux = new Float32Array(count), uy = new Float32Array(count), vx = new Float32Array(count), vy = new Float32Array(count)
  const rest = new Float32Array(count * 2), dyn = new Float32Array(count * 3)
  const sx = new Float32Array(count), sy = new Float32Array(count)
  for (let j = 0, k = 0; j < M; j++) for (let i = 0; i < M; i++) { rest[k++] = ORIGIN + i * SPAN; rest[k++] = ORIGIN + j * SPAN }
  const idx = new Uint16Array(N * N * 6)
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const a = j * M + i, b = a + 1, c = a + M, d = c + 1
    idx[k++] = a; idx[k++] = c; idx[k++] = b; idx[k++] = b; idx[k++] = c; idx[k++] = d
  }
  const restBuf = gl.createBuffer(), dynBuf = gl.createBuffer(), idxBuf = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, restBuf); gl.bufferData(gl.ARRAY_BUFFER, rest, gl.STATIC_DRAW)
  const aa = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(aa); gl.vertexAttribPointer(aa, 2, gl.FLOAT, false, 0, 0)
  gl.bindBuffer(gl.ARRAY_BUFFER, dynBuf); gl.bufferData(gl.ARRAY_BUFFER, dyn, gl.DYNAMIC_DRAW)
  const ad = gl.getAttribLocation(pr, 'd'), as = gl.getAttribLocation(pr, 's')
  gl.enableVertexAttribArray(ad); gl.vertexAttribPointer(ad, 2, gl.FLOAT, false, 12, 0)
  gl.enableVertexAttribArray(as); gl.vertexAttribPointer(as, 1, gl.FLOAT, false, 12, 8)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW)
  // the bubble draws with its own program, so the sheet takes the canvas back afterwards
  function sheetAgain() {
    gl!.useProgram(pr)
    gl!.bindBuffer(gl!.ARRAY_BUFFER, restBuf); gl!.enableVertexAttribArray(aa); gl!.vertexAttribPointer(aa, 2, gl!.FLOAT, false, 0, 0)
    gl!.bindBuffer(gl!.ARRAY_BUFFER, dynBuf)
    gl!.enableVertexAttribArray(ad); gl!.vertexAttribPointer(ad, 2, gl!.FLOAT, false, 12, 0)
    gl!.enableVertexAttribArray(as); gl!.vertexAttribPointer(as, 1, gl!.FLOAT, false, 12, 8)
  }
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0)

  // The outer edge of the sheet is pinned. Nothing in step() slows an edge node down or pulls it
  // back, so even a faint shove there would slide it for ever and drag the whole face with it.
  const pinned = (k: number) => k < M || k >= count - M || k % M === 0 || k % M === N

  // a handful of skin: nodes near the point follow the hand, fully at the centre
  type Brush = { u: number; v: number; list: Array<[number, number, number, number]>; px: number; py: number }
  let brush: Brush | null = null
  function takeHold(u: number, v: number, radius = 0.22) {
    const list: Brush['list'] = []
    for (let k = 0; k < count; k++) {
      if (pinned(k)) continue
      const dx = rest[k * 2] + ux[k] - u, dy = rest[k * 2 + 1] + uy[k] - v, w = Math.exp(-(dx * dx + dy * dy) / (radius * radius))
      if (w > 0.02) list.push([k, w, ux[k], uy[k]])
    }
    brush = { u, v, list, px: 0, py: 0 }
  }
  // The sheet must never fold over itself: overlapping triangles draw as a comb of cuts.
  // Every frame, whatever the physics did, each row and column is forced back into order
  // with a minimum gap between neighbours, so the picture can squash but never cross.
  const GAP = SPAN * 0.34, lineA = new Float32Array(M), lineB = new Float32Array(M), lineP = new Float32Array(M)
  function order(start: number, stride: number, field: Float32Array, base: Float32Array) {
    for (let i = 0; i < M; i++) { const k = start + i * stride; lineP[i] = base[k] + field[k] }
    lineA[0] = lineP[0]; for (let i = 1; i < M; i++) lineA[i] = Math.max(lineP[i], lineA[i - 1] + GAP)
    lineB[N] = lineP[N]; for (let i = N - 1; i >= 0; i--) lineB[i] = Math.min(lineP[i], lineB[i + 1] - GAP)
    for (let i = 0; i < M; i++) { const k = start + i * stride; field[k] = (lineA[i] + lineB[i]) / 2 - base[k] }
  }
  const restX = new Float32Array(count), restY = new Float32Array(count)
  for (let k = 0; k < count; k++) { restX[k] = rest[k * 2]; restY[k] = rest[k * 2 + 1] }
  function untangle() {
    for (let pass = 0; pass < 2; pass++) {
      for (let j = 0; j < M; j++) order(j * M, 1, sx, restX)
      for (let i = 0; i < M; i++) order(i, M, sy, restY)
    }
  }

  const H = 1 / 240
  let simLeft = 0
  function step(dt: number) {
    const c2 = C * C, wo2 = WOBBLE * WOBBLE
    for (let j = 1; j < N; j++) for (let i = 1; i < N; i++) {
      const k = j * M + i, l = k - 1, r = k + 1, t = k - M, b = k + M
      const lx = ux[l] + ux[r] + ux[t] + ux[b] - 4 * ux[k], ly = uy[l] + uy[r] + uy[t] + uy[b] - 4 * uy[k]
      const lvx = vx[l] + vx[r] + vx[t] + vx[b] - 4 * vx[k], lvy = vy[l] + vy[r] + vy[t] + vy[b] - 4 * vy[k]
      vx[k] += (c2 * lx - wo2 * ux[k] - GAMMA * vx[k] + NU * lvx) * dt
      vy[k] += (c2 * ly - wo2 * uy[k] - GAMMA * vy[k] + NU * lvy) * dt
    }
    if (brush) for (const [k, w, u0, v0] of brush.list) {
      const K = 3000 * w, D = 90 * w
      vx[k] += ((u0 + brush.px * w - ux[k]) * K - vx[k] * D) * dt
      vy[k] += ((v0 + brush.py * w - uy[k]) * K - vy[k] * D) * dt
    }
    for (let k = 0; k < count; k++) { ux[k] += vx[k] * dt; uy[k] += vy[k] * dt }
  }
  // a shove from nowhere: sneezes, jolts, a fly landing
  function poke(u: number, v: number, dx: number, dy: number, radius = 0.09) {
    for (let k = 0; k < count; k++) {
      if (pinned(k)) continue
      const ax = rest[k * 2] - u, ay = rest[k * 2 + 1] - v, w = Math.exp(-(ax * ax + ay * ay) / (radius * radius))
      vx[k] += dx * w; vy[k] += dy * w
    }
  }

  // ---- pictures ----
  const tex: Record<string, WebGLTexture> = {}
  const pending = new Set<HTMLImageElement>()
  const param = () => {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  }
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
  const load = (name: string) => new Promise<HTMLImageElement | null>(res => {
    const i = new Image()
    pending.add(i)
    i.decoding = 'async'
    i.onload = () => { pending.delete(i); res(disposed ? null : i) }
    i.onerror = () => { pending.delete(i); res(null) }
    i.src = url(name)
  })
  function upload(name: string, img: HTMLImageElement) {
    if (disposed) return
    const t = gl!.createTexture()!
    gl!.activeTexture(gl!.TEXTURE5); gl!.bindTexture(gl!.TEXTURE_2D, t)
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, img); param()
    tex[name] = t
  }

  let alphaMap: Uint8ClampedArray | null = null
  function hitMap(img: HTMLImageElement) {
    const a = document.createElement('canvas'); a.width = a.height = 128
    const ac = a.getContext('2d', { willReadFrequently: true })!
    ac.drawImage(img, 0, 0, 128, 128)
    alphaMap = ac.getImageData(0, 0, 128, 128).data
  }

  // ---- what he does ----
  // [picture or eye cell, crossfade ms, hold ms, extras]
  const ACTS: Record<string, Step[] | 'fly' | 'tug' | 'hair'> = {
    yawn: [['yawn1', 140, 240], ['yawn2', 140, 200], ['yawn', 170, 900], ['yawn2', 150, 130], ['yawn4', 180, 700]],
    whistle: [['whistle1', 150, 700], ['whistle2', 100, 700], ['whistle1', 100, 620], ['whistle2', 100, 620]],
    shifty: [['eye:w', 60, 520], ['eye:e', 60, 600], ['eye:w', 60, 400], ['eye:rest', 60, 260]],
    roll: [['eye:w', 70, 200], ['eye:wnw', 50, 55], ['eye:nw', 50, 55], ['eye:nnw', 50, 60], ['eye:n', 50, 140], ['eye:nne', 50, 60], ['eye:ne', 50, 55], ['eye:ene', 50, 55], ['eye:e', 50, 240], ['eye:rest', 90, 200], ['deadpan', 120, 700]],
    sneeze: [['sneeze1', 130, 380], ['half', 90, 120], ['sneeze1', 90, 560], ['sneeze2', 50, 300, { jolt: [SPOT.nose[0], SPOT.nose[1], 0, 1.5, 0.34], lean: [0, 0.03] }], ['dizzy', 110, 620], ['shy', 140, 650]],
    gum: [['gum1', 130, 800], ['gum2', 180, 460], ['gum3', 200, 760], ['gumpop', 40, 1300, { jolt: [SPOT.mouth[0], SPOT.mouth[1] - 0.02, 0, -1.1, 0.3] }], ['deadpan', 200, 700], ['laugh', 130, 700]],
    doze: [['half', 450, 700, { lean: [0.006, 0.006] }], ['closed', 320, 500, { lean: [0.012, 0.012] }], ['half', 200, 340], ['closed', 400, 1100, { lean: [0.02, 0.02] }], ['snore', 260, 3400, { lean: [0.03, 0.03], wake: 1 }], ['shock', 50, 650, { jolt: [HEAD_CENTRE[0], 0.5, 0, -0.9, 0.3] }]],
    flirt: [['smug', 130, 520], ['winkr', 80, 420], ['kiss', 120, 560], ['hearts', 120, 900], ['shy', 160, 620]],
    cheeky: [['winkl', 90, 340], ['tongue', 110, 900], ['grin', 120, 620]],
    cross: [['cross', 140, 800], ['fish', 130, 800], ['puff', 120, 700, { jolt: [SPOT.nose[0], SPOT.nose[1], 0, -0.25, 0.3] }], ['laugh', 90, 800]],
    sad: [['raised', 140, 500], ['cry', 240, 1500], ['shy', 200, 520]],
    wow: [['stars', 130, 1000], ['grin', 140, 640]],
    fly: 'fly', tug: 'tug', hair: 'hair',
    // the first visit: he blows a bubble, watches it float, looks at you, and it bursts on him
    hello: [['kiss', 130, 320], ['blow', 90, 1560, { call: now => bubble?.start(now) }], ['kiss', 110, 260], ['eye:s', 60, 1250], ['eye:rest', 60, 1900], ['eye:s', 60, 760],
      ['shock', 50, 620, { call: now => bubble?.pop(now), jolt: [SPOT.mouth[0], SPOT.mouth[1], 0, -0.7, 0.3] }], ['laugh', 130, 1000]],
  }
  const ROTATION = ['yawn', 'shifty', 'gum', 'fly', 'flirt', 'roll', 'sneeze', 'hair', 'tug', 'cross', 'whistle', 'doze', 'cheeky', 'wow', 'sad']
  // what each part of him answers to
  const ZONES: { hover: Partial<Record<Zone, string>>; tap: Partial<Record<Zone, string>> } = {
    hover: { eyeL: 'winkl', eyeR: 'winkr', nose: 'cross', mouth: 'kiss' },
    tap: { brow: 'angry', eyeL: 'ouch', eyeR: 'ouch', nose: 'act:sneeze', mouth: 'tongue', cheek: 'puff', chin: 'laugh' },
  }

  // state
  let ready = false, tStart = 0, last = performance.now()
  let mx = 0, my = 0, pu = 0.5, pv = 0.5, onHead = false, zone: Zone | null = null, zoneSince = 0
  let lastInput = -1e9, awake = false, pressed = false, downAt = 0, downU = 0, downV = 0, lastX = 0, lastY = 0, speed = 0, shake = 0
  let moodFace: string | null = null, moodUntil = 0, pulls: number[] = [], lookAt: (() => Vec) | null = null
  let act: Step[] | null = null, actI = 0, actT = 0, rotation: string[] = [], nextIdle = 30000
  let faceA = 'rest', faceB = 'rest', fadeT = 0, fadeMs = 1
  let logical = 'rest', logicalMs = 70, eyeNow = 'rest', eyeNowMs = 40
  let nextBlink = 0, blinkStep = -1, blinkT = 0
  let leanX = 0, leanY = 0, lvX = 0, lvY = 0, wantLean: Vec = [0, 0]
  let hairI = -1 // -1 is his own hair, then each colour in turn
  let wantEyes: string | null = null, handHeld = false, handGrip: false | 'on' | 'pull' | 'off' = false
  let handFrom: Vec = [1.4, 0.9], handTo: Vec = [1.4, 0.9], flyFrom: Vec = [1.4, 0], flyTo: Vec = [1.4, 0], moveT = 0, moveMs = 1
  let flyPos: Vec = [1.4, 0], visible = true
  const pullNow: Vec = [0, 0]
  let bubble: WaterBubble | null = null, glass: HTMLImageElement | null = null, helloDue = Infinity
  const greeting = () => act === ACTS.hello

  const fileOf = (cell: string) => (cell === 'rest' ? 'rest' : EYEFILE[cell])
  const setFace = (n: string, ms: number) => { logical = n; logicalMs = ms }
  const setEye = (cell: string, ms: number) => { if (tex[fileOf(cell)]) { eyeNow = cell; eyeNowMs = ms } }
  // one picture on screen at a time, always
  function show(n: string, ms: number, now: number) {
    if (!tex[n] || n === faceB) return
    faceA = (now - fadeT) / fadeMs > 0.5 ? faceB : faceA; faceB = n; fadeT = now; fadeMs = Math.min(70, Math.max(1, ms))
  }
  function compose(now: number) {
    if (logical !== 'rest') show(logical, logicalMs, now)
    else if (hairI >= 0) show(HAIRS[hairI], 70, now) // no gaze pictures exist in colour, so he faces front
    else show(fileOf(eyeNow), eyeNowMs, now)
  }
  const ringFor = (dx: number, dy: number) => RING[Math.round(((Math.atan2(-dy, dx) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 8)) % 16]

  function startAct(name: string, now: number) {
    endAct()
    const a = ACTS[name]
    act = a === 'fly' ? flyAct() : a === 'tug' ? tugAct() : a === 'hair' ? hairAct() : a
    actI = -1; actT = now; advance(now)
  }
  function endAct() {
    act = null; fly.style.opacity = '0'; hand.style.opacity = '0'; lookAt = null
    // Fix over the spec: without this, an act that ends on an eye step (shifty ends on
    // 'eye:rest') leaves wantEyes set, and the eyes stop following and blinking for good.
    wantEyes = null
    if (handHeld) { handHeld = false; brush = null; pullNow[0] = pullNow[1] = 0 }
  }
  function advance(now: number) {
    actI++
    if (!act || actI >= act.length) { endAct(); return }
    const [pic, fade, , x] = act[actI]; actT = now
    if (pic.startsWith('eye:')) { setFace('rest', fade); setEye(pic.slice(4), fade); wantEyes = pic.slice(4) }
    else if (pic === 'half' || pic === 'closed') { setFace('rest', fade); setEye(pic, fade); wantEyes = pic }
    else { wantEyes = null; setFace(pic, fade) }
    if (x) {
      if (x.jolt) { const [u, v, dx, dy, r] = x.jolt; poke(u, v, dx, dy, r) }
      wantLean = x.lean || [0, 0]
      if (x.call) x.call(now)
    } else wantLean = [0, 0]
  }
  const place = (el: SVGSVGElement, u: number, v: number) => { el.style.left = ((u - 0.5) * 100 + 50) + '%'; el.style.top = ((v - 0.5) * 100 + 50) + '%' }
  const moveHand = (u: number, v: number, ms: number) => (now: number) => { handFrom = handTo; handTo = [u, v]; moveT = now; moveMs = ms }
  const moveFly = (u: number, v: number, ms: number) => (now: number) => { flyFrom = flyTo; flyTo = [u, v]; moveT = now; moveMs = ms }
  const [noseU, noseV] = SPOT.nose

  function flyAct(): Step[] {
    flyTo = [1.35, 0.02]; fly.style.opacity = '1'; lookAt = () => flyPos
    const hop = (u: number, v: number, ms: number): Step => ['rest', 40, ms, { call: moveFly(u, v, ms * 0.9) }]
    return [hop(0.92, 0.2, 620), hop(0.1, 0.32, 680), hop(0.9, 0.66, 640), hop(0.16, 0.62, 600), hop(noseU, noseV, 520),
      ['cross', 110, 950, { jolt: [noseU, noseV, 0, 0.28, 0.05] }],
      ['whistle1', 90, 340, { call: moveFly(0.5, 0.3, 280) }], ['deadpan', 110, 480, { call: moveFly(noseU, noseV, 320) }],
      ['cross', 90, 560, { jolt: [noseU, noseV, 0, 0.28, 0.05] }],
      ['whistle2', 90, 620, { call: moveFly(1.5, -0.35, 600) }], ['smug', 120, 600]]
  }
  function tugAct(): Step[] {
    handTo = [1.3, 0.86]; hand.style.opacity = '1'; hand.classList.remove('shut')
    const [cu, cv] = SPOT.cheekR
    const g = (u: number, v: number, ms: number, face: string, grip: typeof handGrip): Step =>
      [face, 90, ms, { call: now => { moveHand(u, v, ms * 0.8)(now); handGrip = grip } }]
    return [g(cu, cv, 760, 'eye:se', false), g(cu, cv, 240, 'shock', 'on'),
      g(0.95, 0.5, 620, 'ouch', 'pull'), g(0.86, 0.56, 240, 'ouch', 'pull'), g(0.98, 0.48, 240, 'ouch', 'pull'), g(0.9, 0.52, 260, 'ouch', 'pull'),
      g(1.4, 0.22, 1000, 'dizzy', 'off'), ['angry', 120, 620]]
  }
  function hairAct(): Step[] { return [['pink', 70, 950], ['blue', 70, 850], ['blonde', 70, 950], ['rest', 70, 200]] }

  // ---- input ----
  const toUv = (x: number, y: number): Vec => {
    const r = canvas.getBoundingClientRect()
    return [((x - r.left) / r.width - 0.5) * OVER + 0.5, ((y - r.top) / r.height - 0.5) * OVER + 0.5]
  }
  const solid = (u: number, v: number) => !!alphaMap && u >= 0 && v >= 0 && u < 1 && v < 1 && alphaMap[((v * 128 | 0) * 128 + (u * 128 | 0)) * 4 + 3] > 40
  function wake(now: number) {
    lastInput = now
    if (!awake) {
      awake = true; nextBlink = now + 1600; setEye('half', 90)
      later(() => { if (awake) setEye('rest', 100) }, 110)
    }
    nextIdle = 30000 + Math.random() * 15000
  }

  on(window, 'pointermove', (e: PointerEvent) => {
    const now = performance.now()
    const dx = e.clientX - lastX, dy = e.clientY - lastY; lastX = e.clientX; lastY = e.clientY
    mx = e.clientX; my = e.clientY;[pu, pv] = toUv(mx, my)
    speed += Math.hypot(dx, dy) * 0.004
    wake(now)
    if (greeting()) { /* a passing cursor does not stop the bubble, only a tap does */ } else if (act && !pressed && act !== ACTS.doze) endAct(); else if (act && act === ACTS.doze) { actI = act.length - 2; advance(now) }
    onHead = solid(pu, pv)
    const z = onHead ? zoneAt(pu, pv) : null
    if (z !== zone) { zone = z; zoneSince = now }
    wrap.style.cursor = pressed ? 'grabbing' : onHead ? 'grab' : ''
    // a cursor on the skin rubs it along
    if (onHead && !pressed) poke(pu, pv, dx * 0.00035, dy * 0.00035, 0.07)
    if (pressed && brush) {
      let px = pu - brush.u, py = pv - brush.v
      const L = Math.hypot(px, py), lim = 0.24
      if (L > 0) { const k = lim * (1 - Math.exp(-L / lim)) / L; px *= k; py *= k }
      brush.px = px; brush.py = py
    }
  })
  on(wrap, 'pointerdown', (e: PointerEvent) => {
    const now = performance.now(), [u, v] = toUv(e.clientX, e.clientY)
    if (!solid(u, v)) return
    helloDue = Infinity; bubble?.pop(now) // he has been found
    wake(now); endAct(); pressed = true; downAt = now; downU = u; downV = v; takeHold(u, v)
    moodFace = null
    try { wrap.setPointerCapture(e.pointerId) } catch { /* pointer already gone */ }
    e.preventDefault()
  })
  function release() {
    if (!pressed) return
    const now = performance.now(), L = brush ? Math.hypot(brush.px, brush.py) : 0, z = zoneAt(downU, downV), held = now - downAt
    pressed = false; brush = null; wrap.style.cursor = onHead ? 'grab' : ''
    pulls = pulls.filter(t => now - t < 14000)
    if (L < 0.03 && held < 380) { // a tap
      if (z === 'hair') hairI = hairI + 1 >= HAIRS.length ? -1 : hairI + 1
      else {
        const r = ZONES.tap[z]
        if (r) { if (r.startsWith('act:')) startAct(r.slice(4), now); else { moodFace = r; moodUntil = now + 1100 } }
        poke(downU, downV, 0, 0.5, 0.06)
      }
      return
    }
    pulls.push(now)
    const n = pulls.length
    moodFace = n >= 8 ? 'cry' : n >= 5 ? 'angry' : L > 0.22 ? 'dizzy' : L > 0.1 ? 'scrunch' : 'deadpan'
    moodUntil = now + (n >= 5 ? 2600 : 700 + L * 2800)
  }
  on(window, 'pointerup', release); on(window, 'pointercancel', release)
  on(document.documentElement, 'pointerleave', () => { zone = null })
  document.querySelectorAll<HTMLElement>('.contact-btn').forEach(b => {
    on(b, 'pointerenter', () => { moodFace = 'hearts'; moodUntil = performance.now() + 1e7 })
    on(b, 'pointerleave', () => { moodFace = 'grin'; moodUntil = performance.now() + 700 })
  })
  let lastScroll = scrollY, scrollUntil = 0
  on(window, 'scroll', () => {
    const n = performance.now()
    if (Math.abs(scrollY - lastScroll) > 2) { scrollUntil = n + 500; lastScroll = scrollY }
    wake(n)
  }, { passive: true })

  const io = new IntersectionObserver(es => { visible = es[0].isIntersecting }, { threshold: 0 })
  io.observe(canvas)
  const ro = new ResizeObserver(() => {
    const r = Math.min(devicePixelRatio || 1, 2), b = canvas.getBoundingClientRect()
    canvas.width = Math.max(1, Math.round(b.width * r)); canvas.height = Math.max(1, Math.round(b.height * r))
    gl.viewport(0, 0, canvas.width, canvas.height)
  })
  ro.observe(canvas)
  undo.push(() => { io.disconnect(); ro.disconnect() })

  // ---- frame ----
  function frame(now: number) {
    raf = requestAnimationFrame(frame)
    const dt = Math.min(0.04, (now - last) / 1000); last = now
    if (!ready || !visible) return
    const f = (r: number) => 1 - Math.exp(-dt * r)

    speed *= Math.exp(-dt * 6); shake += ((speed > 1.5 ? 1 : 0) - shake) * f(speed > 1.5 ? 1.2 : 0.9)

    // acts when the page goes quiet
    if (act) { if (now - actT > act[actI][2]) advance(now) }
    else if (!reduced && !pressed && tStart && now - Math.max(lastInput, tStart) > nextIdle) {
      if (!rotation.length) rotation = [...ROTATION]
      startAct(rotation.shift()!, now); lastInput = now; nextIdle = 30000 + Math.random() * 15000
      if (!awake) wake(now)
    }

    // a first visit: once he is awake, and only while his face is on screen
    if (now > helloDue && !act && !pressed && bubble && scrollY < innerHeight * 0.3) {
      if (!awake) { wake(now); helloDue = now + WAKE }
      else {
        helloDue = Infinity; moodFace = null; startAct('hello', now)
        try { sessionStorage.setItem('mmd-rehan.hello', '1') } catch { /* then he may do it again */ }
      }
    }

    // moving props
    const mk = Math.min(1, (now - moveT) / moveMs), me = mk * mk * (3 - 2 * mk)
    flyPos = [
      flyFrom[0] + (flyTo[0] - flyFrom[0]) * me + Math.sin(now * 0.02) * 0.012 * (1 - (mk >= 1 ? 0.85 : 0)),
      flyFrom[1] + (flyTo[1] - flyFrom[1]) * me + Math.cos(now * 0.027) * 0.012 * (1 - (mk >= 1 ? 0.85 : 0)),
    ]
    place(fly, flyPos[0], flyPos[1])
    const hp: Vec = [handFrom[0] + (handTo[0] - handFrom[0]) * me, handFrom[1] + (handTo[1] - handFrom[1]) * me]
    place(hand, hp[0], hp[1])
    if (handGrip === 'on' && !handHeld) { takeHold(hp[0], hp[1], 0.22); handHeld = true; hand.classList.add('shut'); handGrip = 'pull' }
    if (handHeld && brush) { brush.px = hp[0] - brush.u; brush.py = hp[1] - brush.v }
    if (handGrip === 'off' && handHeld) { handHeld = false; brush = null; hand.classList.remove('shut'); handGrip = false }

    // which picture
    let want: string | null = 'rest'
    const b = brush as Brush | null
    const pull = b ? Math.hypot(b.px, b.py) : 0
    if (act) want = null
    else if (pressed) want = pull > 0.24 ? 'scared' : pull > 0.1 ? 'ouch' : pull > 0.02 || zoneAt(downU, downV) !== 'hair' ? 'shock' : 'rest'
    else if (moodFace && now < moodUntil) want = moodFace
    else if (shake > 0.55) want = shake > 0.92 ? 'sick' : 'wind'
    else if (zone && now - zoneSince > 80 && ZONES.hover[zone]) want = ZONES.hover[zone]!
    if (want) setFace(want, want === 'rest' ? 110 : 90)

    // eyes: only over the resting face, and they go shut when he is left alone
    const neutral = logical === 'rest'
    if (neutral) {
      if (wantEyes) setEye(wantEyes, 60)
      else if (!awake) setEye('closed', 200)
      else if (blinkStep >= 0) {
        const s = (now - blinkT) / 62 | 0
        if (s !== blinkStep) {
          blinkStep = s
          if (s === 0) setEye('half', 20); else if (s === 1) setEye('closed', 20); else if (s === 2) setEye('half', 20); else blinkStep = -1
        }
      } else {
        let target: Vec
        if (lookAt) { const p = lookAt(); target = [p[0] - GAZE_CENTRE[0], p[1] - GAZE_CENTRE[1]] }
        else if (now < scrollUntil) target = [0, 1]
        else target = [pu - GAZE_CENTRE[0], pv - GAZE_CENTRE[1]]
        setEye(Math.hypot(target[0], target[1]) < 0.13 ? 'rest' : ringFor(target[0], target[1]), 50)
        if (now > nextBlink) { blinkStep = 0; blinkT = now; setEye('half', 20); nextBlink = now + 2200 + Math.random() * 3400 }
      }
    }

    compose(now)

    // the head leans toward the pull, the cursor, and whatever the act asks
    const tx = (pressed || handHeld ? (b ? b.px * 0.16 : 0) : awake ? (pu - HEAD_CENTRE[0]) * 0.012 : 0) + wantLean[0] + Math.sin(now * 0.0009) * 0.0015
    const ty = (pressed || handHeld ? (b ? b.py * 0.16 : 0) : awake ? (pv - HEAD_CENTRE[1]) * 0.008 : 0) + wantLean[1] + Math.sin(now * 0.0013) * 0.0022
    lvX += ((tx - leanX) * 70 - lvX * 8) * dt; lvY += ((ty - leanY) * 70 - lvY * 8) * dt
    leanX += lvX * dt; leanY += lvY * dt

    // skin
    simLeft += dt
    let steps = 0
    while (simLeft >= H && steps < 9) { step(H); simLeft -= H; steps++ }
    if (steps === 9) simLeft = 0
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) {
      const k = j * M + i, edge = i === 0 || j === 0 || i === N || j === N
      sx[k] = edge ? ux[k] : (ux[k] * 4 + ux[k - 1] + ux[k + 1] + ux[k - M] + ux[k + M]) / 8
      sy[k] = edge ? uy[k] : (uy[k] * 4 + uy[k - 1] + uy[k + 1] + uy[k - M] + uy[k + M]) / 8
    }
    untangle()
    for (let k = 0, o = 0; k < count; k++) {
      dyn[o++] = sx[k]; dyn[o++] = sy[k]
      const r = k % M, c = k / M | 0
      let shade = 1
      if (r > 0 && r < N && c > 0 && c < N) shade = Math.max(0.86, Math.min(1.16, 1 - ((sx[k + 1] - sx[k - 1]) + (sy[k + M] - sy[k - M])) * 1.8))
      dyn[o++] = shade
    }
    gl!.bindBuffer(gl!.ARRAY_BUFFER, dynBuf); gl!.bufferSubData(gl!.ARRAY_BUFFER, 0, dyn)

    gl!.clear(gl!.COLOR_BUFFER_BIT)
    gl!.activeTexture(gl!.TEXTURE0); gl!.bindTexture(gl!.TEXTURE_2D, tex[faceA] || tex.rest)
    gl!.activeTexture(gl!.TEXTURE1); gl!.bindTexture(gl!.TEXTURE_2D, tex[faceB] || tex.rest)
    gl!.uniform1f(U.fade, Math.min(1, (now - fadeT) / fadeMs))
    gl!.uniform2f(U.lean, leanX, leanY)
    gl!.drawElements(gl!.TRIANGLES, idx.length, gl!.UNSIGNED_SHORT, 0)
    if (bubble?.showing) {
      bubble.draw(now, { faceA: tex[faceA] || tex.rest, faceB: tex[faceB] || tex.rest, fade: Math.min(1, (now - fadeT) / fadeMs), lean: [leanX, leanY] }, canvas)
      sheetAgain()
    }
  }

  // rest first (it is the hit map and the fallback's twin), then closed and half for the wake-up,
  // then everything else in the background, six at a time
  ;(async () => {
    const base = await load('rest')
    if (!base || disposed) return
    upload('rest', base); hitMap(base)
    fallback.style.visibility = 'hidden'
    ready = true; tStart = performance.now(); last = tStart; raf = requestAnimationFrame(frame)
    const take = async (n: string) => { const img = await load(n); if (img) upload(n, img) }
    await take('closed'); await take('half')
    if (first) {
      // only what the bubble needs to begin; the faces it ends on follow while it grows
      const [img] = await Promise.all([load('blow'), take('kiss'), document.fonts.load('900 100px Kanit').catch(() => null),
        new Promise<void>(res => { const i = new Image(); i.onload = () => { glass = i; res() }; i.onerror = () => res(); i.src = '/portrait/bubble.webp' })])
      if (disposed) return
      if (img && glass) {
        upload('blow', img)
        bubble = createWaterBubble(gl, OVER, glass, HELLO, reduced)
        sheetAgain()
        // performance.now() counts from the moment the page was opened: he wakes, and the bubble leaves his lips at 2 s
        helloDue = Math.max(performance.now(), 2000 - WAKE - 320)
      }
      for (const n of ['down', 'shock', 'laugh', 'sneeze1', 'sneeze2']) await take(n)
    }
    // the other 56 weigh about 6 MB, so they wait for the rest of the page, and for someone who saves data they never load
    if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return
    if (document.readyState !== 'complete') await new Promise(r => addEventListener('load', r, { once: true }))
    const names = PICTURES.filter(n => n !== 'rest' && n !== 'closed' && n !== 'half' && n !== 'blow' && !tex[n]) // 'blow' is only for a first visit
    let i = 0
    await Promise.all(Array.from({ length: 6 }, async () => { while (i < names.length && !disposed) await take(names[i++]) }))
  })()

  return () => {
    disposed = true
    cancelAnimationFrame(raf)
    timers.forEach(id => clearTimeout(id)); timers.clear()
    undo.forEach(fn => fn())
    pending.forEach(img => { img.onload = img.onerror = null; img.src = '' }); pending.clear()
    for (const name in tex) gl.deleteTexture(tex[name])
    bubble?.dispose()
    gl.deleteBuffer(restBuf); gl.deleteBuffer(dynBuf); gl.deleteBuffer(idxBuf)
    gl.detachShader(pr, vs); gl.detachShader(pr, fs); gl.deleteShader(vs); gl.deleteShader(fs); gl.deleteProgram(pr)
    gl.clear(gl.COLOR_BUFFER_BIT)
    fallback.style.visibility = ''
    wrap.style.cursor = ''
    fly.style.opacity = hand.style.opacity = ''
    hand.classList.remove('shut')
  }
}
