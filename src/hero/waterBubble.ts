// ===== THE WATER BUBBLE =====
// A bubble he blows on a first visit. It leaves the mouth, grows, floats up a little and bursts.
// It is drawn inside the portrait's own canvas, over the face, so the face really bends through it.
// The glass is a picture (public/portrait/bubble.webp, light on black, added on top); the words are
// drawn from text and wrapped round the front of the ball, so changing them needs no new picture.

export interface BubbleWords { big: string[]; small: string }

/** Where it starts and ends, in the same 0..1 picture space as faceMap. */
const MOUTH = [0.5, 0.742] as const
const GROW = 1500, HOLD = 4300, BURST = 300, DROPS = 620
const EDGE = 709 / 735 // the ball's radius inside its picture

const VS = `attribute vec2 a; varying vec2 vP; uniform vec2 c; uniform float r, overS;
  void main(){ vP = a * 1.12; vec2 p = c + vP * r; gl_Position = vec4(vec2(p.x-.5, .5-p.y)*2./overS, 0., 1.); }`

const FS = `precision highp float; varying vec2 vP;
  uniform sampler2D faceA, faceB, glass, words;
  uniform vec2 c, lean, tear; uniform float r, fade, px, t, wob, ink, hole, yaw, pitch;
  vec4 face(vec2 p){
    vec2 q = p - lean;
    if(q.x<0.||q.y<0.||q.x>1.||q.y>1.) return vec4(0.);
    return mix(texture2D(faceA,q), texture2D(faceB,q), fade);
  }
  // the words sit on a ball of radius k: turn the point on that ball back to the flat lettering
  vec2 onBall(vec2 p, float k){
    vec2 q = p / k; float z = sqrt(max(0., 1. - dot(q,q)));
    vec3 n = vec3(q, z);
    float cy = cos(yaw), sy = sin(yaw), cx = cos(pitch), sx = sin(pitch);
    n = vec3(cy*n.x - sy*n.z, n.y, sy*n.x + cy*n.z);
    n = vec3(n.x, cx*n.y - sx*n.z, sx*n.y + cx*n.z);
    return vec2(atan(n.x, n.z), asin(clamp(n.y,-1.,1.))) / 2.2 + .5;
  }
  void main(){
    float ang = atan(vP.y, vP.x);
    float edge = 1. + wob * (.6*sin(2.*ang + t*5.1) + .4*sin(3.*ang - t*6.7));
    vec2 p = vP / edge; float d = length(p), aa = px / r * 1.2;
    float cover = 1. - smoothstep(1.-aa, 1.+aa*.2, d);
    if(cover <= 0.) discard;
    float rim = 0.;
    if(hole > 0.){
      float a2 = atan(vP.y-tear.y, vP.x-tear.x);
      float h = hole * (1. + .07*sin(a2*9.) + .05*sin(a2*17.+2.)), e = distance(vP, tear) - h;
      if(e < 0.) discard;
      rim = (1. - smoothstep(0., .045, e)) * .6;
    }
    vec2 at = c + vP * r;
    float z = sqrt(max(0., 1. - d*d));
    // a thin ball of water: clear in the middle, bending hard only near the edge
    float bend = .05 + .30 * pow(d, 5.);
    vec4 back = face(c + p * r * (1. - bend));
    back = mix(face(at), back, cover);
    // the water holds back a little light, more toward the edge, and it lets the words read
    float deep = (.20 + .20 * pow(d, 3.)) * cover * max(ink, .5);
    vec3 col = back.rgb * (1. - deep) + vec3(.012,.06,.09) * deep;
    float al = back.a + (1. - back.a) * deep;

    // lettering: solid sides first (from the back forward), then the lit front
    if(ink > 0.){
      float side = 0.;
      for(int i = 0; i < 12; i++){
        float k = mix(.872, .935, float(i)/11.);
        side = max(side, texture2D(words, onBall(p, k)).r * (.45 + .55*float(i)/11.));
      }
      vec2 w = onBall(p, .94); vec4 T = texture2D(words, w);
      float shadow = texture2D(words, onBall(p - vec2(.012,.035), .90)).g;
      float s = 1.6/512.;
      vec2 g = vec2(texture2D(words, w+vec2(s,0.)).g - texture2D(words, w-vec2(s,0.)).g,
                    texture2D(words, w+vec2(0.,s)).g - texture2D(words, w-vec2(0.,s)).g);
      vec3 n = normalize(vec3(-g*9., 1.));
      float lit = dot(n, normalize(vec3(-.45,-.75,.6)));
      float spec = pow(max(0., dot(n, normalize(vec3(-.3,-.6,1.)))), 24.);
      vec3 front = mix(vec3(.66,.79,.86), vec3(1.), smoothstep(.1,.75,lit)) + spec*.15;
      vec3 sides = mix(vec3(.02,.10,.15), vec3(.30,.50,.60), side*side);
      float sh = shadow * .5 * ink;
      col *= 1. - sh; al = al + (1.-al)*sh;
      float sa = smoothstep(.1,.5,side) * ink * .95;
      col = mix(col, sides, sa); al = mix(al, 1., sa);
      float fa = T.r * ink;
      col = mix(col, min(front, 1.), fa); al = mix(al, 1., fa);
    }

    // the glass itself, as light
    vec3 G = texture2D(glass, p * ${EDGE.toFixed(4)} * .5 + .5).rgb * cover;
    float film = .5 + .5*sin(d*16. + ang*2. + t*.9);
    G += mix(vec3(.10,.30,.34), vec3(.36,.20,.12), film) * pow(d, 9.) * .35 * cover;
    G = G * 1.15 + rim * vec3(.75,.9,1.) * .8 * cover;
    col = col + G * (1. - col * .6);
    al = max(al, max(G.r, max(G.g, G.b)));
    gl_FragColor = vec4(min(col, vec3(1.)), min(al, 1.));
  }`

const DVS = `attribute vec4 a; varying float vA; uniform float overS;
  void main(){ gl_Position = vec4(vec2(a.x-.5, .5-a.y)*2./overS, 0., 1.); gl_PointSize = a.z; vA = a.w; }`
const DFS = `precision highp float; varying float vA;
  void main(){
    vec2 p = gl_PointCoord*2.-1.; float d = length(p); if(d > 1.) discard;
    float body = 1. - smoothstep(.75, 1., d), ring = smoothstep(.45,.9,d)*body;
    float hi = 1. - smoothstep(.0,.38, distance(p, vec2(-.32,-.38)));
    float low = (1. - smoothstep(.1,.6, distance(p, vec2(.3,.42)))) * .35;
    float l = (ring*.45 + hi + low) * vA; gl_FragColor = vec4(vec3(.82,.95,1.)*l, max(l, body*.14*vA));
  }`

const ease = (x: number) => 1 - Math.pow(1 - x, 3)
const clamp = (x: number) => Math.max(0, Math.min(1, x))

/** White lettering on black in red; the same lettering softened in green, for its slopes and shadow. */
function letter(words: BubbleWords): HTMLCanvasElement {
  const S = 1024, flat = document.createElement('canvas'); flat.width = flat.height = S
  const g = flat.getContext('2d')!
  g.fillStyle = '#000'; g.fillRect(0, 0, S, S)
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'
  const wide = 830 // how much of the sheet faces the front of the ball
  const font = (px: number, w = 900) => `${w} ${px}px Kanit, 'Arial Black', sans-serif`
  g.font = font(100)
  const size = Math.min(262, ...words.big.map(l => (100 * wide) / g.measureText(l).width))
  const small = words.small ? Math.min(104, (100 * 640) / g.measureText(words.small).width) : 0
  const line = size * 0.86, tall = line * (words.big.length - 1) + size * 0.7 + (small ? small * 1.5 : 0)
  let y = S / 2 - tall / 2 + size * 0.7
  g.font = font(size)
  for (const l of words.big) { g.fillText(l, S / 2, y); y += line }
  if (small) { g.font = font(small); g.fillText(words.small, S / 2, y - line + small * 1.5) }
  // soften by scaling down and up: works everywhere, unlike canvas filters on older iPhones
  const soft = (n: number) => {
    const a = document.createElement('canvas'); a.width = a.height = n
    const c = a.getContext('2d')!; c.imageSmoothingQuality = 'high'; c.drawImage(flat, 0, 0, n, n)
    return a
  }
  const out = document.createElement('canvas'); out.width = out.height = S
  const o = out.getContext('2d')!
  o.imageSmoothingQuality = 'high'
  o.drawImage(soft(160), 0, 0, S, S)
  o.globalCompositeOperation = 'multiply'; o.fillStyle = '#0f0'; o.fillRect(0, 0, S, S)
  const red = soft(S), rc = red.getContext('2d')!
  rc.globalCompositeOperation = 'multiply'; rc.fillStyle = '#f00'; rc.fillRect(0, 0, S, S)
  o.globalCompositeOperation = 'lighter'; o.drawImage(red, 0, 0)
  return out
}

export interface Scene { faceA: WebGLTexture; faceB: WebGLTexture; fade: number; lean: [number, number] }

export function createWaterBubble(gl: WebGLRenderingContext, overS: number, glassPicture: HTMLImageElement, words: BubbleWords, still: boolean) {
  const make = (vs: string, fs: string) => {
    const p = gl.createProgram()!
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const o = gl.createShader(t)!
      gl.shaderSource(o, s); gl.compileShader(o)
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o))
      gl.attachShader(p, o); gl.deleteShader(o)
    }
    gl.linkProgram(p)
    return p
  }
  const ball = make(VS, FS), drop = make(DVS, DFS)
  const U: Record<string, WebGLUniformLocation | null> = {}
  for (const n of ['c', 'r', 'overS', 'faceA', 'faceB', 'glass', 'words', 'lean', 'tear', 'fade', 'px', 't', 'wob', 'ink', 'hole', 'yaw', 'pitch']) U[n] = gl.getUniformLocation(ball, n)
  const dropOver = gl.getUniformLocation(drop, 'overS')
  const quad = gl.createBuffer(), dots = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, quad)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)

  const texture = (src: TexImageSource) => {
    const t = gl.createTexture()!
    gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    return t
  }
  const glass = texture(glassPicture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  const lettering = texture(letter(words))
  gl.generateMipmap(gl.TEXTURE_2D) // the lettering is drawn at a third of its size on a phone
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)

  const TEAR: [number, number] = [-0.5, -0.62]
  const bits = Array.from({ length: 74 }, (_, i) => {
    const a = (i / 74) * Math.PI * 2 + Math.random() * 0.12
    return { a, far: 0.35 + Math.random() * 0.95, big: 0.012 + Math.pow(Math.random(), 2.2) * 0.06, wait: 0, lift: Math.random() * 0.25 }
  })
  // each drop leaves when the tear reaches its part of the skin
  for (const b of bits) b.wait = (Math.hypot(Math.cos(b.a) - TEAR[0], Math.sin(b.a) - TEAR[1]) / 1.85) * BURST * 0.8

  let born = 0, burst = 0, done = false
  const size = () => (innerWidth < 760 ? 0.2 : 0.185)

  function where(now: number) {
    const age = now - born, g = still ? 1 : clamp(age / GROW), grown = ease(g)
    const R = size() * (still ? 1 : 0.045 + 0.955 * grown)
    const up = still ? 0 : clamp((age - GROW * 0.8) / (HOLD + GROW * 0.2))
    const s = up * up * (3 - 2 * up)
    return {
      // it hangs from the lips while it fills, then lets go and rises
      u: MOUTH[0] + (still ? 0 : Math.sin(age * 0.0011) * 0.006 * grown), v: MOUTH[1] + 0.055 * grown - 0.045 * s, R, age, g,
    }
  }

  return {
    get showing() { return born > 0 && !done },
    start(now: number) { born = now; burst = 0; done = false },
    pop(now: number) { if (born && !burst) burst = now },
    draw(now: number, s: Scene, view: { width: number }) {
      if (!born || done) return
      const at = where(burst || now), k = burst ? now - burst : 0
      if (!burst && at.age > GROW + HOLD) burst = now
      if (burst && k > (still ? 250 : BURST + DROPS)) { done = true; return }
      const px = overS / view.width // one canvas pixel in picture space

      if (!burst || (k < BURST && !still)) {
        gl.useProgram(ball)
        // vertex arrays are shared with the sheet: use slot 0 only, and the sheet sets its own again
        gl.bindBuffer(gl.ARRAY_BUFFER, quad)
        const loc = gl.getAttribLocation(ball, 'a')
        for (let i = 0; i < 3; i++) if (i !== loc) gl.disableVertexAttribArray(i)
        gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
        const bind = (unit: number, t: WebGLTexture, u: string) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(U[u], unit) }
        bind(0, s.faceA, 'faceA'); bind(1, s.faceB, 'faceB'); bind(2, glass, 'glass'); bind(3, lettering, 'words')
        gl.uniform2f(U.c, at.u, at.v); gl.uniform1f(U.r, at.R); gl.uniform1f(U.overS, overS)
        gl.uniform2f(U.lean, s.lean[0], s.lean[1]); gl.uniform1f(U.fade, s.fade); gl.uniform1f(U.px, px)
        gl.uniform1f(U.t, at.age / 1000)
        const settle = Math.exp(-Math.max(0, at.age - GROW * 0.75) / 900)
        gl.uniform1f(U.wob, still ? 0 : 0.008 + 0.03 * settle * at.g)
        gl.uniform1f(U.ink, still ? clamp(at.age / 300) : clamp((at.g - 0.35) / 0.4))
        gl.uniform1f(U.yaw, still ? 0 : Math.sin(at.age * 0.0013) * 0.13); gl.uniform1f(U.pitch, still ? 0 : Math.sin(at.age * 0.00097 + 1) * 0.06)
        gl.uniform2f(U.tear, TEAR[0], TEAR[1]); gl.uniform1f(U.hole, burst ? 0.02 + 1.9 * (k / BURST) : 0)
        gl.disable(gl.BLEND) // the shader has already put the face behind the water
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
        gl.enable(gl.BLEND)
      }

      if (burst && !still) {
        const data: number[] = []
        for (const b of bits) {
          const q = (k - b.wait) / DROPS
          if (q <= 0 || q >= 1) continue
          const go = at.R * (0.96 + b.far * ease(q) * 0.75), fall = 0.16 * q * q - b.lift * 0.12 * q
          data.push(at.u + Math.cos(b.a) * go, at.v + Math.sin(b.a) * go + fall, Math.max(2, (b.big * at.R * 2 / px) * (1 - q * 0.45)), 1 - q * q)
        }
        if (data.length) {
          gl.useProgram(drop); gl.uniform1f(dropOver, overS)
          gl.bindBuffer(gl.ARRAY_BUFFER, dots); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW)
          const loc = gl.getAttribLocation(drop, 'a')
          for (let i = 0; i < 3; i++) if (i !== loc) gl.disableVertexAttribArray(i)
          gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 0, 0)
          gl.drawArrays(gl.POINTS, 0, data.length / 4)
        }
      }
    },
    dispose() {
      gl.deleteTexture(glass); gl.deleteTexture(lettering)
      gl.deleteBuffer(quad); gl.deleteBuffer(dots); gl.deleteProgram(ball); gl.deleteProgram(drop)
    },
  }
}
export type WaterBubble = ReturnType<typeof createWaterBubble>
