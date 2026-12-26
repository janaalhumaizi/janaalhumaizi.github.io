import * as THREE from './three.js'
// One shared renderer, depth buffer and dynamic triangle batch for all stages.
function createEngine() {
  const surface = document.createElement('canvas')
  const gl = surface.getContext('webgl2', {
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
    failIfMajorPerformanceCaveat: true,
  })
  if (!gl) return
  const renderer = new THREE.WebGLRenderer({ canvas: surface, context: gl, alpha: true, antialias: true })
  renderer.setClearColor(0, 0)
  const scene = new THREE.Scene(),
    camera = new THREE.Camera(),
    geo = new THREE.BufferGeometry()
  const data = new Float32Array(9 * 3 * 58000),
    buf = new THREE.InterleavedBuffer(data, 9).setUsage(THREE.DynamicDrawUsage)
  geo.setAttribute('position', new THREE.InterleavedBufferAttribute(buf, 3, 0))
  geo.setAttribute('shade', new THREE.InterleavedBufferAttribute(buf, 3, 3))
  const photo = new THREE.Texture()
  photo.flipY = false
  geo.setAttribute('portraitUV',new THREE.InterleavedBufferAttribute(buf,3,6))
  const size = new THREE.Vector2(),
    shadows = Array.from({ length: 4 }, () => new THREE.Vector4())
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { photo:{value:photo}, size: { value: size }, shadows: { value: shadows } },
    vertexShader: `attribute vec3 portraitUV; varying vec3 uvFace; attribute vec3 shade;uniform vec2 size;varying vec3 rgb;varying vec3 p;
 void main(){uvFace=portraitUV;rgb=shade/255.;p=position;gl_Position=vec4(position.x*2./size.x-1.,1.-position.y*2./size.y,1.-min(position.z*.28,1.95),1.);}`,
    fragmentShader: `uniform sampler2D photo; varying vec3 uvFace; varying vec3 rgb;varying vec3 p;uniform vec4 shadows[4];
 void main(){float f=1.;for(int i=0;i<4;i++){vec4 q=shadows[i];if(q.z>0. && p.z<q.w*1.07){vec2 d=(p.xy-q.xy)/vec2(q.z,q.z*.31);float a=max(0.,1.-dot(d,d));f*=1.-a*a*.64;}}vec3 color=rgb;
 if(uvFace.z>.38) color=mix(color,texture2D(photo,uvFace.xy).rgb,smoothstep(.38,.55,uvFace.z));
 gl_FragColor=vec4(color*f,1.);}`,
  })
  let mesh = new THREE.Mesh(geo, material)
  mesh.frustumCulled = false
  scene.add(mesh)
  let cursor = 0,
    slot = 0
  function vertex(p) {
    data[cursor++] = p[0]
    data[cursor++] = p[1]
    data[cursor++] = p[2]
    data[cursor++] = p[3]
    data[cursor++] = p[4]
    data[cursor++] = p[5]
    data[cursor++] = p[6] ?? 0
    data[cursor++] = p[7] ?? 0
    data[cursor++] = p[8] ?? 0
  }
  const q = new THREE.Quaternion(),
    dest = new THREE.Quaternion(),
    e = new THREE.Euler()
  return {
    portrait(canvas) {
      if (photo.image!==canvas) { photo.image=canvas; photo.needsUpdate=true }
    },
    start(w, h) {
      if (gl.isContextLost()) return false
      if (size.x !== w || size.y !== h) {
        size.set(w, h)
        renderer.setSize(w, h, false)
      }
      cursor = slot = 0
      shadows.forEach((v) => v.set(0, 0, 0, 0))
      return true
    },
    add(a, b, c) {
      if (cursor + 27 > data.length) return
      vertex(a)
      vertex(b)
      vertex(c)
    },
    shadow(p, r) {
      if (slot < 4) shadows[slot++].set(p[0], p[1], r, p[2])
    },
    end(ctx) {
      buf.clearUpdateRanges()
      buf.addUpdateRange(0, cursor)
      buf.needsUpdate = true
      geo.setDrawRange(0, cursor / 9)
      renderer.render(scene, camera)
      ctx.drawImage(surface, 0, 0)
    },
    blend(el, target, dt) {
      q.copy(el.rot ?? new THREE.Quaternion())
      dest.setFromEuler(e.set(0, 0, target))
      q.slerp(dest, 1 - Math.exp(-13 * dt))
      el.rot ??= new THREE.Quaternion()
      el.rot.copy(q)
      return e.setFromQuaternion(q).z
    },
  }
}
try {
  window.gameGPU = createEngine()
} catch {}
