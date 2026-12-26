/* Tempo miniature stage. Camera looks down its positive depth axis.
   Meshes share a perspective depth buffer even on browsers without WebGL. */
;(() => {
  const { sin, cos, PI, sqrt, min, max, floor, abs, pow } = Math,
    T = 2 * PI,
    cl = (v) => min(1, max(0, v)),
    ease = (v) => cl(v) ** 2 * (3 - 2 * cl(v)),
    mix = (a, b, v) => a + (b - a) * v,
    rand = (i) => (((sin(i * 394.17 + 12) * 8712.113) % 1) + 1) % 1
  let rig
  const arc = (v, h) => 4 * h * cl(v) * (1 - cl(v))
  try {
    rig = new WebAssembly.Instance(
      new WebAssembly.Module(
        Uint8Array.from(
          atob(
            'AGFzbQEAAAABEANgAABgAnx8AXxgAnx/AXwDBgUAAQEBAgUDAQAgBkAKfwFBgIgEC38AQYAIC38AQYAIC38AQYAIC38AQYCIBAt/AEGACAt/AEGAiAQLfwBBgICAAQt/AEEAC38AQQELB78BDwZtZW1vcnkCABFfX3dhc21fY2FsbF9jdG9ycwAABGp1bXAAAQZzcHJpbmcAAgRiZW5kAAMEZm9vdAAEDF9fZHNvX2hhbmRsZQMBCl9fZGF0YV9lbmQDAgtfX3N0YWNrX2xvdwMDDF9fc3RhY2tfaGlnaAMEDV9fZ2xvYmFsX2Jhc2UDBQtfX2hlYXBfYmFzZQMGCl9faGVhcF9lbmQDBw1fX21lbW9yeV9iYXNlAwgMX190YWJsZV9iYXNlAwkKnAUFAgALTAAgAUQAAAAAAAAQQKJEAAAAAAAAAABEAAAAAAAA8D8gACAARAAAAAAAAPA/ZBsgAEQAAAAAAAAAAGMbIgCiRAAAAAAAAPA/IAChoguoAwACQCAAROxRuB6F68E/Y0UNAEQAAAAAAAAAAEQAAAAAAADwPyAAROxRuB6F68E/oyIAIABEAAAAAAAA8D9kGyAARAAAAAAAAAAAYxsiAEQrhxbZzvfTv6JEAAAAAAAA8D8gAKGiDwsCQCAARK5H4XoUruc/Y0UNACABRAAAAAAAABBAokQAAAAAAAAAAEQAAAAAAADwPyAAROxRuB6F68G/oEQzMzMzMzPjP6MiACAARAAAAAAAAPA/ZBsgAEQAAAAAAAAAAGMbIgCiRAAAAAAAAPA/IAChog8LAkAgAETNzMzMzMzsP2NFDQBEAAAAAAAAAABEAAAAAAAA8D8gAESuR+F6FK7nv6BEexSuR+F6xD+jIgAgAEQAAAAAAADwP2QbIABEAAAAAAAAAABjGyIARFK4HoXrUdi/okQAAAAAAADwPyAAoaIPC0QAAAAAAAAAAEQAAAAAAADwPyAARM3MzMzMzOy/oESamZmZmZm5P6MiACAARAAAAAAAAPA/ZBsgAEQAAAAAAAAAAGMbIgBEnMQgsHJosT+iRAAAAAAAAPA/IAChogswACABIAGiIAAgAKJEAAAAAAAA0L+ioCIAn0QAAAAAAAAAACAARAAAAAAAAAAAZBsLbwBEAAAAAAAAAABEAAAAAAAA8D9EAAAAAAAA4D9EAAAAAAAAAAAgAUEASBsgAKAiACAAnKEiACAAoCIAIABEAAAAAAAA8D9kGyAARAAAAAAAAAAAYxsiAERU46WbxCDgP6JEAAAAAAAA8D8gAKGiCw==',
          ),
          (c) => c.charCodeAt(0),
        ),
      ),
    ).exports
  } catch {
    rig = {
      jump: arc,
      bend: (d, r) => sqrt(max(0, r * r - d * d * 0.25)),
      foot: (p, s) => arc(2 * ((p + (s < 0 ? 0.5 : 0)) % 1), 0.126),
      spring: (p, h) =>
        p < 0.14
          ? -arc(p / 0.14, 0.078)
          : p < 0.74
            ? arc((p - 0.14) / 0.6, h)
            : p < 0.9
              ? -arc((p - 0.74) / 0.16, 0.095)
              : arc((p - 0.9) / 0.1, 0.017),
    }
  }
  const colors = new Map()
  function rgb(c) {
    if (Array.isArray(c)) return c
    if (!colors.has(c)) {
      let u = parseInt(c.replace('#', ''), 16)
      colors.set(c, [u >> 16, (u >> 8) & 255, u & 255])
    }
    return colors.get(c)
  }
  const tint = (c, f) => rgb(c).map((x) => x * f),
    blend = (a, b, f) => rgb(a).map((v, i) => mix(v, rgb(b)[i], f))
  const norm = ([x, y, z]) => {
      let a = Math.hypot(x, y, z) || 1
      return [x / a, y / a, z / a]
    },
    cross = ([a, b, c], [x, y, z]) => [b * z - c * y, c * x - a * z, a * y - b * x],
    sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  function transform(m, x, y, z, w = 1) {
    return [
      m[0] * x + m[1] * y + m[2] * z + m[9] * w,
      m[3] * x + m[4] * y + m[5] * z + m[10] * w,
      m[6] * x + m[7] * y + m[8] * z + m[11] * w,
    ]
  }
  const identity = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]
  function group(x, y, z, yaw, roll, pitch, s, fn) {
    let old = M,
      a = cos(yaw),
      b = sin(yaw),
      c = cos(roll),
      d = sin(roll),
      e = cos(pitch),
      f = sin(pitch)
    let i = transform(M, a * c * s, d * s, -b * c * s, 0),
      j = transform(M, (b * f - a * d * e) * s, c * e * s, (b * d * e + a * f) * s, 0),
      k = transform(M, (a * d * f + b * e) * s, -c * f * s, (a * e - b * d * f) * s, 0)
    M = [i[0], j[0], k[0], i[1], j[1], k[1], i[2], j[2], k[2], ...transform(M, x, y, z)]
    fn()
    M = old
  }
  const at = (x, y, z, fn, yaw = 0, roll = 0, pitch = 0, s = 1) => group(x, y, z, yaw, roll, pitch, s, fn)
  let M, eye, R, U, F, zoom, H, W, Z, im, pix, ctx, lights, marks, sky, fog, night, sun, now, fx, view
  function camera(pos, look, lens = 1.08) {
    eye = pos
    F = norm(sub(look, eye))
    R = norm(cross(F, [0, 1, 0]))
    U = cross(R, F)
    zoom = H * lens
  }
  function project(p) {
    let v = sub(p, eye),
      z = dot(v, F),
      q = zoom / z
    return [W * 0.5 + q * dot(v, R), H * 0.5 - q * dot(v, U), 1 / z]
  }
  function vert(p, n, c, lit) {
    let x = p[0] - eye[0],
      y = p[1] - eye[1],
      z = p[2] - eye[2],
      depth = x * F[0] + y * F[1] + z * F[2],
      w = 1 / depth,
      u = W * 0.5 + zoom * w * (x * R[0] + y * R[1] + z * R[2]),
      v = H * 0.5 - zoom * w * (x * U[0] + y * U[1] + z * U[2])
    if (lit) return [u, v, w, c[0] * lit, c[1] * lit, c[2] * lit]
    let inv = -1 / sqrt(x * x + y * y + z * z + 0.0000001)
    x *= inv
    y *= inv
    z *= inv
    let l = dot(n, sun),
      d = n[0] * x + n[1] * y + n[2] * z,
      r = 1 - abs(d),
      q = max(0, (d + l) / sqrt(max(0.00001, 2 + 2 * (x * sun[0] + y * sun[1] + z * sun[2])))),
      q2 = q * q,
      q4 = q2 * q2,
      q8 = q4 * q4,
      h = q8 * q8 * q2
    let warm = night ? max(0, 1 - sqrt((p[0] + 1.8) ** 2 + (p[1] - 2.6) ** 2 + (p[2] - 2.2) ** 2) / 5.7) : 0
    let b = (night ? 0.42 : 0.62) + 0.7 * max(0, l) + 0.1 * n[1],
      edge = r * r * r * (night ? 41 : 23),
      f = cl((depth - 8) / 34) * 0.85
    return [
      u,
      v,
      w,
      mix(c[0] * (b + warm * 0.87) + h * 33 + edge, fog[0], f),
      mix(c[1] * (b + warm * 0.32) + h * 29 + edge * 1.35, fog[1], f),
      mix(c[2] * (b + 0.18) + h * 26 + edge * 1.6, fog[2], f),
    ]
  }
  let portrait
  function tri(a, b, c) {
    if (a[2] <= 0 || b[2] <= 0 || c[2] <= 0) return
    if (gpu) return gpu.add(a, b, c)
    let x0 = max(0, Math.ceil(min(a[0], b[0], c[0]))),
      y0 = max(0, Math.ceil(min(a[1], b[1], c[1]))),
      x1 = min(W - 1, floor(max(a[0], b[0], c[0]))),
      y1 = min(H - 1, floor(max(a[1], b[1], c[1])))
    if (x1 < x0 || y1 < y0) return
    let ax = a[0] - c[0],
      ay = a[1] - c[1],
      bx = b[0] - c[0],
      by = b[1] - c[1],
      det = ax * by - ay * bx
    if (abs(det) < 0.001) return
    let dx = by / det,
      dy = -bx / det,
      ex = -ay / det,
      ey = ax / det
    for (let y = y0; y <= y1; y++) {
      let u = dx * (x0 - c[0]) + dy * (y - c[1]),
        v = ex * (x0 - c[0]) + ey * (y - c[1]),
        i = y * W + x0
      for (let x = x0; x <= x1; x++, i++, u += dx, v += ex) {
        let w = 1 - u - v
        if (u < -0.0001 || v < -0.0001 || w < -0.0001) continue
        let z = u * a[2] + v * b[2] + w * c[2]
        if (z < Z[i]) continue
        Z[i] = z
        let j = i * 4
        pix[j] = u * a[3] + v * b[3] + w * c[3]
        pix[j + 1] = u * a[4] + v * b[4] + w * c[4]
        pix[j + 2] = u * a[5] + v * b[5] + w * c[5]
        if(portrait){
          const X=u*a[6]+v*b[6]+w*c[6], Y=u*a[7]+v*b[7]+w*c[7]
          const alpha=cl((u*a[8]+v*b[8]+w*c[8]-.38)*6)
          if(alpha && X>=0 && X<1 && Y>=0 && Y<1){
            const {canvas,pixels}=portrait
            const k=4*(floor(Y*canvas.height)*canvas.width+floor(X*canvas.width))
            for(let b=0;b<3;b++) pix[j+b]=mix(pix[j+b],pixels[k+b],alpha)
          }
        }
      }
    }
  }
  function face(points, col, lit = 0) {
    let a = points.map((p) => transform(M, ...p)),
      n = norm(cross(sub(a[1], a[0]), sub(a[2], a[0])))
    if (dot(n, sub(eye, a[0])) < 0) n = n.map((v) => -v)
    let c = rgb(col),
      v = a.map((p) => vert(p, n, c, lit))
    for (let i = 2; i < v.length; i++) tri(v[0], v[i - 1], v[i])
  }
  const faces = [
    [0, 1, 3, 2],
    [4, 6, 7, 5],
    [0, 4, 5, 1],
    [2, 3, 7, 6],
    [0, 2, 6, 4],
    [1, 5, 7, 3],
  ]
  function box(x, y, z, w, h, d, col, lit = 0) {
    let p = []
    for (let i = 0; i < 8; i++)
      p.push(transform(M, x + (i & 1 ? w : -w) / 2, y + (i & 2 ? h : -h) / 2, z + (i & 4 ? d : -d) / 2))
    let c = typeof col === 'function' ? null : rgb(col)
    for (let ids of faces) {
      let [a, b, v, e] = ids.map((i) => p[i]),
        n = norm(cross(sub(v, a), sub(b, a)))
      if (dot(n, sub(eye, a)) <= 0) continue
      let A = vert(a, n, c, lit),
        B = vert(b, n, c, lit),
        C = vert(v, n, c, lit),
        D = vert(e, n, c, lit)
      tri(A, B, C)
      tri(A, C, D)
    }
  }
  function rod(x, y, z, X, Y, J, r, c, lit = 0) {
    let a = X - x,
      b = Y - y,
      h = J - z
    at(
      (x + X) / 2,
      (y + Y) / 2,
      (z + J) / 2,
      () => box(0, 0, 0, Math.hypot(a, b, h), r, r, c, lit),
      Math.atan2(-h, a),
      Math.atan2(b, Math.hypot(a, h)),
    )
  }
  const rings = {}
  function ring(n) {
    return (rings[n] ??= Array.from({ length: n }, (_, i) => [cos((i * T) / n), sin((i * T) / n)]))
  }
  function tube(x, y, z, r, s, h, c, n = 12, lit = 0) {
    let a = ring(n),
      top = [],
      base = []
    for (let [u, v] of a) {
      base.push([x + r * u, y - h / 2, z + r * v])
      top.push([x + s * u, y + h / 2, z + s * v])
    }
    for (let i = 0; i < n; i++) {
      let j = (i + 1) % n
      face([base[i], base[j], top[j], top[i]], c, lit)
    }
    if (s) face(top, c, lit)
    if (r) face(base, c, lit)
  }
  function ball(x, y, z, w, h, d, col, n = 10, lit = 0) {
    let rows = max(4, (n / 2) | 0),
      last,
      pts = ring(n),
      c = typeof col === 'function' ? null : rgb(col)
    for (let j = 0; j <= rows; j++) {
      let b = PI * (j / rows - 0.5),
        k = cos(b),
        l = sin(b),
        v = []
      for (let [r, s] of pts) {
        let u = k * r,
          t = k * s,
          p = transform(M, x + w * u, y + h * l, z + d * t)
        let normal = norm(transform(M, u / w, l / h, t / d, 0))
        const pt = vert(p, normal, typeof col === 'function' ? col(u, l, t) : c, lit)
        if (portrait) pt.push(.5+u*.54, .46-l*.54, t)
        v.push(pt)
      }
      if (last)
        for (let i = 0; i < n; i++) {
          let q = (i + 1) % n
          tri(last[i], v[i], v[q])
          tri(last[i], v[q], last[q])
        }
      last = v
    }
  }
  function glow(x, y, z, r, c, power = 0.5) {
    let q = project(transform(M, x, y, z))
    if (q[2] > 0) lights.push([...q, r * zoom * q[2], c, power])
  }
  function lamp(x, y, z, r, c) {
    ball(x, y, z, r, r, r, c, 6, 1.25)
    glow(x, y, z, r * 6, c, 0.67)
  }
  function text3(s, x, y, z, size, c) {
    let q = project(transform(M, x, y, z))
    if (q[2] > 0) marks.push([...q, s, size * zoom * q[2], c])
  }
  function skybox(top, bottom, specks = 0) {
    sky = rgb(top)
    fog = rgb(bottom)
    lights = []
    marks = []
    Z.fill(0)
    M = identity
    for (let y = 0; y < H; y++) {
      let c = blend(sky, fog, cl((y / H) * 1.4))
      for (let i = 4 * y * W, end = i + 4 * W; i < end; i += 4) {
        pix[i] = c[0]
        pix[i + 1] = c[1]
        pix[i + 2] = c[2]
        pix[i + 3] = 255
      }
    }
    for (let i = 1; i <= specks; i++) {
      let x = floor(rand(i) * W),
        y = floor(rand(i + 700) * H * 0.83),
        k = (x + y * W) * 4
      pix[k] = pix[k + 1] = pix[k + 2] = 100 + rand(i + 300) * 154
    }
  }
  function present(fade) {
    ctx.putImageData(im, 0, 0)
    if (gpu) gpu.end(ctx)
    ctx.save()
    ctx.globalCompositeOperation = 'screen'
    for (let [x, y, z, r, c, p] of lights) {
      if (r <= 0 || x < -r || y < -r || x > W + r || y > H + r) continue
      if (Z[(y | 0) * W + (x | 0)] > z * 1.12) continue
      let g = ctx.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, c)
      g.addColorStop(0.32, c + '65')
      g.addColorStop(1, c + '00')
      ctx.fillStyle = g
      ctx.globalAlpha = p
      ctx.fillRect(x - r, y - r, r * 2, r * 2)
    }
    ctx.globalAlpha = 1
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    for (let [x, y, z, s, r, c] of marks) {
      if (Z[(y | 0) * W + (x | 0)] > z * 1.04) continue
      ctx.fillStyle = c
      ctx.font = 'bold ' + max(6, r) + 'px monospace'
      ctx.fillText(s, x, y)
    }
    ctx.restore()
    let g = ctx.createRadialGradient(W * 0.5, H * 0.45, H * 0.23, W * 0.5, H * 0.45, W * 0.58)
    g.addColorStop(0, '#090a2000')
    g.addColorStop(1, '#05051983')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
    if (fade > 0) {
      ctx.fillStyle = 'rgba(8,10,23,' + cl(fade) + ')'
      ctx.fillRect(0, 0, W, H)
    }
  }
  const iron = '#344451',
    dark = '#1b2332',
    brass = '#c48947',
    cream = '#e9e1c9',
    red = '#bc4939',
    cyan = '#61f6ef',
    fire = '#ff9a49',
    gold = '#ffcf79',
    white = '#ffffed'
  const palette = ['#25242a', '#ebe8db', '#e58f40', '#e1d2bb', '#9c8c79', '#dfb782', '#eed3b5', '#f7e7cd']
  const parts = [
    [
      'Engine bell',
      'Thruster core',
      'Fuel tank',
      'Port fin',
      'Starboard fin',
      'Navigation bay',
      'Crew capsule',
      'Nose cone',
    ],
    ['Keel', 'Cedar hull', 'Deck', 'Cabin', 'Mast', 'Boom', 'Mainsail', 'Jib'],
    [
      'Landing gear',
      'Fuselage',
      'Tail fin',
      'Left wing',
      'Right wing',
      'Cockpit',
      'Propeller',
      'Navigation lights',
    ],
    ['Outer clasp', 'First loop', 'Braided cord', 'Final knot'],
    ['Find a ride', 'Clear traffic', 'Find the gate', 'Cross the stage'],
  ]
  function ids(i, k, n) {
    let l = parts[i].length,
      a = max(l, n),
      lo = floor((k * a) / n),
      hi = floor(((k + 1) * a) / n)
    return Array.from({ length: hi - lo }, (_, j) => lo + j)
  }
  function label(i, k, n) {
    if (!n) return 'Add tasks to begin'
    let q = ids(i, k, n),
      names = q.map(
        (v) =>
          parts[i][v] ||
          ['Hull fastener', 'Deck fitting', 'Wing rivet', 'Cord', 'Route marker'][i] +
            ' ' +
            (v - parts[i].length + 1),
      )
    return names.length < 3 ? names.join(' + ') : names[0] + ' + ' + (names.length - 1) + ' parts'
  }
  let gpu = null,
    anger = 0,
    tilt = 0,
    mouth = 0,
    binding = null,
    currentEl = null
  function cord(points) {
    let prev
    for (let a = 0; a < points.length; a++) {
      let p = points[a],
        v = norm(sub(points[min(a + 1, points.length - 1)], points[max(0, a - 1)])),
        u = norm(cross(v, abs(v[2]) > 0.94 ? [0, 1, 0] : [0, 0, 1])),
        w = cross(v, u)
      let row = ring(7).map(([x, y], b) => {
        let r = 0.026 + 0.003 * cos(b * 2.69 + a * 1.9),
          n = u.map((e, l) => e * x + w[l] * y)
        return vert(
          transform(M, ...p.map((e, l) => e + n[l] * r)),
          transform(M, ...n, 0),
          rgb((a + b) % 4 ? '#cb8749' : '#f8d18a'),
          0.97,
        )
      })
      if (prev)
        for (let l = 0; l < 7; l++) {
          let q = (l + 1) % 7
          tri(prev[l], prev[q], row[l])
          tri(row[l], prev[q], row[q])
        }
      prev = row
    }
  }
  function paws(col, t) {
    let { left, pull, drop } = binding,
      shake = pull * sin(24 * t) * 0.022,
      x = 0.165 + pull * 0.081 + shake,
      y = 0.51 + shake + 0.028 * sin(6 * t),
      z = 0.576
    let hx = -0.115 - pull * 0.31,
      hy = y + 0.023 + 0.09 * pull
    for (let s of [-1, 1]) {
      let X = s > 0 ? x : hx,
        Y = s > 0 ? y : hy
      rod(0.285 * s, 0.5, 0.09, X, Y, 0.38, 0.164, col)
      ball(X, Y, 0.41, 0.109, 0.113, 0.128, col)
      ball(X, Y, z, 0.135, 0.133, 0.122, col, 12)
      for (let l = -1; l <= 1; l++) ball(X + 0.071 * l, Y - 0.039, 0.659, 0.046, 0.058, 0.036, col, 7)
    }
    if (left <= 0 && drop >= 1) return
    let pts = [],
      loops = 0.85 + 2.65 * left,
      r = 0.144 + 0.018 * pull + 0.077 * ease(drop * 4),
      dz = 0.43 + 0.39 * ease(drop * 2.1),
      fall = 0.94 * drop * drop
    for (let a = 0; a <= 84; a++) {
      let q = a / 84,
        b = PI + T * loops * (1 - q)
      pts.push([x + r * cos(b), y + r * sin(b) - fall, dz - 0.081 * left + q * 0.165 * left])
    }
    let [X, Y, Z] = pts.at(-1)
    for (let a = 1; a <= 28; a++) {
      let q = a / 28,
        angle = q * T
      pts.push([
        X - 0.073 + 0.073 * cos(angle) - 0.045 * q,
        Y + 0.11 * sin(angle) * (1 - 0.47 * pull),
        Z + 0.053 * sin(2 * angle) + 0.162 * q,
      ])
    }
    let start = pts.at(-1)
    for (let a = 1; a <= 18; a++) {
      let q = a / 18
      pts.push([
        mix(start[0], hx - 0.061, q),
        mix(start[1], hy - fall, q) - (0.083 - 0.064 * pull) * sin(q * PI),
        mix(start[2], 0.704, q),
      ])
    }
    cord(pts)
    for (let a = -1; a <= 1; a++)
      rod(hx - 0.06, hy - fall, 0.704, hx - 0.115, hy - fall - 0.065 + 0.027 * a, 0.72, 0.012, cream)
  }
  function escapeScene(c, t, k, n, step, win, sad, work, react, b, end) {
    let progress = step ? cl(t / end) : 0,
      pull = work ? 0.5 - 0.5 * cos(t * 10) : 0,
      drop = win ? cl(b * 1.65) : 0
    let zoomIn = step ? ease(t * 2) * (1 - ease((b + 0.1) * 1.3)) : work ? 0.45 + 0.22 * sin(t * 1.65) : 0.15
    let run = win ? ease((b - 0.85) / 1.62) : 0
    camera(
      [0.34 - 0.24 * zoomIn, 1.65 - 0.59 * zoomIn, 5.34 - 2.64 * zoomIn],
      [0, 1.28 - (c.type === 'Human' ? -0.11 : 0.49) * zoomIn, 0.66],
      1.45,
    )
    setStage(3, t)
    binding = { left: 1 - (step ? k - 1 + ease(progress) : k) / n, pull, drop }
    if (win && b > 0.6) binding = null
    at(
      run * 4,
      0.015 + run * 0.16 * abs(sin(t * 13)),
      0.14 - run,
      () => cat(c, 3, react || (run ? 'run' : sad ? 'sad' : step && b > 0.5 ? 'clap' : 'idle'), t),
      run * 1.62,
      0,
      0,
      1.47,
    )
    binding = null
    present(win ? (b - 2.28) * 3 : 0)
  }

  function contact(x, y, z, w, d, alpha = 0.52) {
    let q = project(transform(M, x, y, z)),
      scale = zoom * q[2],
      a = w * scale,
      b = d * scale
    if (!(a > 0 && b > 0)) return
    if (gpu) return gpu.shadow(q, a)
    for (let j = max(0, floor(q[1] - b)); j < min(H, q[1] + b); j++)
      for (let k = max(0, floor(q[0] - a)); k < min(W, q[0] + a); k++) {
        let h = 1 - ((j - q[1]) / b) ** 2 - ((k - q[0]) / a) ** 2
        if (h <= 0) continue
        let ix = (j * W + k) * 4,
          f = 1 - h * h * alpha
        pix[ix] *= f
        pix[ix + 1] *= f
        pix[ix + 2] *= f
      }
  }
  function garment(c, a) {
    let style = c.outfit
    if (!style || style === 'None') return
    let gown = style === 'Gown',
      suit = style === 'Tuxedo',
      skirt = style === 'Dress',
      vest = style === 'Varsity',
      base = gown || suit ? '#202239' : a
    tube(0, 0.444, 0, 0.353, 0.363, 0.372, base, 16)
    if (skirt || gown)
      at(
        0,
        0,
        0,
        () => {
          tube(0, 0.365, 0, 0.428, 0.32, 0.195, base, 20)
          tube(0, 0.275, 0, 0.429, 0.423, 0.031, gown ? gold : cream, 20)
        },
        0,
        0.037 * sin(now * 4 - 0.22),
      )
    if (suit || gown) {
      face(
        [
          [-0.173, 0.629, 0.331],
          [0, 0.313, 0.384],
          [0.173, 0.629, 0.331],
        ],
        cream,
      )
      for (let s of [-1, 1]) rod(0.17 * s, 0.635, 0.346, 0.046 * s, 0.321, 0.382, 0.045, gown ? gold : a)
    }
    if (vest) {
      tube(0, 0.275, 0, 0.364, 0.364, 0.046, cream)
      box(0, 0.462, 0.37, 0.032, 0.36, 0.024, white)
    }
    if (style === 'Sweater') for (let y of [0.31, 0.413, 0.518]) tube(0, y, 0, 0.37, 0.37, 0.038, cream)
    if (style === 'Overalls') {
      box(0, 0.427, 0.352, 0.35, 0.207, 0.064, '#48578a')
      for (let s of [-1, 1]) rod(0.146 * s, 0.47, 0.381, 0.206 * s, 0.647, 0.316, 0.077, '#48578a')
    }
    if (style === 'Blazer' || style === 'Sailor')
      for (let s of [-1, 1])
        rod(0.222 * s, 0.628, 0.283, 0.027 * s, 0.388, 0.377, 0.061, style === 'Blazer' ? dark : cream)
    if (style === 'Hoodie') {
      ball(0, 0.63, -0.17, 0.45, 0.207, 0.34, a)
      for (let s of [-1, 1]) rod(s * 0.09, 0.61, 0.36, s * 0.064, 0.419, 0.36, 0.023, cream)
      box(0, 0.351, 0.363, 0.316, 0.098, 0.024, tint(a, 0.72))
    }
    if (skirt) tube(0, 0.461, 0, 0.366, 0.366, 0.053, cream)
    if (vest || suit)
      for (let j = 0; j < 3; j++) ball(0, 0.331 + j * 0.077, 0.39, 0.019, 0.019, 0.018, gold, 6)
  }
  function human(c, i, action, t, pose) {
    const female = c.gender === 'Female',
      skin = c.skin || '#cb8b65',
      body = c.body || skin,
      hair = c.hair || dark,
      run = action === 'run',
      happy = action === 'dance',
      hand = pose.hold,
      offering = pose.pass
    const phase = pose.phase ?? t * 2,
      beat = sin(phase * T),
      bounce = happy ? rig.spring((t * 1.04) % 1, 0.23) : 0
    const waist = female ? 0.158 : 0.202,
      chest = female ? 0.224 : 0.265,
      fabric = ['Gown', 'Tuxedo', 'Blazer'].includes(c.outfit) ? '#20263a' : c.color
    const hip = 0.792 + (pose.dip || 0) + min(0, bounce) + (run ? 0.025 * abs(beat) : 0)
    const skirt = ['Gown', 'Dress'].includes(c.outfit),
      trousers = c.outfit === 'Overalls' ? '#355782' : '#273044'
    at(0, max(0, bounce), 0, () => {
      for (let side of [-1, 1]) {
        let foot = run ? rig.foot(phase, side) : 0,
          dz = run ? side * 0.213 * beat : 0
        let knee = 0.079 + foot * 0.74 + dz * 0.48 + max(0, bounce) * 0.49
        ball(side * 0.123, 0.42 + foot * 0.4, knee, 0.085, 0.092, 0.089, trousers, 8)
        rod(side * 0.11, hip, 0, side * 0.123, 0.42 + foot * 0.4, knee, 0.149, trousers)
        rod(
          side * 0.123,
          0.42 + foot * 0.4,
          knee,
          side * 0.135,
          0.092 + foot,
          dz,
          0.126,
          skirt ? body : trousers,
        )
        ball(side * 0.135, 0.074 + foot, dz + 0.043, 0.087, 0.078, 0.145, dark)
      }
      at(
        0,
        hip - 0.79,
        0,
        () => {
          tube(0, 0.845, 0, 0.219, waist, 0.176, fabric, 14)
          tube(0, 1.073, 0, waist, chest, 0.303, fabric, 14)
          if (skirt)
            at(
              0,
              0.656,
              0,
              () => {
                tube(0, 0, 0, 0.355, 0.186, 0.516, fabric, 16)
                tube(0, -0.235, 0, 0.354, 0.36, 0.031, gold)
              },
              0,
              0.035 * beat,
              run ? 0.09 * beat : 0,
            )
          if (c.outfit === 'Overalls') {
            box(0, 1.028, 0.219, 0.3, 0.284, 0.041, trousers)
            for (let s of [-1, 1]) rod(0.106 * s, 1.08, 0.221, 0.135 * s, 1.234, 0.198, 0.046, trousers)
          }
          if (['Blazer', 'Tuxedo', 'Gown'].includes(c.outfit))
            for (let s of [-1, 1])
              rod(s * 0.134, 1.247, 0.178, 0.016 * s, 0.954, 0.205, 0.047, c.outfit === 'Gown' ? gold : cream)
          if (c.outfit === 'Varsity' || c.outfit === 'Sweater')
            for (let y of [1.02, 1.09]) tube(0, y, 0, chest - 0.013, chest - 0.003, 0.032, cream)
          if (c.outfit === 'Hoodie') ball(0, 1.19, -0.086, 0.27, 0.177, 0.22, fabric)
          if (c.outfit === 'Sailor')
            for (let s of [-1, 1]) rod(s * 0.17, 1.23, 0.181, 0, 1.036, 0.235, 0.058, cream)
          tube(0, 1.27, 0, 0.081, 0.091, 0.154, skin)
          if (c.neck === 'Tie') rod(0, 1.214, 0.248, 0, 0.974, 0.226, 0.051, c.color)
          if (c.neck === 'Bow tie')
            for (let s of [-1, 1]) ball(s * 0.046, 1.204, 0.243, 0.061, 0.043, 0.026, c.color)
          if (c.neck === 'Scarf') tube(0, 1.243, 0, 0.178, 0.15, 0.086, c.color)
          if (binding) at(0, 0.55, 0.01, () => paws(body, t), 0, 0, 0, 0.77)
          else
            for (let s of [-1, 1]) {
              let dx = s * 0.34,
                dy = 0.682,
                dz = 0.096 + (run ? -s * 0.27 * beat : 0)
              let grip = s === 1 && hand,
                offer = s === -1 && offering
              if (grip || offer) {
                let u = pose.reach ?? 1
                dx = mix(dx, s * 0.59, u)
                dy = mix(dy, 0.72, u)
                dz = mix(dz, 0.39, u)
                if (grip) dy += 0.595 * pose.raise
              } else if (happy || action === 'clap') {
                dy = 1.44 + 0.087 * beat
                dx = s * 0.626
              } else if (action === 'work' && s > 0) {
                dx = 0.669
                dy = 0.871 + 0.19 * sin(t * 8)
                dz = 0.424
                rod(dx, dy, dz, dx + 0.077, dy + 0.24, dz, 0.036, brass)
                box(dx + 0.077, dy + 0.21, dz, 0.23, 0.083, 0.08, iron)
              }
              let elbowX = (dx + chest * s) / 2 + s * 0.065,
                elbowY = (dy + 1.18) * 0.5 - 0.08
              ball(s * chest, 1.17, 0, 0.084, 0.097, 0.097, fabric, 9)
              ball(elbowX, elbowY, dz * 0.39, 0.072, 0.078, 0.075, fabric, 8)
              rod(
                s * chest,
                1.17,
                0,
                elbowX,
                elbowY,
                dz * 0.39,
                0.127,
                c.outfit === 'Varsity' ? cream : fabric,
              )
              rod(elbowX, elbowY, dz * 0.39, dx, dy, dz, 0.098, body)
              if ((grip || offer) && pose.owns)
                at(dx, dy, dz, () => at(s * 0.275, 0, 0, degree), 0, grip ? 0.48 * pose.raise : 0)
              ball(dx, dy, dz, 0.085, 0.092, 0.086, skin)
            }
          at(
            0,
            1.525,
            0,
            () => {
              let img = faceMap(c.photo)
              portrait = img
              if (img && gpu) gpu.portrait(img.canvas)
              ball(0,0,0,0.224,0.268,0.213,skin,img ? 40 : 14)
              portrait = null
              if (c.length !== 'Shaved') {
                ball(0, 0.162, -0.048, 0.246, 0.161, 0.236, hair, 14)
                for (let s of [-1, 1]) {
                  let l = c.length === 'Long' ? 0.379 : c.length === 'Medium' ? 0.22 : 0.11
                  at(
                    0.192 * s,
                    0.158 - l * 0.78,
                    -0.049,
                    () => ball(0, 0, 0, 0.074, l, 0.136, hair),
                    0,
                    0.044 * sin(t * 4),
                    0.09 * beat,
                  )
                }
              }
              if (!img) {
                for (let s of [-1, 1]) {
                  ball(s * 0.086, 0.012, 0.193, 0.044, 0.029, 0.018, white)
                  ball(s * 0.086, 0.012, 0.208, 0.022, 0.026, 0.011, c.eyes)
                  ball(s * 0.086, 0.012, 0.217, 0.011, 0.016, 0.008, dark)
                  rod(
                    s * 0.038,
                    0.078 - 0.043 * anger,
                    0.208,
                    s * 0.128,
                    0.071 +
                      (c.brows === 'Arched' ? 0.029 : c.brows === 'Straight' ? 0.007 : 0) +
                      0.032 * anger,
                    0.183,
                    c.brows === 'Bold' ? 0.023 : 0.014,
                    hair,
                  )
                  if (c.mascara)
                    for (let a = 0; a < 3; a++)
                      rod(
                        s * (0.093 + 0.014 * a),
                        0.034,
                        0.212,
                        s * (0.103 + 0.016 * a),
                        0.056,
                        0.214,
                        0.007,
                        dark,
                      )
                  if (c.blush) ball(0.119 * s, -0.047, 0.177, 0.046, 0.018, 0.011, '#de7979')
                  rod(
                    0,
                    -0.106,
                    0.201,
                    0.061 * s,
                    -0.106 +
                      (c.mouth === 'Smile' ? 0.032 : c.mouth === 'Neutral' ? 0 : 0.016) -
                      0.059 * anger,
                    0.193,
                    c.makeup ? 0.019 : 0.012,
                    c.makeup ? '#aa3653' : '#733f38',
                  )
                }
                ball(0, -0.04, 0.21, 0.021, 0.029, 0.021, skin)
              } else if (anger > 0.1)
                for (let s of [-1, 1]) rod(0.024 * s, 0.028, 0.222, 0.137 * s, 0.089, 0.203, 0.019, dark)
              if (i === 4 && happy) {
                box(0, 0.342 + 0.25 * abs(sin(t * 3)), 0, 0.62, 0.043, 0.57, dark)
                tube(0, 0.286, 0, 0.231, 0.232, 0.111, dark)
              } else if (c.hat !== 'None') {
                ball(0, 0.229, 0, 0.246, 0.114, 0.226, c.color)
                if (c.hat === 'Cap') box(0, 0.205, 0.2, 0.37, 0.022, 0.221, c.color)
              }
            },
            0.09 * sin(t * 2),
            0.04 * beat,
            action === 'nod' ? 0.134 * abs(beat) : 0,
          )
        },
        0,
        0,
        run ? 0.054 : 0,
      )
    })
  }

  function cat(c, i, action, t, pose = {}) {
    if (c.type === 'Human') return human(c, i, action, t, pose)

    let n = c.coat,
      col = palette[n],
      mask = ['#17151e', '#dccdc9', '#ad4e1d', '#ba9f89', '#4d4037', '#9d633c', '#40292c', '#282431'][n],
      acc = c.color || red,
      work = action === 'work',
      happy = action === 'dance',
      cry = action === 'sad',
      clap = action === 'clap',
      wave = sin(t * 8),
      beat = sin(t * 5),
      blink = t % 4.5 > 0.0 && t % 4.5 < 0.115
    let phase = pose.phase ?? t * 2.1,
      run = action === 'run',
      dance = happy || pose.cheer,
      hold = pose.hold,
      pass = pose.pass
    let bounce = dance ? rig.spring((t * 1.04) % 1, 0.253) : 0,
      bob = pose.fixed ? 0 : run ? 0.041 * abs(sin(phase * T)) : dance ? max(0, bounce) : 0.012 * beat
    let dip = min(bounce, 0) + (pose.dip || 0)

    let cloth = [brass, '#3d8b89', '#b45531', '#557468', '#772e56'][i]
    at(
      0,
      bob,
      0,
      () => {
        for (let side of [-1, 1]) {
          let swing = side * sin(phase * T),
            step = run ? rig.foot(phase, side) : 0
          let fz = 0.095 + (run ? swing * 0.211 : dance ? 0.118 * side * beat : 0),
            fy = 0.148 + step + (pose.tuck || 0) + (dance ? max(0, bounce) * 0.18 : 0)
          let xx = side * (0.174 + (dance ? 0.035 * beat : 0))
          rod(side * 0.14, 0.36 + dip, 0, xx, fy, fz, 0.166, col)
          at(xx, fy, fz, () => ball(0, 0, 0, 0.145, 0.149, 0.178, col), 0, 0, run ? 0.36 * swing : 0)
        }
        for (let a = 0; a < 8; a++) {
          let tail = (q) => [
            -0.218 - 0.078 * q,
            0.32 + 0.014 * q * q + 0.06 * sin(t * 4 - q * 0.51),
            -0.124 - 0.046 * q + 0.06 * sin(t * 3 - q * 0.43),
          ]
          rod(...tail(a), ...tail(a + 1), 0.102, col)
          ball(...tail(a + 1), 0.067, 0.064, 0.067, col, 6)
        }
        let parent = M
        M = M.slice()
        let stretch = dip * 0.72 + 0.058 * sin(bounce * PI)
        for (let a = 0; a < 9; a++) M[a] *= a % 3 === 1 ? 1 + stretch : 1 - stretch * 0.44
        at(
          0,
          dip,
          0,
          () => {
            ball(0, 0.46, 0, 0.382, 0.38, 0.29, col, 12)
            if (n === 4 || n === 7 || n === 3) ball(0, 0.44, 0.198, 0.21, 0.23, 0.102, cream)
            garment(c, acc)
            // The brass compass, woven trim and goggles are the companions' travel kit.
            let ribbon = c.neck === 'None' ? cloth : acc
            tube(0, 0.635, 0, 0.369, 0.35, 0.089, ribbon, 16)
            if (c.neck === 'Tie') box(0, 0.458, 0.3, 0.085, 0.29, 0.039, acc)
            else if (c.neck === 'Bow tie') {
              for (let s of [-1, 1]) ball(s * 0.096, 0.585, 0.338, 0.096, 0.074, 0.05, acc)
            } else if (c.neck === 'Scarf')
              at(0.11, 0.49, 0.3, () => box(0, 0, 0, 0.127, 0.31, 0.053, acc), 0, 0.37)
            else {
              ball(0, 0.54, 0.333, 0.093, 0.093, 0.04, brass)
              ball(0, 0.54, 0.366, 0.068, 0.068, 0.017, '#f9d379')
              rod(-0.03, 0.5, 0.384, 0.03, 0.58, 0.384, 0.016, dark)
            }
            if (binding) paws(col, t)
            else
              for (let s of [-1, 1]) {
                let hand = work && s === 1,
                  dx = clap ? s * (0.133 + 0.21 * (1 + sin(t * 15)) * 0.5) : hand ? 0.57 : s * 0.68,
                  dy = clap
                    ? 0.58
                    : hand
                      ? 0.65 + 0.14 * wave
                      : happy
                        ? 0.96 + 0.18 * beat * s
                        : cry
                          ? 0.32
                          : 0.445 + 0.035 * beat,
                  dz = clap ? 0.59 : hand ? 0.42 : 0.08
                let grip = hold && s === 1,
                  offer = pass && s === -1
                if (run) {
                  dx = s * 0.462
                  dy = 0.42 + 0.094 * cos(phase * T)
                  dz = 0.19 - s * 0.292 * sin(phase * T)
                }
                if (grip || offer) {
                  let reach = pose.reach ?? 1
                  dx = mix(dx, 0.59 * s, reach)
                  dy = mix(dy, 0.72, reach)
                  dz = mix(dz, 0.39, reach)
                  if (grip) {
                    dx -= 0.041 * pose.raise
                    dy += pose.raise * (0.29 + 0.042 * beat)
                    dz += 0.072 * pose.raise
                  }
                }
                let len = Math.hypot(dx - 0.293 * s, dy - 0.56, dz),
                  bend = rig.bend(len, 0.32)
                let ex = (dx + 0.293 * s) * 0.5 + s * 0.056,
                  ey = (dy + 0.56) * 0.5 - bend * 0.59,
                  ez = dz * 0.5 - 0.023
                let sleeve =
                  c.outfit && c.outfit !== 'None'
                    ? c.outfit === 'Varsity'
                      ? cream
                      : ['Tuxedo', 'Gown'].includes(c.outfit)
                        ? dark
                        : acc
                    : col
                rod(0.293 * s, 0.56, 0, ex, ey, ez, 0.171, sleeve)
                ball(ex, ey, ez, 0.108, 0.101, 0.11, sleeve, 7)
                rod(ex, ey, ez, dx, dy, dz, 0.162, col)
                if ((grip && pose.owns) || (offer && pose.owns)) {
                  let turn = grip ? pose.raise * 0.64 : 0
                  at(
                    dx,
                    dy,
                    dz,
                    () => at(0.275 * s, 0, 0, degree),
                    0,
                    turn + (grip ? 0.064 * pose.raise * sin(t * 6 - 0.43) : 0),
                  )
                }
                ball(dx, dy, dz, 0.134, 0.124, 0.124, col)
                if (grip || offer)
                  for (let h = -1; h <= 1; h++)
                    ball(dx + h * 0.055, dy + 0.056, dz + 0.089, 0.039, 0.053, 0.043, col, 7)
                if (hand) {
                  rod(dx, dy - 0.08, dz, dx + 0.12, dy + 0.32, dz, 0.058, brass)
                  box(dx + 0.12, dy + 0.32, dz, 0.33, 0.129, 0.145, iron)
                  box(dx + 0.27, dy + 0.32, dz, 0.05, 0.15, 0.16, '#92a0a0')
                }
              }
            at(
              0,
              1.186 + (work ? 0.04 * wave : 0),
              0,
              () => {
                for (let s of [-1, 1]) {
                  let x = s * (n === 5 ? 0.75 : 0.635) + 0.032 * sin(t * 4 + s) - s * anger * 0.092
                  let ear = n === 6 ? mask : col
                  face(
                    [
                      [s * 0.25, 0.39, 0.23],
                      [x, 0.58, -0.05],
                      [s * 0.54, 0.018, 0.28],
                    ],
                    ear,
                  )
                  face(
                    [
                      [s * 0.25, 0.39, 0.23],
                      [x, 0.58, -0.05],
                      [s * 0.49, 0.03, -0.3],
                    ],
                    ear,
                  )
                  face(
                    [
                      [s * 0.54, 0.018, 0.28],
                      [x, 0.58, -0.05],
                      [s * 0.49, 0.03, -0.3],
                    ],
                    ear,
                  )
                  face(
                    [
                      [s * 0.36, 0.39, 0.204],
                      [x * 0.94, 0.503, 0.015],
                      [s * 0.54, 0.17, 0.24],
                    ],
                    n === 0 ? '#49343f' : '#e09c93',
                  )
                }
                let base = rgb(col),
                  stripes = rgb(mask)
                ball(
                  0,
                  0,
                  0,
                  n === 3 ? 0.69 : 0.625,
                  0.56,
                  0.535,
                  (x, y, z) => {
                    if (n === 6 && z > 0.6 && y < 0.42) return blend(base, stripes, cl((z - 0.6) * 4.6))
                    if (n === 7 && y > 0.22 && abs(x) > 0.09) return x < 0 ? stripes : rgb('#d27735')
                    if (
                      [2, 4, 5].includes(n) &&
                      ((y > 0.52 && abs(sin(x * 11)) < 0.56 && abs(x) < 0.44) ||
                        (abs(x) > 0.72 && abs(y) < 0.25 && sin(y * 32) > 0))
                    )
                      return stripes
                    if (n === 4 && abs(x) < 0.37 * max(0, 0.23 - y)) return rgb(cream)
                    return base
                  },
                  24,
                )
                if (n === 3)
                  for (let s of [-1, 1])
                    for (let a = 0; a < 4; a++)
                      at(
                        s * (0.53 - 0.026 * a),
                        -0.03 - a * 0.091,
                        0.04,
                        () => tube(0, 0, 0, 0.16, 0.008, 0.33, col, 7),
                        0,
                        -s * 1.91,
                      )
                for (let s of [-1, 1]) {
                  let x = 0.254 * s,
                    y = -0.015
                  if (anger > 0.015)
                    rod(
                      x - 0.14 * s,
                      0.16 - 0.058 * anger,
                      0.55,
                      x + 0.111 * s,
                      0.16 + 0.046 * anger,
                      0.508,
                      0.049 * anger,
                      '#110d1b',
                    )
                  if (blink || happy || clap || cry) {
                    for (let a = 0; a < 6; a++)
                      rod(
                        x - 0.115 + a * 0.038,
                        y + 0.054 * sin((a * PI) / 6),
                        0.521,
                        x - 0.115 + (a + 1) * 0.038,
                        y + 0.054 * sin(((a + 1) * PI) / 6),
                        0.521,
                        0.026,
                        cry ? cyan : '#100e1a',
                      )
                    if (cry) {
                      let l = 0.13 + ((t * 1.4) % 1) * 0.18
                      rod(x, y, 0.51, x, y - l, 0.49, 0.022, '#3dbef9')
                      ball(x, y - l, 0.49, 0.024, 0.044, 0.025, cyan)
                    }
                  } else {
                    ball(x, y, 0.474, 0.147, 0.15, 0.062, n === 1 ? '#70c8dd' : '#cebd74', 14, 0.79)
                    ball(x, y + 0.013, 0.492, 0.133, 0.138, 0.062, '#0c0811', 16, 0.92)
                    ball(x - 0.035, y + 0.054, 0.552, 0.032, 0.032, 0.012, white, 8, 1.25)
                    ball(x + 0.042, y - 0.049, 0.548, 0.012, 0.012, 0.01, white, 6, 1)
                  }
                  if (c.mascara) {
                    for (let q = 0; q < 3; q++)
                      rod(
                        x + s * (0.074 + 0.032 * q),
                        y + 0.123 - 0.021 * q,
                        0.528,
                        x + s * (0.103 + 0.05 * q),
                        y + 0.185 - 0.028 * q,
                        0.537,
                        0.021,
                        '#130c18',
                      )
                  }
                  if (c.makeup) rod(x - 0.109, 0.132, 0.503, x + 0.11, 0.14, 0.51, 0.029, acc)
                  if (c.blush || c.makeup)
                    ball(0.362 * s, -0.174, 0.421, 0.085, 0.042, 0.027, '#ea8290', 8, 0.95)
                }
                ball(0, -0.176, 0.526, 0.059, 0.036, 0.032, n === 0 ? '#634e54' : '#b76867', 10)
                if (mouth > 0.015) {
                  ball(0, -0.266, 0.502, 0.083, 0.026 + 0.079 * mouth, 0.044, '#341527')
                  ball(0, -0.282 - 0.03 * mouth, 0.538, 0.047, 0.022 * mouth, 0.013, '#d57880')
                }
                rod(0, -0.195, 0.535, 0, -0.238, 0.511, 0.014, '#241922')
                for (let s of [-1, 1])
                  rod(
                    0,
                    -0.238,
                    0.511,
                    0.055 * s,
                    cry ? -0.268 : -0.238 - 0.066 * anger,
                    0.492,
                    0.015,
                    '#241922',
                  )
                if (i === 4 && happy) {
                  at(
                    0,
                    0.612 + 0.39 * abs(sin(t * 2)),
                    0,
                    () => {
                      box(0, 0, 0, 0.98, 0.056, 0.98, '#1d2343')
                      tube(0, -0.068, 0, 0.391, 0.39, 0.138, '#303051')
                      rod(0.37, 0, 0.39, 0.39, -0.315, 0.41, 0.029, gold)
                    },
                    0.59,
                    0.14 * wave,
                  )
                } else if (c.hat === 'Cap') {
                  ball(0, 0.485, 0, 0.446, 0.192, 0.423, acc)
                  ball(0, 0.426, 0.38, 0.414, 0.038, 0.23, acc)
                  ball(0, 0.542, 0.41, 0.069, 0.065, 0.022, cream)
                } else if (c.hat === 'Headband') {
                  for (let q = 0; q < 14; q++)
                    rod(
                      0.56 * cos((q * PI) / 14),
                      0.49 * sin((q * PI) / 14) + 0.062,
                      0.237,
                      0.56 * cos(((q + 1) * PI) / 14),
                      0.49 * sin(((q + 1) * PI) / 14) + 0.062,
                      0.237,
                      0.073,
                      acc,
                    )
                } else if (c.hat === 'Bow') {
                  for (let s of [-1, 1]) ball(0.434 + s * 0.12, 0.385, 0.329, 0.142, 0.118, 0.078, acc)
                  ball(0.434, 0.385, 0.398, 0.075, 0.081, 0.064, acc)
                } else if (c.hat === 'Flower') {
                  for (let a = 0; a < 6; a++)
                    ball(
                      0.413 + 0.119 * cos((a * T) / 6),
                      0.368 + 0.11 * sin((a * T) / 6),
                      0.35,
                      0.079,
                      0.079,
                      0.05,
                      acc,
                    )
                  ball(0.413, 0.37, 0.41, 0.069, 0.069, 0.05, gold)
                } else if (c.hat === 'Beret')
                  at(
                    0,
                    0.482,
                    0.01,
                    () => {
                      ball(0, 0, 0, 0.52, 0.159, 0.42, acc)
                      ball(0, 0.16, 0, 0.052, 0.04, 0.046, acc)
                    },
                    0,
                    -0.21,
                  )
                else if (c.hat === 'Crown') {
                  tube(0, 0.568, 0, 0.241, 0.297, 0.14, acc)
                  for (let a = 0; a < 6; a++)
                    tube(0.23 * cos((a * T) / 6), 0.694, 0.23 * sin((a * T) / 6), 0.08, 0, 0.17, acc, 5)
                } else if (i === 2) {
                  for (let s of [-1, 1]) {
                    ball(s * 0.16, 0.36, 0.387, 0.162, 0.108, 0.056, brass)
                    ball(s * 0.16, 0.36, 0.422, 0.125, 0.082, 0.046, '#336377')
                  }
                }
              },
              work ? 0.29 : 0,
              anger > 0.02
                ? tilt + 0.021 * anger * sin(22 * t)
                : happy
                  ? 0.185 * wave
                  : cry
                    ? 0.08 * beat
                    : 0.025 * beat,
              binding
                ? 0.18 + binding.pull * 0.108
                : work
                  ? 0.105 + 0.081 * wave
                  : action === 'nod'
                    ? 0.24 * abs(wave)
                    : cry
                      ? 0.19
                      : 0,
            )
          },
          run ? 0.066 * sin(phase * T) : 0,
          run ? 0.046 * cos(phase * T) : 0,
          run ? 0.115 : 0,
        )
        M = parent
      },
      happy ? 0.34 * sin(4 * t) : 0,
      happy ? 0.085 * beat : 0,
    )
  }
  function model(i, id) {
    if (i === 0) {
      switch (id) {
        case 0:
          tube(0, 0.25, 0, 0.41, 0.23, 0.47, iron)
          tube(0, 0.056, 0, 0.414, 0.415, 0.065, brass)
          for (let q = 0; q < 9; q++)
            rod(
              0.39 * cos((q * T) / 9),
              0.07,
              0.39 * sin((q * T) / 9),
              0.22 * cos((q * T) / 9),
              0.46,
              0.22 * sin((q * T) / 9),
              0.038,
              brass,
            )
          break
        case 1:
          tube(0, 0.58, 0, 0.33, 0.484, 0.32, red)
          tube(0, 0.717, 0, 0.51, 0.51, 0.08, dark)
          tube(0, 0.51, 0, 0.421, 0.421, 0.055, cyan, 16, 1.2)
          break
        case 2:
          tube(0, 1.34, 0, 0.476, 0.476, 1.18, cream, 20)
          for (let y of [0.91, 1.76]) tube(0, y, 0, 0.49, 0.49, 0.067, red, 20)
          for (let j = 0; j < 8; j++)
            box(0.48 * cos((j * PI) / 4), 1.31, 0.48 * sin((j * PI) / 4), 0.021, 0.64, 0.025, brass)
          break
        case 3:
        case 4: {
          let s = id === 3 ? -1 : 1
          for (let z of [-0.17, 0.17]) {
            face(
              [
                [s * 0.38, 0.59, z],
                [s * 0.38, 1.47, z],
                [s * 0.89, 0.44, z],
                [s * 0.89, 0, z],
              ],
              red,
            )
            rod(s * 0.88, 0.05, z, s * 0.88, 0.48, z, 0.084, iron)
            rod(s * 0.4, 1.43, z, s * 0.896, 0.445, z, 0.064, brass)
          }
          break
        }
        case 5:
          tube(0, 2.178, 0, 0.484, 0.475, 0.51, red, 20)
          for (let q = 0; q < 10; q++)
            at(
              0,
              2.16,
              0,
              () => {
                box(0, 0, 0.474, 0.17, 0.19, 0.042, iron)
                box(0, 0, 0.5, 0.13, 0.09, 0.025, cyan, 1.1)
              },
              (q * T) / 10,
            )
          break
        case 6:
          tube(0, 2.66, 0, 0.47, 0.36, 0.49, cream, 20)
          ball(0, 2.64, 0.421, 0.216, 0.216, 0.075, brass)
          ball(0, 2.64, 0.45, 0.17, 0.17, 0.08, '#226283')
          lamp(-0.037, 2.68, 0.53, 0.032, cyan)
          break
        case 7:
          tube(0, 3.24, 0, 0.368, 0.035, 0.678, red, 20)
          rod(0, 3.49, 0, 0, 3.78, 0, 0.029, brass)
          lamp(0, 3.782, 0, 0.046, '#ff6e55')
          break
        default:
          lamp(0.51 * cos(id * 2.4), 1 + ((id * 0.057) % 0.66), 0.51 * sin(id * 2.4), 0.03, gold)
      }
    } else if (i === 1) {
      switch (id) {
        case 0:
          box(0, 0.23, 0, 2.35, 0.32, 0.49, '#743d30')
          box(0, 0.075, 0, 2.12, 0.15, 0.25, iron)
          break
        case 1:
          for (let a = 0; a < 4; a++)
            box(
              0.04 * a,
              0.398 + 0.099 * a,
              0,
              2.49 + 0.214 * a,
              0.097,
              0.8 + 0.106 * a,
              a % 2 ? '#984833' : '#ac5b37',
            )
          break
        case 2:
          box(0.16, 0.79, 0, 3.29, 0.122, 1.2, brass)
          for (let s of [-1, 1]) {
            rod(-1.39, 0.99, s * 0.55, 1.72, 0.99, s * 0.55, 0.035, cream)
            for (let q = -1.3; q < 1.7; q += 0.5) rod(q, 0.8, s * 0.55, q, 0.99, s * 0.55, 0.03, cream)
          }
          break
        case 3:
          box(-0.72, 1.08, 0, 0.94, 0.486, 0.79, cream)
          box(-0.72, 1.35, 0, 1.07, 0.105, 0.935, red)
          for (let s of [-1, 1])
            for (let a of [-1, -0.74, -0.48]) box(a, 1.12, s * 0.401, 0.18, 0.18, 0.023, gold, 1)
          break
        case 4:
          tube(0.09, 2.17, 0, 0.06, 0.039, 2.67, brass)
          lamp(0.09, 3.56, 0, 0.05, fire)
          break
        case 5:
          box(0.09, 1.51, 0, 2.62, 0.076, 0.08, brass)
          rod(-1.41, 0.85, 0, 0.09, 3.43, 0, 0.017, cream)
          rod(1.74, 0.8, 0, 0.09, 3.43, 0, 0.017, cream)
          break
        case 6:
          face(
            [
              [0.03, 1.58, 0],
              [0.03, 3.29, 0],
              [-1.13, 1.58, 0.16],
            ],
            cream,
          )
          break
        case 7:
          face(
            [
              [0.16, 1.58, 0],
              [0.16, 3.2, 0],
              [1.25, 1.58, 0.12],
            ],
            '#ec9557',
          )
          face(
            [
              [0.1, 3.48, 0],
              [0.1, 3.21, 0],
              [-0.49, 3.37, 0],
            ],
            red,
          )
          break
        default:
          lamp(-1.4 + (id % 16) * 0.19, 1, 0.53, 0.04, gold)
      }
    } else if (i === 2) {
      switch (id) {
        case 0:
          for (let s of [-1, 1]) {
            rod(0.52, 0.74, 0, 0.58, 0.19, 0.47 * s, 0.068, iron)
            ball(0.58, 0.19, 0.47 * s, 0.187, 0.19, 0.084, dark)
            ball(0.58, 0.19, 0.52 * s, 0.085, 0.085, 0.048, brass)
          }
          ball(-1.18, 0.31, 0, 0.124, 0.129, 0.066, dark)
          break
        case 1:
          ball(0, 0.803, 0, 1.68, 0.45, 0.4, cream, 16)
          ball(1.226, 0.806, 0, 0.44, 0.38, 0.364, red)
          break
        case 2:
          face(
            [
              [-1.56, 0.8, 0],
              [-1.79, 1.63, 0],
              [-1.47, 1.63, 0],
              [-0.86, 0.851, 0],
            ],
            red,
          )
          box(-1.21, 0.85, 0, 0.57, 0.064, 1.5, red)
          break
        case 3:
        case 4: {
          let s = id === 3 ? -1 : 1
          at(
            0.05,
            0.76,
            s * 1.19,
            () => {
              box(0, 0, 0, 0.779, 0.096, 2.38, '#d8c491')
              box(0, 0.009, s * 1.11, 0.784, 0.103, 0.17, red)
            },
            -0.13 * s,
          )
          break
        }
        case 5:
          ball(0.12, 1.147, 0, 0.527, 0.293, 0.305, '#316081', 14)
          rod(0.26, 1.401, 0, 0.26, 1.15, 0.31, 0.035, brass)
          break
        case 6:
          at(
            1.71,
            0.798,
            0,
            () => {
              box(0, 0, 0, 0.06, 1.475, 0.116, iron)
              ball(0.067, 0, 0, 0.176, 0.118, 0.118, brass)
            },
            0,
            0,
            now * 13,
          )
          break
        case 7:
          for (let s of [-1, 1]) lamp(-0.09, 0.792, s * 2.35, 0.067, s === 1 ? '#f94b39' : cyan)
          break
        default:
          lamp(-1.2 + (id % 12) * 0.178, 0.87, 0.38, 0.037, cyan)
      }
    }
  }
  function skyline(seed = 0) {
    for (let j = -8; j <= 8; j++) {
      let x = j * 2.48,
        h = 2 + rand(j + 39 + seed) * 11,
        z = -11 - rand(j + 400) * 7
      box(x, h / 2, z, 2.48, h, 3, '#28344b')
      box(x, h, z, 1.43, 0.62, 1.6, iron)
      if (j % 2 === 0) {
        rod(x, h, z, x, h + 1.6, z, 0.071, iron)
        lamp(x, h + 1.6, z, 0.059, '#ef4f46')
      }
      for (let a = 0; a < 3; a++)
        for (let b = 1; b < h; b += 0.86)
          if (rand(j * 102 + a * 7 + b + seed) > 0.39)
            box(
              x + (a - 1) * 0.64,
              b,
              z + 1.52,
              0.386,
              0.3,
              0.05,
              rand(a + j + b) > 0.5 ? '#d69463' : '#549fb7',
              0.88,
            )
    }
  }
  function yard(i, t) {
    skybox('#121631', '#694a62', 114)
    skyline(44)
    // Night workshop. Wet slate slabs, cable runs, steel gantries and a loading bay.
    box(0, -0.18, 0, 29, 0.26, 20, '#101622')
    for (let x = -6; x <= 6; x++)
      for (let z = -6; z < 6; z++)
        box(
          x * 1.44,
          -0.044,
          z * 1.09,
          1.423,
          0.078,
          1.073,
          blend('#172130', '#44475b', rand(11 * x + 37 * z) * 0.58),
        )
    for (let s of [-1, 1]) {
      let x = s * 5.4
      box(x, 2.72, -1.61, 2.16, 5.46, 10, '#353346')
      for (let u = -4; u <= 3; u++) {
        box(s * 4.296, 2.29, u, 0.14, 4.57, 0.14, iron)
        box(s * 4.197, 3.59, u, 0.11, 0.66, 0.71, '#151d27')
        box(s * 4.12, 3.61, u, 0.06, 0.509, 0.54, u % 2 ? fire : '#367288', 0.79)
      }
      for (let a = 0; a < 3; a++) box(s * 4.222, 0.66 + 0.18 * a, -1.9, 0.2, 0.118, 8, brass)
      box(s * 3.72, 2.61, -3.4, 0.21, 5.27, 0.21, iron)
      for (let a = 0; a < 5; a++) rod(s * 3.7, a, -3.37, s * 3.38, a + 1, -3.37, 0.09, iron)
      box(s * 3.41, 2.61, -3.4, 0.15, 5.27, 0.15, iron)
      box(s * 3.54, 3.48, -3.15, 0.086, 2.355, 0.105, s === 1 ? cyan : '#ff6043', 1.21)
      for (let y of [2.61, 3.56, 4.44]) glow(s * 3.54, y, -3, 1.334, s === 1 ? cyan : '#ff6043', 0.37)
      for (let a = 0; a < 8; a++)
        box(
          s * 3.5,
          0.004,
          -3.32 + a * 0.69,
          0.043 + rand(a) * 0.161,
          0.006,
          0.61,
          s === 1 ? '#245362' : '#7b413c',
          0.7,
        )
    }
    for (let b = 0; b < 3; b++)
      for (let a = 0; a < 14; a++) {
        let y = (q) => 5.15 + b * 0.34 - 1.21 * sin((PI * q) / 14)
        rod(-6 + a * 0.86, y(a), -5.3 + b * 0.7, -6 + (a + 1) * 0.86, y(a + 1), -5.3 + b * 0.7, 0.027, dark)
        if (!b && a % 2 === 0) lamp(-6 + a * 0.86, y(a) - 0.09, -5.3, 0.072, gold)
      }
    box(0, 1.04, -5.4, 11, 2.08, 1.4, '#263241')
    for (let a = -4; a <= 4; a++) box(a, 1.1, -4.63, 0.85, 1.69, 0.13, iron)
    box(-1.8, 2.82, -4.8, 3.09, 1.06, 0.2, '#251f2a')
    text3('T E M P O', -1.8, 2.85, -4.635, 0.386, '#ffad79')
    for (let v of [-1, 1]) {
      box(-1.8, 2.84 + v * 0.41, -4.67, 2.92, 0.025, 0.05, fire, 1.25)
      glow(-1.8, 2.84 + v * 0.41, -4.54, 1.95, '#f95233', 0.206)
    }
    for (let a = 0; a < 5; a++) {
      let x = -3.07 + (a % 3) * 0.83,
        y = 0.42 + floor(a / 3) * 0.82,
        z = -1.76
      box(x, y, z, 0.804, 0.806, 0.82, '#604b47')
      for (let s of [-1, 1]) box(x + s * 0.272, y, z + 0.425, 0.063, 0.802, 0.038, iron)
      box(x, y + 0.19, z + 0.429, 0.28, 0.113, 0.024, brass)
    }
    for (let q = -3; q <= 3; q++) box(q * 1.29, 0.004, 2, 0.86, 0.012, 0.057, '#b9874f')
    tube(1, 0.063, 0, 1.96, 1.9, 0.119, dark, 24)
    tube(1, 0.146, 0, 1.84, 1.84, 0.069, '#50606d', 24)
    for (let a = 0; a < 18; a++) {
      let b = (a * T) / 18
      at(
        1 + 1.81 * cos(b),
        0.182,
        1.81 * sin(b),
        () => box(0, 0, 0, 0.083, 0.021, 0.313, a % 3 === 0 ? cyan : '#d99149', 1),
        -b,
      )
    }
    for (let b of [-1, 1]) {
      box(1 + 1.97 * b, 2, -1.64, 0.128, 4, 0.12, iron)
      box(1 + 1.97 * b, 1.74, -1.56, 0.048, 2.61, 0.04, '#ffad6a', 1)
    }
    box(1, 4.08, -1.63, 4.32, 0.18, 0.22, iron)
    box(1, 3.969, -1.52, 3.72, 0.04, 0.048, '#fcbd83', 1)
    for (let a = 0; a < 5; a++) glow(-0.79 + 0.899 * a, 3.944, -1.49, 0.88, '#ff883c', 0.42)
    for (let a = 0; a < 32; a++) {
      let x = rand(a + 414) * 8 - 4
      box(
        x,
        0.007,
        rand(a + 711) * 3 + 0.12,
        0.09 + rand(a) * 0.454,
        0.009,
        0.035,
        a % 3 ? '#345064' : '#724b48',
      )
    }
    for (let a of [-2.89, 3.26]) {
      box(a, 0.71, -0.39, 0.187, 1.44, 0.198, dark)
      lamp(a, 1.46, -0.39, 0.103, a > 0 ? cyan : fire)
    }
  }
  function riyadh(t) {
    for (let a = -17; a <= 17; a++) {
      let x = a * 1.03,
        h = 0.55 + rand(a + 48) * 2.44,
        z = -10 - rand(a + 31) * 3
      box(x, h / 2, z, 1, h, 1.22, '#212338')
      for (let q = 0; q < 4; q++)
        for (let y = 0.22; y < h; y += 0.31)
          if (rand(a + q * 99 + y) > 0.37)
            box(x + 0.2 * q - 0.31, y, z + 0.63, 0.093, 0.074, 0.04, q % 2 ? gold : '#95abe1', 0.91)
    }
    at(-3.55, 0, -6, () => {
      const glass = '#344864',
        light = '#80cfff'
      for (let q = -11; q <= 11; q++) {
        let u = q / 11,
          h = 2.85 + 0.96 * min(1, (Math.cosh(2.07 * u) - 1) / 2.6),
          z = 0.325 * Math.sqrt(max(0.01, 1 - u * u))
        box(0.055 * q, h / 2, 0, 0.056, h, z * 2, blend(glass, '#526e92', 0.42 + 0.36 * sin(q * 0.91)))
        box(0.055 * q, h / 2, z, 0.009, h, 0.012, '#96b3d5', 0.58)
        for (let y = 0.19; y < h - 0.11; y += 0.129)
          if (rand(q * 88 + y) > 0.65)
            box(0.055 * q, y, z + 0.009, 0.044, 0.034, 0.018, rand(y * 57 + q) > 0.44 ? gold : light, 0.88)
        if (abs(q) < 11)
          rod(
            0.055 * q,
            h + 0.01,
            z,
            0.055 * (q + 1),
            2.86 + 0.96 * min(1, (Math.cosh((2.07 * (q + 1)) / 11) - 1) / 2.6),
            0.325 * sqrt(max(0.01, 1 - ((q + 1) / 11) ** 2)),
            0.036,
            light,
            1.44,
          )
      }
      box(0, 3.82, 0, 1.268, 0.095, 0.155, '#798ca4')
      box(0, 3.86, 0.093, 1.27, 0.026, 0.019, white, 1.34)
      for (let q = -6; q <= 6; q++) box(q * 0.092, 3.813, 0.088, 0.067, 0.045, 0.018, cyan, 1)
      for (let s of [-1, 1]) {
        lamp(0.603 * s, 3.88, 0, 0.032, red)
        box(0.612 * s, 1.9, 0, 0.026, 3.8, 0.046, light, 1)
      }
      box(0, 0.156, 0, 2.1, 0.31, 0.9, iron)
      box(0, 0.285, 0.47, 2.13, 0.036, 0.044, gold, 1)
    })
    at(4.53, 0, -7, () => {
      for (let a = 0; a < 17; a++)
        box(0, 0.066 + 0.132 * a, 0, 1.23 - a * 0.051, 0.116, 1 - a * 0.04, '#58627a')
      for (let s of [-1, 1]) rod(0.68 * s, 0, 0.51, 0, 3.77, 0, 0.043, cream, 1)
      ball(0, 2.57, 0, 0.239, 0.239, 0.239, brass, 16)
      glow(0, 2.57, 0.21, 0.57, gold)
      lamp(0, 3.77, 0, 0.027, red)
    })
    for (let a = -6; a <= 6; a++) {
      box(a * 1.29, 0.006, -4.1, 1.29, 0.008, 1.32, '#191d31')
      for (let z of [-4.76, -3.44]) box(a * 1.29, 0.016, z, 1.29, 0.018, 0.031, '#d29c57')
      for (let h = 0; h < 3; h++)
        box(
          a * 1.29 + h * 0.029,
          0.018,
          -3.07 + 0.026 * sin(a),
          0.015,
          0.009,
          0.25 + rand(a + h) * 0.39,
          h === 1 ? '#876450' : '#5b5361',
        )
      box(a * 1.29, 0.015, -4.1, 0.59, 0.008, 0.035, cream)
      if (a % 2 === 0) {
        rod(a * 1.29, 0, -5, a * 1.29, 0.62, -5, 0.026, iron)
        lamp(a * 1.29, 0.62, -5, 0.038, gold)
      }
      for (let s of [-1, 1]) {
        let x = s * (((a * 1.49 + t * 1.7 + 100) % 18) - 9)
        box(x, 0.1, -4.1 + s * 0.32, 0.43, 0.145, 0.185, dark)
        lamp(x + s * 0.207, 0.114, -4 + s * 0.32, 0.032, s > 0 ? white : red)
      }
    }
  }
  function diksam(t) {
    for (let a = -7; a <= 7; a++) {
      let h = 1.16 + rand(a + 51) * 2.61,
        z = -8 + rand(a + 75) * 2
      for (let l = 0; l < 6; l++)
        tube(
          a * 1.49,
          (h * (l + 0.5)) / 6,
          z,
          1.23 - 0.083 * l,
          1.12 - 0.081 * l,
          h / 6 + 0.014,
          l % 2 ? '#b58761' : '#cf9e77',
          7,
        )
    }
    for (let a = 0; a < 31; a++) {
      let x = rand(81 + a) * 8 - 4,
        z = rand(211 + a) * 4 - 2
      if (abs(x) < 1.18) continue
      ball(x, 0.045, z, 0.19, 0.115, 0.17, a % 2 ? '#af8058' : '#867c55', 6)
      for (let s of [-1, 1]) rod(x, 0, z, x + s * 0.105, 0.21, z, 0.032, '#909648')
    }
  }
  function dragon() {
    let bark = '#8b644b'
    tube(0, 0.86, 0, 0.205, 0.105, 1.72, bark, 9)
    for (let a = 0; a < 8; a++)
      at(
        0,
        1.39,
        0,
        () => {
          rod(0, 0, 0, 0.44, 0.51, 0, 0.117, bark)
          rod(0.44, 0.51, 0, 0.81, 0.62, 0, 0.083, bark)
          for (let s of [-1, 1]) {
            rod(0.81, 0.62, 0, 1.13, 0.97, s * 0.232, 0.052, bark)
            rod(0.44, 0.51, 0, 0.61, 1.09, s * 0.135, 0.061, bark)
            ball(1.12, 1.002, s * 0.229, 0.38, 0.158, 0.34, a % 2 ? '#496447' : '#647747', 8)
            ball(0.59, 1.139, s * 0.15, 0.41, 0.169, 0.31, '#72844c', 7)
          }
        },
        (a * PI) / 4,
      )
    ball(0, 2.61, 0, 0.58, 0.179, 0.58, '#788b4e')
  }

  function land(i, place, t) {
    let mars = place === 'Mars',
      sat = place === 'Saturn',
      moon = place === 'The Moon',
      city = place === 'Tokyo' || place === 'Riyadh'
    night = i === 2 || i === 3 || (i === 0 && !mars)
    sun = norm([-0.54, 0.86, 0.36])
    if (i === 0) {
      let dust = worlds[place] || '#8d80ac'
      skybox(mars ? '#462e58' : '#080e25', mars ? '#ffb76c' : dust, 210)
      ball(-3, 5, -9, 2, 2, 2, sat ? '#e2b264' : '#6094de', 20)
      if (sat) at(-3, 5, -9, () => tube(0, 0, 0, 3.65, 3.65, 0.043, gold, 34), 0, -0.25)
      floorTiles(dust)
      for (let q = 0; q < 26; q++) {
        let h = 0.6 + rand(q + 7) * 3
        tube(
          q * 1.13 - 14,
          h / 2 - 0.1,
          -6 - rand(88 + q) * 6,
          2.87,
          0.25 + rand(q),
          h,
          tint(dust, 0.56 + rand(q) * 0.39),
          6,
        )
      }
      for (let q = 1; q < 43; q++) {
        let x = rand(q + 7) * 12 - 6,
          z = rand(q + 89) * 9 - 6,
          s = 0.042 + rand(q) * 0.289
        if (abs(x) < 1.16 && z > -1) continue
        ball(x, 0, z, s, s * 0.64, s * 0.9, tint(dust, 0.52 + rand(q) * 0.62), 6)
      }
      rod(-1.56, 0, 0.15, -1.56, 2.34, 0.15, 0.034, cream)
      for (let a = 0; a < 7; a++)
        box(
          -1.63 - a * 0.135,
          2.06 + 0.052 * sin(a + t * 3),
          0.15,
          0.138,
          0.526,
          0.03,
          a === 3 ? gold : '#225469',
        )
    } else if (i === 1) {
      skybox('#246598', '#ffca93', 0)
      sea(t)
      tube(0, -0.105, 0, 4.3, 4, 0.26, '#e8b67a', 24)
      for (let a = 0; a < 48; a++)
        box(rand(a + 33) * 20 - 10, -0.021, -4.1 - rand(a + 8) * 7, 0.72, 0.023, 0.074, '#8cddd5', 0.9)
      island(place)
      if (place === 'Socotra') diksam(t)
      for (let a of [-1, 1])
        at(a * 3, 0, -1, () => {
          if (place === 'Socotra') return dragon()
          let tree = false
          rod(0, 0, 0, -a * 0.41, 2.55, 0, 0.22, '#7e5540')
          for (let q = 0; q < 8; q++)
            at(
              -a * 0.41,
              2.5,
              0,
              () => {
                if (tree) {
                  rod(0, 0, 0, 0.84, 0.57, 0, 0.094, '#76543e')
                  ball(0.81, 0.69, 0, 0.858, 0.25, 0.624, '#577439')
                } else {
                  face(
                    [
                      [0, 0, 0],
                      [0.8, 0.51, -0.29],
                      [1.9, -0.26, 0],
                      [0.81, 0.53, 0.3],
                    ],
                    '#36734c',
                  )
                  ball(0.23, -0.12, 0, 0.13, 0.17, 0.13, brass)
                }
              },
              (q * PI) / 4,
            )
        })
      for (let a = 0; a < 8; a++) tube(a * 2.56 - 10, 0.24, -10, 2.83, 0.21, 1.44 + rand(a) * 2, '#347777', 8)
    } else if (i === 2 || i === 4) {
      skybox(i === 2 ? '#161335' : '#553e75', city ? '#ac6683' : '#f8a47a', 75)
      if (place === 'Riyadh') riyadh(t)
      else skyline(place.length)
      for (let q = -7; q < 5; q++)
        for (let h = -5; h <= 5; h++)
          box(h * 2, -0.12, q * 1.55, 1.994, 0.24, 1.544, q % 2 ? '#343e56' : '#38425c')
      if (i === 2) {
        cityArt(place)
        evening(place, t)
        for (let x = -6; x <= 6; x++)
          lamp(x, 0.08, -3, 0.055, place === 'Riyadh' ? gold : x % 2 ? cyan : fire)
        if (place === 'Paris')
          for (let s of [-1, 1]) {
            rod(-3 + s * 1.3, 0, -5, -3, 3.61, -5, 0.29, brass)
            rod(-4, 2, -5, -2, 2, -5, 0.12, gold)
          }
        if (place === 'London')
          at(
            -3,
            0,
            -5,
            () => {
              at(3, 0, 5, () => {
                box(-3, 2.35, -5, 1, 4.7, 1, brass)
                tube(-3, 5.41, -5, 0.78, 0.04, 1.61, iron, 4)
                ball(-3, 4, -4.46, 0.39, 0.39, 0.04, gold, 12, 1)
              })
            },
            0,
            0,
            0,
            0.55,
          )
        if (place === 'Tokyo')
          for (let s of [-1, 1]) {
            rod(-3 + s * 1.4, 0, -5, -3, 3.61, -5, 0.18, red)
            for (let a = 0; a < 4; a++) lamp(-3 + s * (1 - a * 0.23), 0.63 * a + 0.65, -5, 0.106, fire)
          }
      } else {
        for (let s of [-1, 1]) {
          for (let a = 0; a < 4; a++) tube(s * (1.85 + a), 2.3, -3, 0.25, 0.22, 4.6, cream)
          box(s * 2.01, 2, -2.66, 0.69, 3.4, 0.1, place === 'Grand Auditorium' ? '#47359f' : '#822554')
        }
        box(0, 3.23, -3, 11, 0.71, 0.8, brass)
        box(0, 0.015, 0, 2.45, 0.028, 9, '#842440')
        text3('GRADUATION', 0, 3.18, -2.53, 0.433, white)
        for (let a = 0; a < 45; a++)
          box(
            rand(a) * 8 - 4,
            (a * 0.93 - t * 0.96 + 5000) % 5,
            -2 + rand(a + 15) * 3,
            0.066,
            0.113,
            0.018,
            a % 2 ? gold : '#fb6984',
            1,
          )
      }
    } else {
      skybox('#0f2238', place === 'Crystal Valley' ? '#8b629d' : '#3e836c', 104)
      if (place === 'Moonlit Woods') ball(-3.2, 3, -6, 0.81, 0.81, 0.81, cream, 16, 1)
      if (place === 'Crystal Valley')
        for (let q = -6; q <= 6; q++)
          at(q * 0.88, 0, -2.6, () => tube(0, 0.79, 0, 0.41, 0.024, 1.93, '#9a80eb', 5), 0, 0.35 * sin(q))
      floorTiles('#264f44')
      for (let a = 0; a < 20; a++) {
        let x = rand(11 + a) * 15 - 7,
          z = -3 - rand(33 + a) * 7
        tube(x, 1, z, 0.22, 0.15, 2, brass)
        tube(x, 2.6, z, 1.66, 0, 4.8, place === 'Crystal Valley' ? '#6c74af' : '#21574d', 6)
      }
      for (let a = 0; a < 28; a++) lamp(rand(a) * 10 - 5, 1.5 + sin(a + t), rand(a + 28) * 6 - 4, 0.022, gold)
    }
  }
  const pivots = [
    [
      [0, 0.25],
      [0, 0.58],
      [0, 1.34],
      [-0.64, 0.73],
      [0.64, 0.73],
      [0, 2.17],
      [0, 2.66],
      [0, 3.24],
    ],
    [
      [0, 0.23],
      [0, 0.55],
      [0, 0.84],
      [-0.72, 1.08],
      [0.09, 2.17],
      [0.09, 2],
      [-0.44, 2.2],
      [0.5, 2.3],
    ],
    [
      [0, 0.35],
      [0, 0.8],
      [-1.3, 1.15],
      [0, 0.76, -1.19],
      [0, 0.76, 1.19],
      [0.12, 1.15],
      [1.71, 0.8],
      [0, 0.79],
    ],
  ]
  function sparks(x, y, z, t) {
    for (let a = 0; a < 10; a++) {
      let q = (t * 2 + rand(a)) % 1
      rod(
        x + 0.33 * q * cos(a * 4),
        y + 0.51 * q - 0.7 * q * q,
        z + q * sin(a) * 0.3,
        x + 0.4 * q * cos(a * 4),
        y + 0.58 * q - 0.7 * q * q,
        z + q * sin(a) * 0.36,
        0.017,
        gold,
        1.6,
      )
    }
    glow(x, y, z, 0.43, fire)
  }
  function thrust(t) {
    tube(0, -0.55, 0, 0.02, 0.31, 1.15 + 0.15 * sin(t * 31), fire, 12, 1.4)
    lamp(0, -0.21, 0, 0.225, gold)
    for (let a = 0; a < 14; a++) {
      let u = (t * 1.3 + rand(a)) % 1
      ball(u * cos(a) * 0.45, -1.96 * u, u * sin(a) * 0.45, 0.064, 0.16, 0.064, fire, 5, 1.3)
    }
  }
  const worlds = {
    Mars: '#b15c3a',
    Mercury: '#97887a',
    Venus: '#d99542',
    Jupiter: '#c88e68',
    Uranus: '#5ed7dd',
    Neptune: '#3256c9',
    Saturn: '#cf9c60',
    'The Moon': '#99989c',
    Pluto: '#8d80ac',
  }
  function sea(t) {
    for (let a = -9; a < 5; a++)
      for (let q = -6; q <= 6; q++)
        box(
          q * 1.91,
          -0.26 + 0.014 * sin(a + t * 2 + q),
          a * 1.47,
          1.92,
          0.29,
          1.48,
          a % 2 ? '#187c92' : '#16748b',
        )
  }
  function floorTiles(color) {
    for (let a = -6; a <= 3; a++)
      for (let q = -5; q <= 5; q++) box(q * 1.41, -0.091, a * 1.36, 1.4, 0.179, 1.35, color)
  }
  function setStage(i, t) {
    if (!i) {
      yard(i, t)
      return
    }
    if (i === 3) {
      skybox('#120e23', '#6a3f40', 38)
      skyline(71)
      floorTiles('#332b30')
      for (let q = -7; q <= 7; q++) {
        box(q, 1.65, -5, 1, 3.3, 0.21, '#502e32')
        for (let j = 0; j < 6; j++) box(q - 0.42 + j * 0.165, 1.65, -4.87, 0.038, 3.28, 0.04, '#713f39')
      }
      for (let s of [-1, 1]) {
        box(s * 4.71, 2, -1, 0.27, 4, 9, iron)
        lamp(s * 3, 3, -3, 0.094, '#fa5030')
        for (let q = 0; q < 2; q++)
          at(
            s * (3.01 + q * 0.21),
            0.6 + q * 1.19,
            -1.38,
            () => {
              box(0, 0, 0, 1.44, 1.16, 1.25, '#74432e')
              for (let u of [-1, 1]) {
                rod(0.67 * u, -0.51, 0.64, -0.67 * u, 0.51, 0.64, 0.078, brass)
                box(0.65 * u, 0, 0.64, 0.075, 1.16, 0.048, brass)
              }
            },
            0.1 * s,
          )
        at(
          s * (1.88 + 0.38 * sin(t * 1.12 + s)),
          0,
          -2.54 + 0.26 * cos(t),
          () => {
            for (let h of [-1, 1]) {
              box(h * 0.156, 0.32, h * sin(t * 4) * 0.095, 0.223, 0.63, 0.29, dark)
              rod(h * 0.32, 1.13, 0, h * 0.39, 0.78, 0.21, 0.21, dark)
            }
            tube(0, 0.94, 0, 0.369, 0.32, 0.77, '#312a38', 8)
            ball(0, 1.57, 0, 0.414, 0.435, 0.41, '#151421')
            box(0, 1.58, 0.37, 0.567, 0.128, 0.062, '#865e55')
            for (let h of [-1, 1]) box(h * 0.118, 1.594, 0.408, 0.08, 0.03, 0.022, white, 1)
            rod(-0.35, 1.31, 0, 0.32, 1.31, 0, 0.112, red)
            lamp(0.38, 0.72, 0.31, 0.052, gold)
          },
          -0.34 * s + 0.45 * sin(t + s),
          0,
          0,
          1.17,
        )
      }
      return
    }
    let port = i === 1
    night = !port
    skybox(port ? '#407599' : '#242849', port ? '#ffc596' : '#e19373', port ? 0 : 52)
    if (port) {
      sea(t)
      for (let q = 0; q < 57; q++)
        box(
          rand(q + 72) * 18 - 9,
          -0.17,
          -rand(q + 23) * 10 + 0.1 * sin(q + t),
          0.48,
          0.027,
          0.067,
          '#75c3cf',
        )
      for (let q = -7; q <= 7; q++) tube(q * 2, 0.28, -11, 2.2, 0.28, 1.37 + rand(q) * 2, '#3e6267', 7)
      for (let q = -11; q <= 10; q++)
        box(q * 0.347, -0.068, 1.43, 0.336, 0.135, 2.28, q % 2 ? '#8d5337' : '#ab734d')
      for (let s of [-1, 1]) {
        for (let q = 0; q < 4; q++) tube(s * 3.45, 0.22, 0.36 + q * 0.73, 0.105, 0.104, 1.04, brass)
        at(5 * s, 0, -4, () => {
          box(0, 1, 0, 3, 2, 2, '#9c4f3a')
          tube(0, 2.4, 0, 2.26, 0.01, 1.16, iron, 4)
          for (let q = -1; q <= 1; q++) box(q, 1, 1.01, 0.49, 0.62, 0.04, gold, 1)
        })
      }
      at(-2.8, 0, -4, () => {
        tube(0, 1.69, 0, 0.57, 0.31, 3.42, cream)
        tube(0, 2.22, 0, 0.43, 0.399, 0.53, red)
        tube(0, 3.4, 0, 0.51, 0.51, 0.144, dark)
        lamp(0, 3.72, 0, 0.254, gold)
        tube(0, 4, 0, 0.483, 0.011, 0.46, red)
      })
    } else {
      floorTiles('#45485a')
      for (let q = -14; q <= 14; q++) {
        box(q * 0.78, 0.011, -3, 0.45, 0.014, 0.09, cream)
        lamp(q * 0.78, 0.071, -3.45, 0.039, cyan)
      }
      for (let s of [-1, 1]) {
        box(s * 4.74, 2, 1, 0.26, 4, 7, iron)
        box(s * 3.08, 0.018, 0, 0.074, 0.031, 7, gold)
      }
      for (let q = -6; q < 6; q++) {
        box(q * 1.15, 0.81, -7, 1.15, 1.6, 1.3, iron)
        box(q * 1.15, 1.12, -6.31, 0.96, 0.36, 0.045, '#f8cf89', 1)
      }
      tube(-3.68, 2, -6, 0.411, 0.336, 4, cream)
      tube(-3.68, 3.75, -6, 0.66, 1.01, 0.78, iron, 8)
      tube(-3.68, 4.31, -6, 0.98, 1, 0.41, cyan, 8, 0.7)
      tube(-3.68, 4.56, -6, 1.08, 1.08, 0.125, iron)
      lamp(-3.68, 4.82, -6, 0.071, red)
    }
    for (let s of [-1, 1]) box(1 + 2.06 * s, 2, -1.72, 0.145, 4, 0.163, iron)
    box(1, 4, -1.72, 4.31, 0.115, 0.24, brass)
    box(1, 0.065, 0, 3.41, 0.226, 1.61, port ? '#6d4532' : iron)
  }
  function seat(i) {
    return [
      [0, 2.34, 0.49, 0.354],
      [0.78, 0.89, 0.27, 0.592],
      [0.12, 1.06, 0.16, 0.451],
    ][i]
  }
  function rider(i, c, t) {
    let [x, y, z, s] = seat(i)
    at(x, y, z, () => cat(c, i, 'nod', t), i ? 0.17 : 0, 0, 0, s)
    if (!i) {
      for (let a = 0; a < 24; a++)
        rod(
          0.29 * cos((a * T) / 24),
          2.733 + 0.29 * sin((a * T) / 24),
          0.69,
          0.29 * cos(((a + 1) * T) / 24),
          2.733 + 0.29 * sin(((a + 1) * T) / 24),
          0.69,
          0.033,
          brass,
        )
    }
    if (i === 2) box(0.12, 1.178, 0.386, 0.68, 0.136, 0.11, '#317195')
  }
  function degree() {
    at(
      0,
      0,
      0,
      () => {
        tube(0, 0, 0, 0.081, 0.081, 0.84, cream, 16)
        for (let v of [-1, 1]) tube(0, v * 0.38, 0, 0.085, 0.085, 0.019, brass)
        tube(0, 0, 0, 0.091, 0.091, 0.117, red)
        ball(0, 0, 0.095, 0.065, 0.065, 0.023, gold)
        for (let v of [-1, 1]) rod(0, 0, 0.075, -0.187, v * 0.067, 0.114, 0.041, red)
      },
      0,
      PI / 2,
    )
  }
  function campus(place, t, c, k, n, preview, step, win, b, end, react, sad) {
    let garden = place === 'Campus Garden',
      hall = place === 'Grand Auditorium',
      rug = garden ? '#2b6662' : hall ? '#453270' : '#8d2842'
    let start = preview ? 0 : step ? k - 1 : k,
      phase = step ? cl(t / end) * (k - start) : 0,
      u = phase % 1,
      move = ease((u - 0.15) / 0.64),
      s = start + floor(phase) + move,
      y = 0.342 * s,
      x = s * 1.08,
      top = n * 0.342,
      finish = n * 1.08
    let walk = win ? ease(b / 2.1) : 0,
      receive = win ? ease((b - 4.14) / 0.66) : 0
    let transfer = win && b >= 3.89,
      reaching = win && b >= 2.02,
      j = win ? cl((b - 4.9) / 1.34) : 0
    let jump = rig.spring(j, 0.512),
      angle = (step ? 0.84 : 0.29) * (1 - ease((b - 1.58) / 0.44)),
      close = win ? ease((b - 1.85) / 1.31) * (1 - ease((b - 4.11) / 0.74)) : 0
    x += walk * 1.49
    let zoom = step && b < 0 ? sin(u * PI) ** 2 : 0
    camera(
      [x - 0.92 + 1.78 * close, 1.91 + y - 0.65 * close, 5.09 - 0.77 * zoom - 2.08 * close],
      [x + 0.28 + 0.585 * close, y + 0.88 - 0.19 * zoom + 0.25 * max(0, jump), 0],
      1.32,
    )
    skybox(garden ? '#5289b5' : '#201c38', garden ? '#ffcf99' : '#a76c59', 35)
    for (let a = max(0, floor(s) - 6); a <= min(n, floor(s) + 6); a++) {
      let h = a * 0.342,
        z = a * 1.08
      box(z, h - 0.89, 0, 1.076, 1.78, 2.52, cream)
      box(z, h + 0.011, 0, 1.074, 0.03, 1.84, rug)
      box(z, h - 0.039, 1.263, 1.077, 0.064, 0.031, gold, 0.94)
      if (a) text3(String(a), z, h - 0.164, 1.29, 0.173, white)
      rod(z - 0.54, h, -1.08, z - 0.54, h + 0.76, -1.08, 0.042, brass)
      rod(z - 0.54, h + 0.76, -1.08, z + 0.54, h + 1.102, -1.08, 0.06, brass)
      if (garden) {
        tube(z, h + 0.85, -4, 0.094, 0.083, 2, brass)
        ball(z, h + 2, -4, 0.91, 0.91, 0.88, '#507049')
      } else {
        box(z, h + 1, -4, 1.09, 5, 0.2, hall ? '#35203c' : '#642538')
        tube(z, h + 1, -3.65, 0.16, 0.16, 4.33, cream, 9)
        lamp(z, h + 2.3, -3.37, 0.089, gold)
      }
    }
    for (let a = -3; a <= -1; a++) box(1.08 * a, -0.35, 0, 1.075, 0.698, 2.52, rug)
    for (let a = -4; a <= -1; a++) {
      tube(a, 1, -4, 0.15, 0.16, 5, cream)
      lamp(a, 2.3, -3.74, 0.079, gold)
    }
    box(-2.7, 1, -4.43, 6.4, 5, 0.25, rug)
    for (let side of [-1, 1]) {
      let px = x + 2.77 * side
      for (let a = 0; a < 6; a++) {
        let h = 1.8 + 0.32 * sin(a * 0.82 + t * 0.55)
        lamp(px + a * 0.35, h + y, -3.27, 0.024, gold)
      }
    }
    at(finish, top, 0, () => {
      box(3, -0.55, 0, 5, 1.1, 3.1, rug)
      box(3, 1.7, -2.44, 5.04, 4, 0.24, rug)
      text3('GRADUATION', 2.29, 2.73, -2.28, 0.332, gold)
      for (let a = 0; a < 8; a++) lamp(0.75 + a * 0.57, 3.21, -2.28, 0.061, gold)
      for (let a = 0; a < 4; a++) {
        for (let side of [-1, 1]) {
          let X = 2.3 + side * (1.65 + 0.146 * a)
          tube(X, 1.6, -2.15, 0.118, 0.119, 3.24, a % 2 ? rug : tint(rug, 0.72), 8)
        }
      }
      contact(3.22, 0.01, 0, 0.68, 0.21)
      at(3.22, 0.035, 0, () =>
        cat({ coat: 1, neck: 'Tie', hat: 'Beret', outfit: 'Gown', color: dark }, 4, 'nod', t, {
          fixed: true,
          pass: !transfer || b < 4.55,
          reach: 1 - ease((b - 4.05) / 0.48),
          owns: !transfer,
        }),
      )
    })
    let air = rig.jump(move, 0.32) + max(jump, 0),
      stride = (walk > 0 && walk < 1) || (move > 0 && move < 1)
    contact(x, y + 0.04, 0.02, 0.67 + air * 0.17, 0.227, 0.66 - air * 0.64)
    at(
      x,
      y + 0.035 + air,
      0,
      () =>
        cat(c, 4, react || (sad ? 'sad' : stride ? 'run' : transfer ? 'nod' : 'idle'), t, {
          phase: walk * 2 + move,
          fixed: reaching,
          hold: reaching,
          reach: ease((b - 2.4) / 1.24),
          raise: receive,
          owns: transfer,
          dip: min(jump, 0) - (step && b < 0 ? 0.058 * (arc(u / 0.15, 1) + arc((u - 0.79) / 0.21, 1)) : 0),
          tuck: air * 0.11,
        }),
      angle,
    )
    present(win ? (b - 6.27) * 3 : 0)
  }
  function evening(place, t) {
    const pink = '#ff7f9f',
      ivory = '#ffe1aa'
    const accent = {
      Riyadh: gold,
      Tokyo: pink,
      Paris: ivory,
      London: '#ff6962',
      Dubai: cyan,
      'New York': '#89abff',
      Cairo: '#e8af60',
      Sydney: '#97fffd',
      'Kuala Lumpur': '#8299ff',
    }[place]
    const sign = (name, x, y, z, w, color) => {
      box(x, y, z, w, 0.345, 0.078, '#202237')
      box(x, y - 0.17, z + 0.052, w, 0.017, 0.021, color, 1.3)
      text3(name, x, y - 0.009, z + 0.062, 0.176, color)
    }
    for (let a = -6; a <= 6; a++) {
      let x = 1.24 * a
      box(x, 0.012, -2.15, 0.84, 0.012, 0.023, accent, 1)
      if (a % 3 === 0) {
        rod(x, 0, -3.55, x, 1.54, -3.55, 0.04, dark)
        rod(x, 1.54, -3.55, x + 0.184, 1.62, -3.55, 0.044, dark)
        lamp(x + 0.18, 1.61, -3.55, 0.05, ivory)
      }
      for (let n = 0; n < 3; n++)
        box(
          x + 0.07 * n,
          0.017,
          -1.72 + 0.14 * sin(n + a),
          0.022,
          0.014,
          0.105 + rand(a + n) * 0.38,
          blend('#303447', accent, 0.39),
          0.9,
        )
    }
    sign(place.toUpperCase(), -2.13, 1.41, -2.3, 2.17, accent)
    at(4.55, 0, -5.3, () => {
      if (place === 'Tokyo') {
        for (let a = 0; a < 5; a++) {
          box(a * 0.61 - 1.2, 1.4, -0.4, 0.59, 2.81, 0.54, '#272744')
          for (let q = 0; q < 5; q++)
            box(
              a * 0.61 - 1.2,
              q * 0.48 + 0.34,
              -0.096,
              0.42,
              0.186,
              0.044,
              [pink, cyan, gold][(a + q) % 3],
              0.85,
            )
        }
        for (let s of [-1, 1]) rod(1.11 * s, 0, 0, 0.98 * s, 2.74, 0, 0.158, red)
        box(0, 2.42, 0, 2.84, 0.133, 0.27, red)
        box(0, 2.84, 0, 3.22, 0.215, 0.41, dark)
        for (let s of [-1, 1]) lamp(s * 0.79, 2.05, 0, 0.146, fire)
      } else if (place === 'London' || place === 'Paris') {
        let wheel = place === 'London'
        if (wheel) {
          for (let k = 0; k < 28; k++) {
            let a = (k * T) / 28 + t * 0.048,
              b = a + T / 28
            let pt = (A) => [1.36 * cos(A), 1.84 + 1.36 * sin(A), 0]
            rod(...pt(a), ...pt(b), 0.056, cream, 1)
            if (!(k % 2)) {
              rod(0, 1.84, 0, ...pt(a), 0.022, cream)
              lamp(...pt(a), 0.066, accent)
            }
          }
          for (let s of [-1, 1]) rod(0, 1.84, 0, s * 0.74, 0, 0, 0.103, cream)
        } else {
          for (let x of [-1, 1]) box(x, 1, 0, 0.916, 2, 1, cream)
          box(0, 2.14, 0, 2.96, 0.671, 1, cream)
          box(0, 2.57, 0, 3.14, 0.146, 1.06, gold)
          for (let q = 0; q < 12; q++)
            rod(
              0.63 * cos((q * PI) / 12),
              1.38 + 0.63 * sin((q * PI) / 12),
              0.45,
              0.63 * cos(((q + 1) * PI) / 12),
              1.38 + 0.63 * sin(((q + 1) * PI) / 12),
              0.45,
              0.13,
              brass,
            )
        }
      } else if (place === 'New York') {
        for (let q = -4; q <= 4; q++) {
          let x = 0.41 * q
          rod(x, 0, 0, x, 1.08 + 0.67 * x * x, 0, 0.035, cream)
          if (q < 4) rod(x, 1.08 + 0.67 * x * x, 0, x + 0.41, 1.08 + 0.67 * (x + 0.41) ** 2, 0, 0.049, ivory)
        }
        for (let s of [-1, 1]) box(s * 1.56, 1.45, 0, 0.34, 2.9, 0.46, brass)
        box(0, 0.74, 0, 4.21, 0.19, 0.57, dark)
      } else if (place === 'Dubai') {
        rod(-0.67, 0, 0, -0.37, 3.63, 0, 0.121, cream)
        for (let q = 0; q < 16; q++) {
          let y = q * 0.19
          box(-0.44 + 0.517 * sin(y), y + 0.17, 0, 0.24 + 1.41 * sin(y), 0.149, 0.7, '#80babc')
          box(-0.44 + 0.517 * sin(y), y + 0.23, 0.361, 0.24 + 1.41 * sin(y), 0.03, 0.034, white, 1)
        }
      } else if (place === 'Cairo' || place === 'Riyadh') {
        for (let a = -2; a <= 2; a++)
          at(a * 0.67, 0, 0, () => {
            box(0, 0.53, 0, 0.657, 1.06, 0.51, brass)
            box(0, 1.087, 0, 0.251, 0.19, 0.41, cream)
            if (abs(a) === 2) {
              tube(0, 0.87, 0, 0.46, 0.371, 1.76, brass)
              tube(0, 1.77, 0, 0.433, 0.433, 0.17, cream)
            }
            if (place === 'Cairo' && a === 0) ball(0, 1.24, 0, 0.77, 0.61, 0.72, '#56a08b')
          })
      } else if (place === 'Sydney') {
        for (let q = 0; q < 24; q++) {
          let a = (PI * q) / 24,
            b = a + PI / 24
          rod(2 * cos(a), 0.6 + 1.9 * sin(a), 0, 2 * cos(b), 0.6 + 1.9 * sin(b), 0, 0.138, iron)
          rod(2 * cos(a), 0.61, 0, 2 * cos(a), 0.6 + 1.9 * sin(a), 0, 0.034, cream)
        }
        box(0, 0.56, 0, 4.6, 0.174, 0.31, iron)
      } else {
        tube(0, 1.38, 0, 0.219, 0.111, 2.76, cream)
        tube(0, 2.55, 0, 0.42, 0.53, 0.435, cyan, 12, 0.89)
        rod(0, 2.56, 0, 0, 3.8, 0, 0.074, cream)
        lamp(0, 3.84, 0, 0.04, red)
      }
    })
  }

  function cityArt(place) {
    at(-3.47, 0, -5.6, () => {
      if (place === 'Cairo') {
        for (let x of [-1.52, 0, 1.58])
          at(x, 0, -abs(x), () => tube(0, 1.18, 0, 2.14, 0, 2.36, '#deb475', 4), 0.76, 0, 0, x ? 0.74 : 1)
      } else if (place === 'Sydney') {
        box(0, 0.22, 0, 3.6, 0.44, 1, brass)
        for (let a = -2; a <= 2; a++)
          at(
            a * 0.54,
            0.36,
            0,
            () => {
              for (let j = 0; j < 9; j++) {
                let y = j / 9
                rod(-0.54 * y, 0, y * 0.37, 0.36, 1.75 - abs(a) * 0.24, 0, 0.105, cream)
              }
            },
            0,
            0.08 * a,
          )
      } else if (place === 'Kuala Lumpur') {
        for (let s of [-1, 1]) {
          for (let a = 0; a < 19; a++)
            tube(s * 0.55, 0.09 + a * 0.16, 0, 0.393 - a * 0.013, 0.375 - a * 0.013, 0.136, '#94aabb', 9)
          tube(s * 0.55, 3.34, 0, 0.129, 0.016, 0.73, white)
          lamp(s * 0.55, 3.71, 0, 0.035, red)
        }
        box(0, 1.62, 0, 1.11, 0.122, 0.12, cyan, 1)
      } else if (place === 'Dubai' || place === 'New York') {
        let dub = place === 'Dubai'
        for (let a = 0; a < 25; a++) {
          let w = dub ? 1.16 - 0.042 * a : a < 16 ? 1.02 : a < 21 ? 0.66 : 0.39
          box(0, 0.061 + 0.124 * a, 0, w, 0.116, w * 0.68, '#557292')
          box(0, 0.092 + 0.124 * a, w * 0.344, w * 0.87, 0.022, 0.012, dub ? cyan : gold, 0.93)
        }
        tube(0, 3.42, 0, 0.095, 0.012, 0.74, white)
        lamp(0, 3.81, 0, 0.032, red)
      }
    })
  }
  function island(place) {
    if (place === 'Hawaii') tube(-4, 1.94, -7, 4.2, 0.73, 4, '#604949', 10)
    if (place === 'Farasan Islands')
      for (let q = -2; q <= 2; q++) tube(q * 1.22 - 3, 1, -6, 0.76, 0.62, 2, '#d2ab75', 6)
    if (place === 'Bali')
      for (let q = 0; q < 6; q++) tube(-3, 0.27 + q * 0.46, -4, 1.48 - q * 0.14, 0.29, 0.55, dark, 4)
    if (place === 'Maldives')
      for (let a = 0; a < 4; a++) {
        box(-2 - a, 1, -4, 0.91, 0.64, 0.81, brass)
        tube(-2 - a, 1.55, -4, 0.79, 0.03, 0.5, '#bf8446', 4)
        rod(-2 - a, 0, -4, -2 - a, 0.7, -4, 0.094, iron)
      }
    if (place === 'Santorini')
      for (let a = 0; a < 5; a++) {
        let h = 1.12 + 0.35 * a
        box(-1 - a, h / 2, -4, 1, h, 1, white)
        ball(-1 - a, h, -4, 0.51, 0.46, 0.51, '#215ba3')
      }
  }

  function frame(j, k, n, sad, mode, t, c, react) {
    let i = j.i,
      vehicle = i < 3,
      preview = mode === 'preview',
      win = mode === 'win' || preview,
      step = win || mode === 'step',
      from = preview ? 0 : step ? k - 1 : k,
      count = max(n, parts[i].length),
      lo = floor((from * count) / n),
      hi = step ? floor((k * count) / n) : min(lo + 1, count),
      span = preview ? 1 : min(1.7, 5 / (hi - lo)),
      end = i === 4 ? (preview ? n : 1) * 1.62 : (hi - lo) * span,
      b = t - end,
      flight = b - 2.6,
      work = mode === 'work' || (step && b < 0),
      arrived = win ? flight >= 4 : !step && k === n
    gpu = window.gameGPU?.start(W, H) ? window.gameGPU : null
    anger = currentEl?.anger || 0
    tilt = currentEl?.tilt || 0
    now = t
    night = true
    sun = norm([-0.54, 0.86, 0.36])
    if (mode === 'studio') {
      if(c.type==='Human' && currentEl.closest?.('.closeup')) camera([0,1.55,1.28],[0,1.52,0],1.52)
      else camera([0.38 * sin(t * 0.68), 1.12, 3.51], [0, 0.958, 0], 1.53)
      skybox('#7066ad', '#f6c6bd', 55)
      floorTiles('#645584')
      contact(0, 0.01, 0, 0.92, 0.34)
      at(0, 0.014, 0, () => cat(c, 4, react || 'idle', t), 0.116 * sin(t * 1.4))
      present(0)
      return
    }
    if (currentEl) {
      let elapsed = (performance.now() - currentEl.spoke) / 1000
      mouth = 0
      for (let [start, len] of currentEl.call || []) mouth += sin(PI * cl((elapsed - start) / len))
      if (!currentEl.called && ((win && flight > 4.19) || (mode === 'step' && b > 0.05))) {
        currentEl.called = true
        catSay(currentEl, win ? 'win' : 'clap')
      }
    }
    window.storyFX?.(currentEl, i, t, mode, work, step, win, b, flight, arrived, span, end, n)
    if (i === 4 && !arrived) return campus(j.place, t, c, k, n, preview, step, win, b, end, react, sad)
    let whole = () => {
      for (let a = 0; a < count; a++) model(i, a)
    }
    if (arrived) {
      camera(
        [(i === 2 ? 0.22 : 1.2) * sin(t * 0.56), 1.65, i === 4 ? 5.98 : 4.36],
        [0, i === 4 ? 1.57 : 1.24, 0],
        1.38,
      )
      land(i, j.place, t)
      if (i === 4) {
        if (j.place === 'Campus Garden')
          for (let side of [-1, 1]) {
            tube(2.31 * side, 1, -1, 0.147, 0.117, 2, brass)
            ball(2.31 * side, 2, -1, 0.88, 0.91, 0.76, '#537853')
          }
      }
      if (vehicle)
        at(i === 1 ? 3.31 : i === 2 ? 3.56 : 2.22, 0, i === 1 ? -3.64 : -2.41, whole, -0.54, 0, 0, 0.76)
      contact(-0.14, 0.047, 0.21, 0.91, 0.29, 0.55 - rig.spring((t * 1.04) % 1, 0.24))
      at(
        -0.14,
        0.043,
        0.21,
        () => {
          cat(c, i, react || 'dance', t, i === 4 ? { hold: true, owns: true, raise: 1 } : {})
        },
        0,
        0,
        0,
        1.19,
      )
      for (let a = 0; a < 48; a++)
        at(
          rand(a) * 6 - 3,
          3.6 - ((rand(a + 9) * 4 + t * 0.86) % 4),
          rand(a + 27) * 2 - 1,
          () => box(0, 0, 0, 0.055, 0.092, 0.019, [gold, cyan, red][a % 3], 1),
          a + t * 3,
          a + t,
        )
      present(win ? 1 - (flight - 4) * 2 : 0)
      return
    }
    if (win && flight >= 0) {
      let u = flight / 4,
        v = ease(u),
        ang = -0.52 + v * 1.03
      camera(
        [sin(ang) * 5.3, 2.45 - 0.6 * v, cos(ang) * 5.3],
        [0, i === 0 ? 1.66 : 1.49, 0],
        i === 0 ? 1.09 : i === 3 ? 1.48 : i === 1 ? 1.16 : 1.36,
      )
      if (i === 0) {
        skybox('#03081b', '#23264c', 350)
        let s = 1.7 + 4 * v
        ball(3 - 2 * v, 3, -9 + 6 * v, s, s, s, worlds[j.place], 32)
        for (let a = 0; a < 87; a++) {
          let z = ((rand(a) * 19 + flight * 6) % 19) - 14
          rod(
            rand(a + 5) * 14 - 7,
            z * 0.35 + rand(a + 11) * 8 - 3,
            z,
            rand(a + 5) * 14 - 7,
            z * 0.35 + rand(a + 11) * 8 - 3.18,
            z + 0.4,
            0.017,
            white,
            1,
          )
        }
        at(
          -0.8 + v,
          1.55,
          -v * 3,
          () =>
            at(0, -1.8, 0, () => {
              whole()
              rider(i, c, t)
              thrust(t)
            }),
          0.4 * sin(3 * v),
          -0.73 * v,
          -0.66 * v,
          1 - 0.32 * v,
        )
      } else {
        if (i === 1) {
          skybox('#28629a', '#f9cb93')
          sea(t)
          for (let a = 0; a < 10; a++)
            tube(a * 2.56 - 12, 0.24, -12 + v * 6, 2.83, 0.21, 1.44 + rand(a) * 2, '#347777', 8)
        } else if (i === 2) {
          skybox('#314579', '#ffbc9b', 23)
          for (let a = 0; a < 16; a++)
            ball(
              ((a * 3.71 - 6 * v + 24) % 22) - 11,
              rand(19 + a) * 4 - 1,
              -3 - rand(a) * 5,
              1.7,
              0.47,
              0.87,
              cream,
              7,
            )
          if (v > 0.56)
            at(
              0,
              -7 * (1 - v),
              -1,
              () => {
                skyline(j.place.length)
              },
              0,
              0,
              0,
              0.32,
            )
        } else land(i, j.place, t)
        if (i === 1)
          for (let a = 0; a < 32; a++)
            box(
              ((rand(a) * 16 - flight * 4 + 32) % 16) - 8,
              i === 2 ? -0.2 : 0,
              rand(a + 29) * 5 - 2,
              0.72,
              0.04,
              0.11,
              cream,
            )
        if (vehicle)
          at(
            0,
            i === 2 ? 0.74 : -0.06,
            0,
            () => {
              whole()
              rider(i, c, t)
            },
            -0.22,
            0.055 * sin(t * 4),
          )
        else at(-1 + v * 2, abs(sin(t * 9)) * 0.24, 0, () => cat(c, i, 'run', t), 1.24 - v)
      }
      present(max(1 - flight * 3, (flight - 3.54) * 2.3))
      return
    }
    if (i === 3)
      return escapeScene(c, t, preview ? 1 : k, preview ? 1 : n, step, win, sad, work, react, b, end)
    let jump = win ? ease((b - 0.15) / 1.05) : 0,
      lift = win ? cl((b - 1.24) / 1.36) ** 2 : 0
    camera([1.15 + 0.44 * sin(t * 0.41), 2.2 + lift * 1.8, 5.74], [0, 1.92 + lift * 2, 0], 1.16)
    setStage(i, t)
    let act = react || (work ? 'work' : sad ? 'sad' : step ? 'clap' : 'idle')
    let [sx, sy, sz, ss] = seat(i)
    if (jump < 1)
      at(
        mix(-1.59, 1 + sx, jump),
        jump * (sy + 0.19) + rig.jump(jump, 1.11),
        mix(1.07, sz, jump) + sin(PI * jump) * 0.67,
        () => cat(c, i, act, t),
        0.24 + 0.81 * sin(jump * PI),
        0,
        0,
        mix(1.24, ss, jump),
      )
    box(-0.55, 0.77, 1.42, 0.85, 0.085, 0.59, brass)
    for (let x of [-0.87, -0.23]) box(x, 0.37, 1.42, 0.093, 0.76, 0.39, iron)
    if (vehicle) {
      at(
        1 + (i ? lift * 6 : 0),
        0.19 + (i === 0 ? lift * 7 : i === 2 ? lift * 3 : 0),
        -lift * 2,
        () => {
          for (let a = 0; a < lo; a++) model(i, a)
          for (let a = lo; a < hi; a++) {
            let u = step ? t / span - (a - lo) : 0
            if (u < 0) continue
            if (u >= 1) {
              model(i, a)
              continue
            }
            let [x, y, z = 0] = pivots[i][a] || [0, 1, 0],
              f = ease((u - 0.35) / 0.65)
            at(
              mix(-1.54, x, f),
              mix(0.86, y, f) + 0.93 * sin(PI * f),
              mix(1.42, z, f),
              () => at(-x, -y, -z, () => model(i, a)),
              (1 - f) * (0.38 + 0.17 * sin(t * 4)),
              0.19 * sin(f * PI),
              0,
              mix(i ? 0.22 : 0.48, 1, f),
            )
            if (f > 0 && f < 1) {
              let X = mix(-1.54, x, f),
                Y = mix(0.86, y, f) + 0.93 * sin(PI * f),
                L = mix(1.42, z, f)
              rod(X, Y, L, X, 3.92, L, 0.024, brass)
              box(X, 3.92, L, 0.29, 0.14, 0.22, red)
              lamp(X, 3.83, L, 0.045, gold)
              rod(X, 3.92, -1.63, X, 3.92, L, 0.08, iron)
            }
            if (f > 0.84) sparks(x, y, z + 0.31, t)
          }
          if (jump >= 1) rider(i, c, t)
          if (i === 0 && b > 1 && win) thrust(t)
        },
        0,
        i === 2 ? lift * 0.32 : 0,
      )
    }
    if (work && sin(t * 8) < -0.24) sparks(-0.57, 1.03, 1.46, t)
    present(win ? (b - 2.27) * 3 : 0)
  }
  let serial = 0
  window.nextPart = label
  window.garageHTML = (j, k, n, sad = false, mode = '') => {
    let id = 'bay' + serial++
    queueMicrotask(() => {
      let el = document.getElementById(id)
      if (!el) return
      if (mode === 'studio') {
        el.width = 640
        el.height = 640
      } else if (!window.gameGPU) {
        el.width = 540
        el.height = 252
      }
      let context = el.getContext('2d'),
        image = context.createImageData(el.width, el.height),
        depth = new Float32Array(el.width * el.height),
        start,
        last = -100,
        c = j.cat || catChoice(),
        dialog = el.closest('dialog')
      if (dialog && mode !== 'stamp') el.onclick = () => petTalk(el)
      function draw(time) {
        if (!el.isConnected || (dialog && !dialog.open)) return
        let visible =
          !document.hidden &&
          (dialog || !document.querySelector('dialog[open]')) &&
          (mode === 'stamp' ||
            (el.getBoundingClientRect().bottom > 0 && el.getBoundingClientRect().top < innerHeight))
        if (visible && time - last > (!mode && k < n && !el.mood ? 32 : 7)) {
          if (window.gameGPU && el.width === 540) {
            el.width = 810
            el.height = 378
            image = context.createImageData(el.width, el.height)
            depth = new Float32Array(el.width * el.height)
          }
          start ??= time
          let dt = min(0.064, max(0, (time - last) / 1000))
          last = time
          el.age = (el.age || 0) + dt
          el.anger = mix(
            el.anger || 0,
            el.mood === 'angry' && time < el.until ? 1 : 0,
            1 - Math.exp(-15 * dt),
          )
          el.tilt = window.gameGPU?.blend(el, el.anger * 0.12, dt) || el.anger * 0.12
          ctx = context
          W = el.width
          H = el.height
          im = image
          pix = im.data
          Z = depth
          if (time > el.until) el.mood = ''
          currentEl = el
          frame(j, k, n, sad, mode, el.age, c, el.mood)
          if (mode === 'stamp') return
        }
        requestAnimationFrame(draw)
      }
      requestAnimationFrame(draw)
    })
    return (
      '<canvas class="world" width="720" height="336" id="' +
      id +
      '" aria-label="3D journey to ' +
      esc(j.place) +
      '"></canvas>'
    )
  }
  window.reactCat = (m) => {
    let el = document.querySelector('#pet canvas')
    if (el) {
      catSay(el, m === 'cry' ? 'sad' : m)
      el.mood = m === 'cry' ? 'sad' : m
      el.until = performance.now() + 1340
    }
  }
})()
