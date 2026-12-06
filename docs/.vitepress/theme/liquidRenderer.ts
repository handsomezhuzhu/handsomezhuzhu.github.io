export type Lens = [x: number, y: number, halfWidth: number, halfHeight: number]
type View = [left: number, top: number, width: number, height: number]

const vertexSource = '#version 300 es\n' +
  'out vec2 uv;\n' +
  'void main() {\n' +
  '  vec2 point = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);\n' +
  '  uv = vec2(point.x, 1.0 - point.y);\n' +
  '  gl_Position = vec4(point * 2.0 - 1.0, 0.0, 1.0);\n' +
  '}\n'

const fragmentSource = '#version 300 es\n' + [
  'precision highp float;',
  'in vec2 uv;',
  'out vec4 color;',
  'uniform sampler2D wallpaper, previousWallpaper;',
  'uniform vec2 viewport, imageSize, previousSize, cursor;',
  'uniform vec4 surface, anchor, bubble;',
  'uniform vec3 currentTint, previousTint;',
  'uniform float fade, wallpaperStrength, dark, pressed;',
  '',
  'float capsule(vec2 p, vec4 lens) {',
  '  float r = min(lens.z, lens.w);',
  '  vec2 q = abs(p - lens.xy) - max(lens.zw - r, vec2(0.0));',
  '  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;',
  '}',
  '',
  'float field(vec2 p) {',
  '  float a = anchor.w > 0.3 ? capsule(p, anchor) : 10000.0;',
  '  float b = bubble.w > 0.3 ? capsule(p, bubble) : 10000.0;',
  '  // A smooth union forms a neck before the two capsule contours meet.',
  '  float reach = min(31.0, 1.35 * min(anchor.w, bubble.w));',
  '  float bridge = max(reach - abs(a - b), 0.0);',
  '  return min(a, b) - bridge * bridge / max(4.0 * reach, 1.0);',
  '}',
  '',
  'vec2 cover(vec2 point, vec2 size) {',
  '  float scale = max(viewport.x / size.x, viewport.y / size.y);',
  '  return (point - viewport * 0.5) / (scale * size) + 0.5;',
  '}',
  '',
  'vec3 scene(vec2 p) {',
  '  vec3 now = texture(wallpaper, cover(p, imageSize)).rgb;',
  '  if (fade >= 1.0) return now;',
  '  vec3 old = texture(previousWallpaper, cover(p, previousSize)).rgb;',
  '  return mix(old, now, fade);',
  '}',
  '',
  'void main() {',
  '  vec2 p = uv * surface.zw;',
  '  float d = field(p);',
  '  float alpha = 1.0 - smoothstep(-0.7, 0.9, d);',
  '  if (alpha < 0.005) discard;',
  '',
  '  vec2 gradient = vec2(field(p + vec2(0.7, 0.0)) - field(p - vec2(0.7, 0.0)),',
  '    field(p + vec2(0.0, 0.7)) - field(p - vec2(0.0, 0.7)));',
  '  vec2 normal = gradient / max(length(gradient), 0.01);',
  '  float rim = exp(-abs(d + 1.2) * 0.46);',
  '  float bend = exp(-max(-d, 0.0) * 0.155);',
  '  vec2 offset = normal * bend * (22.0 + 11.0 * pressed);',
  '  vec2 screenPoint = surface.xy + p;',
  '  vec3 sampleColor;',
  '  sampleColor.r = scene(screenPoint + offset * 1.14).r;',
  '  sampleColor.g = scene(screenPoint + offset).g;',
  '  sampleColor.b = scene(screenPoint + offset * 0.83).b;',
  '',
  '  vec3 base = mix(vec3(0.84, 0.93, 0.89), vec3(0.14, 0.24, 0.22), dark);',
  '  vec3 palette = mix(previousTint, currentTint, fade);',
  '  vec3 tint = mix(base, palette, mix(0.30, 0.38, dark));',
  '  float wall = wallpaperStrength * mix(0.40, 0.52, dark);',
  '  float facing = dot(normal, normalize(vec2(-0.55, -1.0)));',
  '  float edgeLight = rim * (0.15 + 0.22 * max(facing, 0.0));',
  '  float glow = exp(-length((p - cursor) / vec2(56.0, 32.0))) * 0.16;',
  '  vec3 glass = mix(tint, sampleColor, wall);',
  '  glass += edgeLight + 0.07 * bend + glow;',
  '  glass -= max(-facing, 0.0) * bend * 0.10;',
  '  color = vec4(glass, alpha * mix(0.94, 0.84, dark));',
  '}'
].join('\n')

function compile(gl: WebGL2RenderingContext, type: GLenum, source: string) {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader
  gl.deleteShader(shader)
  return null
}

export function createLiquidRenderer(onContextLost: () => void) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: false,
    preserveDrawingBuffer: true,
    powerPreference: 'low-power'
  })
  if (!context) return null
  const gl = context
  const textureLimit = Math.min(1920, gl.getParameter(gl.MAX_TEXTURE_SIZE) as number)

  const vertex = compile(gl, gl.VERTEX_SHADER, vertexSource)
  const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentSource)
  const program = gl.createProgram()
  if (vertex && fragment && program) {
    gl.attachShader(program, vertex)
    gl.attachShader(program, fragment)
    gl.linkProgram(program)
  }
  if (vertex) gl.deleteShader(vertex)
  if (fragment) gl.deleteShader(fragment)
  if (!program || !gl.getProgramParameter(program, gl.LINK_STATUS)) {
    if (program) gl.deleteProgram(program)
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return null
  }

  const uniforms = {
    wallpaper: gl.getUniformLocation(program, 'wallpaper'),
    previousWallpaper: gl.getUniformLocation(program, 'previousWallpaper'),
    viewport: gl.getUniformLocation(program, 'viewport'),
    imageSize: gl.getUniformLocation(program, 'imageSize'),
    previousSize: gl.getUniformLocation(program, 'previousSize'),
    cursor: gl.getUniformLocation(program, 'cursor'),
    surface: gl.getUniformLocation(program, 'surface'),
    anchor: gl.getUniformLocation(program, 'anchor'),
    bubble: gl.getUniformLocation(program, 'bubble'),
    fade: gl.getUniformLocation(program, 'fade'),
    wallpaperStrength: gl.getUniformLocation(program, 'wallpaperStrength'),
    dark: gl.getUniformLocation(program, 'dark'),
    pressed: gl.getUniformLocation(program, 'pressed'),
    currentTint: gl.getUniformLocation(program, 'currentTint'),
    previousTint: gl.getUniformLocation(program, 'previousTint')
  }
  let current: { texture: WebGLTexture, width: number, height: number, tint: [number, number, number] } | undefined
  let previous: typeof current
  let changedAt = 0

  function setWallpaper(image: HTMLImageElement, tint: [number, number, number], animate: boolean) {
    const scale = textureLimit / Math.max(image.naturalWidth, image.naturalHeight)
    let source: TexImageSource = image
    if (scale < 1) {
      const resized = document.createElement('canvas')
      resized.width = Math.round(image.naturalWidth * scale)
      resized.height = Math.round(image.naturalHeight * scale)
      const pixels = resized.getContext('2d')
      if (!pixels) return
      pixels.drawImage(image, 0, 0, resized.width, resized.height)
      source = resized
    }

    const texture = gl.createTexture()
    if (!texture) return
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)

    if (previous) gl.deleteTexture(previous.texture)
    previous = animate ? current : undefined
    if (!animate && current) gl.deleteTexture(current.texture)
    current = { texture, width: image.naturalWidth, height: image.naturalHeight, tint }
    changedAt = performance.now()
  }

  function draw(
    target: CanvasRenderingContext2D, bounds: View, resolution: [number, number],
    anchor: Lens, bubble: Lens, cursor: [number, number], pressed: number,
    dark: boolean, wallpaperStrength: number, time: number
  ) {
    if (!current || gl.isContextLost()) return false
    const [width, height] = resolution
    // Keep the shared drawing buffer at its largest required size. Each group uses
    // the bottom-left viewport, so alternating sizes never reallocates the buffer.
    if (canvas.width < width) canvas.width = width
    if (canvas.height < height) canvas.height = height
    gl.viewport(0, 0, width, height)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.useProgram(program)

    const old = previous ?? current
    const progress = previous ? Math.min(1, (time - changedAt) / 1500) : 1
    const fade = progress * progress * (3 - 2 * progress)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, current.texture)
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, old.texture)
    gl.uniform1i(uniforms.wallpaper, 0)
    gl.uniform1i(uniforms.previousWallpaper, 1)
    gl.uniform2f(uniforms.viewport, innerWidth, innerHeight)
    gl.uniform2f(uniforms.imageSize, current.width, current.height)
    gl.uniform2f(uniforms.previousSize, old.width, old.height)
    gl.uniform3fv(uniforms.currentTint, current.tint)
    gl.uniform3fv(uniforms.previousTint, old.tint)
    gl.uniform2fv(uniforms.cursor, cursor)
    gl.uniform4fv(uniforms.surface, bounds)
    gl.uniform4fv(uniforms.anchor, anchor)
    gl.uniform4fv(uniforms.bubble, bubble)
    gl.uniform1f(uniforms.fade, fade)
    gl.uniform1f(uniforms.pressed, pressed)
    gl.uniform1f(uniforms.dark, Number(dark))
    gl.uniform1f(uniforms.wallpaperStrength, wallpaperStrength)
    gl.drawArrays(gl.TRIANGLES, 0, 3)

    target.clearRect(0, 0, width, height)
    target.drawImage(canvas, 0, canvas.height - height, width, height, 0, 0, width, height)
    return true
  }

  function loseContext(event: Event) {
    event.preventDefault()
    onContextLost()
  }

  function dispose() {
    canvas.removeEventListener('webglcontextlost', loseContext)
    if (gl.isContextLost()) return
    if (current) gl.deleteTexture(current.texture)
    if (previous) gl.deleteTexture(previous.texture)
    gl.deleteProgram(program)
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }

  canvas.addEventListener('webglcontextlost', loseContext)
  return { setWallpaper, draw, dispose, isFading: (time: number) => !!previous && time - changedAt < 1500 }
}
