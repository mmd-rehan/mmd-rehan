import { byId, num, reducedMotion, whenSeen } from './dom'
import { cellAt, hallOf, layoutFleet, MACHINES, type FleetLayout } from './fleetLayout'

// One byte per machine, uploaded as a texture. The shader turns it into light.
const OK = 0, DOWN = 85, SEEN = 170, RESTART = 255

const VS = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }'
const FS = `precision highp float;
uniform sampler2D fleet;
uniform vec2 res, grid, hall;   // canvas px, machines, machines per hall
uniform float cell, gap, offx, t;
float hash(vec2 v){ v = fract(v * vec2(.1031, .1030)); v += dot(v, v.yx + 33.33); return fract((v.x + v.y) * v.x); }
void main(){
  vec2 px = vec2(gl_FragCoord.x - offx, res.y - gl_FragCoord.y);
  if(px.x < 0.) discard;
  vec2 pitch = hall * cell + gap;
  vec2 h = floor(px / pitch);
  vec2 inside = px - h * pitch;
  if(inside.x >= hall.x * cell || inside.y >= hall.y * cell) discard;
  vec2 c = h * hall + floor(inside / cell);
  if(c.x >= grid.x || c.y * grid.x + c.x >= ${MACHINES}.) discard;
  vec2 f = mod(inside, cell);
  // leave one dark device pixel between machines once there is room for it
  if(cell > 2.5 && (f.x < 1. || f.y < 1.)) discard;
  float s = texture2D(fleet, (c + .5) / grid).r;
  float r = hash(c);
  float beat = hash(c + floor(t * (1. + r) + r * 9.));
  float heat = .5 + .5 * sin(c.x * .021 + t * .22 + sin(c.y * .03 - t * .16) * 1.7);
  vec3 col = mix(vec3(.05, .20, .33), vec3(.42, .74, .95), beat * beat * (.35 + .65 * heat));
  col = mix(col, vec3(1., .86, .58), step(.992, beat));
  if(s > .2) col = vec3(.035, .06, .085);
  if(s > .5) col = mix(vec3(1., .30, .06), vec3(1., .52, .16), r) * (.78 + .22 * sin(t * 7. + r * 2.));
  if(s > .9) col = vec3(1., .88, .62);
  gl_FragColor = vec4(col, 1.);
}`

export function startFleet() {
  const canvas = byId<HTMLCanvasElement>('fleet-wall')
  const count = byId('fleet-count'), label = byId('fleet-label'), status = byId('fleet-status')
  const toggle = byId<HTMLInputElement>('fleet-monitor')
  const gl = canvas.getContext('webgl', { antialias: false, alpha: true })
  if (!gl) {
    canvas.hidden = true
    status.textContent = 'This demo needs WebGL, which your browser has turned off.'
    return
  }
  const still = reducedMotion()

  const shader = (type: number, src: string) => {
    const s = gl.createShader(type)!
    gl.shaderSource(s, src)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s))
    return s
  }
  const prog = gl.createProgram()!
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS))
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS))
  gl.linkProgram(prog)
  gl.useProgram(prog)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const p = gl.getAttribLocation(prog, 'p')
  gl.enableVertexAttribArray(p)
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0)
  const U = Object.fromEntries(['res', 'grid', 'hall', 'cell', 'gap', 'offx', 't'].map(n => [n, gl.getUniformLocation(prog, n)]))
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST)
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE)
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)

  let L: FleetLayout
  let state = new Uint8Array(0)
  let due = new Float64Array(0)      // when this machine moves to its next state
  let sick: number[] = []            // every machine that is not OK
  let dirty = true, visible = false, raf = 0, down = 0, lastText = ''
  let firstCut = 0, firstSeen = 0, cutSize = 0, cutHall = 0, wave = 0

  function resize() {
    const dpr = Math.min(3, devicePixelRatio || 1)
    const w = Math.round(canvas.parentElement!.clientWidth * dpr)
    if (L && L.width === w) return
    L = layoutFleet(w, innerHeight * 1.02 * dpr, dpr)
    canvas.width = L.width
    canvas.height = L.height
    canvas.style.height = `${L.height / dpr}px`
    state = new Uint8Array(L.cols * L.rows)
    due = new Float64Array(L.cols * L.rows)
    sick = []
    down = 0
    gl!.viewport(0, 0, L.width, L.height)
    gl!.uniform2f(U.res, L.width, L.height)
    gl!.uniform2f(U.grid, L.cols, L.rows)
    gl!.uniform2f(U.hall, L.hallCols, L.hallRows)
    gl!.uniform1f(U.cell, L.cell)
    gl!.uniform1f(U.gap, L.gap)
    gl!.uniform1f(U.offx, L.offsetX)
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.LUMINANCE, L.cols, L.rows, 0, gl!.LUMINANCE, gl!.UNSIGNED_BYTE, state)
    dirty = true
    kick()
  }

  /** Turns off a ragged patch of machines, the way a tripped breaker takes out part of a hall. */
  function cut(col: number, row: number, radius: number) {
    const now = performance.now()
    if (now - wave > 900) { firstCut = now; firstSeen = 0; cutSize = 0; cutHall = hallOf(L, col, row) }
    wave = now
    const lag = 420 + Math.random() * 260
    for (let y = Math.max(0, row - radius); y <= Math.min(L.rows - 1, row + radius); y++) {
      for (let x = Math.max(0, col - radius); x <= Math.min(L.cols - 1, col + radius); x++) {
        const i = y * L.cols + x
        if (i >= MACHINES || state[i] !== OK) continue
        const d = Math.hypot(x - col, y - row) / radius
        if (d > 0.72 + Math.random() * 0.28) continue
        state[i] = DOWN
        due[i] = now + lag + d * 260
        sick.push(i)
        down++; cutSize++
      }
    }
    dirty = true
    kick()
  }

  function advance(now: number) {
    if (!sick.length) return
    const watching = toggle.checked
    const keep: number[] = []
    for (const i of sick) {
      const s = state[i]
      if (now >= due[i] && (s !== DOWN || watching)) {
        dirty = true
        if (s === DOWN) {
          state[i] = SEEN
          due[i] = now + 1500 + Math.random() * 2600
          if (!firstSeen) firstSeen = now
        } else if (s === SEEN) {
          state[i] = RESTART
          due[i] = now + 160 + Math.random() * 240
        } else {
          state[i] = OK
          down--
          continue
        }
      }
      keep.push(i)
    }
    sick = keep
  }

  function say() {
    const watching = toggle.checked
    let text: string
    if (!watching) {
      text = down ? `The screen says everything is fine. ${num(down)} machines are off.` : 'Monitoring is off. Cut the power now and see who notices.'
    } else if (down > 12 && firstSeen) {
      const s = Math.max(0.1, (firstSeen - firstCut) / 1000)
      text = `${num(cutSize)} machines went down near hall ${cutHall}. Noticed in ${s.toFixed(1)} seconds, restarting them now.`
    } else if (down > 12) text = `Something happened near hall ${cutHall}.`
    else text = 'All halls are mining. Drag across the wall to cut the power.'
    // with nobody watching, the number on the wall is a guess
    const shown = watching ? num(MACHINES - down) : num(MACHINES)
    if (count.textContent !== shown) count.textContent = shown
    const l = watching ? 'machines online' : 'machines online, we assume'
    if (label.textContent !== l) label.textContent = l
    if (text !== lastText) { lastText = text; status.textContent = text }
  }

  const t0 = performance.now()
  function frame(now: number) {
    raf = 0
    if (!visible) return
    advance(now)
    if (dirty) {
      gl!.texSubImage2D(gl!.TEXTURE_2D, 0, 0, 0, L.cols, L.rows, gl!.LUMINANCE, gl!.UNSIGNED_BYTE, state)
      dirty = false
    }
    gl!.uniform1f(U.t, still ? 4 : ((now - t0) / 1000) % 3600)
    gl!.drawArrays(gl!.TRIANGLES, 0, 3)
    say()
    if (!still || sick.length) kick()
  }
  function kick() { if (!raf && visible) raf = requestAnimationFrame(frame) }

  // ---- input: a tap or a sideways drag cuts power, a vertical swipe still scrolls the page ----
  let cutting = false
  const at = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect(), k = canvas.width / r.width
    const [c, row] = cellAt(L, (e.clientX - r.left) * k, (e.clientY - r.top) * k)
    const dpr = canvas.width / r.width
    cut(c, row, Math.max(6, Math.round((34 * dpr) / L.cell)))
  }
  canvas.addEventListener('pointerdown', e => { if (e.button === 0) { cutting = true; at(e) } })
  canvas.addEventListener('pointermove', e => { if (cutting) at(e) })
  for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => { cutting = false })

  byId('fleet-cut').addEventListener('click', () => {
    const c = Math.floor(L.cols * (0.15 + Math.random() * 0.7)), r = Math.floor(L.rows * (0.2 + Math.random() * 0.6))
    cut(c, r, Math.round(L.hallCols * 0.55))
  })
  toggle.addEventListener('change', () => {
    if (toggle.checked && sick.length) {
      // everything that broke in the dark is found in one sweep across the site
      const now = performance.now()
      firstCut = now; firstSeen = 0; cutSize = down
      cutHall = hallOf(L, sick[0] % L.cols, Math.floor(sick[0] / L.cols))
      for (const i of sick) if (state[i] === DOWN) due[i] = now + 250 + ((i % L.cols) / L.cols) * 900
    }
    kick()
  })

  new IntersectionObserver(es => { visible = es[es.length - 1].isIntersecting; kick() }).observe(canvas)
  addEventListener('resize', resize)
  resize()
  say()
  // show what happens before asking anyone to try it
  if (!still) whenSeen(canvas, () => setTimeout(() => { if (!sick.length) cut(Math.floor(L.cols * 0.68), Math.floor(L.rows * 0.42), Math.round(L.hallCols * 0.6)) }, 900))
}
