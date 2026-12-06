import { onMounted, onUnmounted, watch } from 'vue'
import { useRoute } from 'vitepress'
import { createLiquidRenderer, type Lens } from './liquidRenderer'
import type { Wallpaper } from './wallpaper'

interface GroupConfig {
  selector: string
  controls: string
  active: string
  always?: boolean
  dark?: boolean
}

const configurations: GroupConfig[] = [
  {
    selector: '.VPNavBarMenu',
    controls: '.VPNavBarMenuLink, .VPNavBarMenuGroup > .button',
    active: '.VPNavBarMenuLink.active, .VPNavBarMenuGroup.active > .button'
  },
  { selector: '.VPNavBar .blog-search', controls: '.nav-search-btn-wait', active: '', always: true },
  { selector: '.VPNavBarAppearance', controls: '.VPSwitchAppearance', active: '' },
  { selector: '.sugar-pagination', controls: '.sugar-pager li.number', active: '.sugar-pager .is-active' },
  { selector: '.blog-hero-actions', controls: '[data-liquid-control]', active: '[data-liquid-active]', dark: true },
  { selector: '.article-sidebar-actions', controls: '[data-liquid-control]', active: '', always: true }
]

function spring() {
  const value: Lens = [0, 0, 0, 0]
  const velocity: Lens = [0, 0, 0, 0]

  return {
    value,
    move(goal: Lens, dt: number, immediate: boolean) {
      let moving = false
      for (const index of [0, 1, 2, 3] as const) {
        const difference = goal[index] - value[index]
        if (immediate || (Math.abs(difference) < 0.06 && Math.abs(velocity[index]) < 0.4)) {
          value[index] = goal[index]
          velocity[index] = 0
          continue
        }
        velocity[index] += (difference * 320 - velocity[index] * 24) * dt
        value[index] += velocity[index] * dt
        moving = true
      }
      return moving
    }
  }
}

type Invalidate = () => void

function createGroup(element: HTMLElement, config: GroupConfig, invalidate: Invalidate) {
  const canvas = document.createElement('canvas')
  const display = canvas.getContext('2d')
  if (!display) return null

  const anchor = spring()
  const bubble = spring()
  const cursor: [number, number] = [-500, -500]
  const events = new AbortController()
  let hovered: HTMLElement | undefined
  let focused: HTMLElement | undefined
  let pressed = false
  let firstFrame = true

  canvas.className = 'liquid-optics'
  canvas.setAttribute('aria-hidden', 'true')
  element.prepend(canvas)

  function controlAt(node: EventTarget | null) {
    if (!(node instanceof Element)) return
    const control = node.closest<HTMLElement>(config.controls)
    if (control && element.contains(control) && !control.matches(':disabled')) return control
  }

  function aim(event: PointerEvent) {
    const target = controlAt(event.target)
    if (hovered || target) invalidate()
    hovered = target
    cursor[0] = event.clientX
    cursor[1] = event.clientY
  }

  function release() {
    if (!pressed) return
    pressed = false
    invalidate()
  }

  const passive = { signal: events.signal, passive: true }
  element.addEventListener('pointermove', aim, passive)
  element.addEventListener('pointerleave', () => {
    hovered = undefined
    cursor[0] = -500
    cursor[1] = -500
    invalidate()
  }, passive)
  element.addEventListener('pointerdown', event => {
    if (!controlAt(event.target)) return
    aim(event)
    pressed = true
    invalidate()
  }, passive)
  window.addEventListener('pointerup', event => {
    if (event.pointerType !== 'mouse') hovered = undefined
    release()
  }, passive)
  window.addEventListener('pointercancel', release, passive)
  window.addEventListener('blur', release, passive)
  element.addEventListener('focusin', event => {
    focused = controlAt(event.target)
    invalidate()
  }, { signal: events.signal })
  element.addEventListener('focusout', event => {
    focused = controlAt(event.relatedTarget)
    invalidate()
  }, { signal: events.signal })

  function draw(renderer: NonNullable<ReturnType<typeof createLiquidRenderer>>, time: number, dt: number,
    dark: boolean, wallpaperStrength: number, reducedMotion: boolean) {
    const bounds = canvas.getBoundingClientRect()
    if (!bounds.width || !bounds.height || bounds.bottom <= 0 || bounds.top >= innerHeight) {
      firstFrame = true
      return false
    }

    const activeSelector = config.active || (config.always ? config.controls : '')
    const active = activeSelector ? element.querySelector<HTMLElement>(activeSelector) : null
    const pointed = hovered && element.contains(hovered) ? hovered : focused
    const target = pointed && element.contains(pointed) ? pointed : null

    function measure(control: HTMLElement, emphatic: boolean): Lens {
      const rect = control.getBoundingClientRect()
      const scale = emphatic ? pressed ? 0.92 : 1.10 : 1
      const centerX = rect.left + rect.width / 2
      const centerY = rect.top + rect.height / 2
      const pull = hovered === control && !reducedMotion ? 0.07 : 0
      return [
        centerX - bounds.left + (cursor[0] - centerX) * pull,
        centerY - bounds.top + (cursor[1] - centerY) * pull,
        Math.max(0, rect.width / 2 - 1) * scale,
        Math.max(0, rect.height / 2 - 1) * scale
      ]
    }

    const a = active ? measure(active, active === target) : [anchor.value[0], anchor.value[1], 0, 0] satisfies Lens
    const b = target && target !== active ? measure(target, true) : [bubble.value[0], bubble.value[1], 0, 0] satisfies Lens
    // A new hover lens grows in place. Once visible it travels between controls.
    if (bubble.value[3] < 0.15) {
      bubble.value[0] = b[0]
      bubble.value[1] = b[1]
    }
    const snap = firstFrame || reducedMotion
    let moving = false
    const substeps = Math.max(1, Math.ceil(dt / (1 / 120)))
    for (let i = 0; i < substeps; i++) {
      const anchorMoving = anchor.move(a, dt / substeps, snap)
      const bubbleMoving = bubble.move(b, dt / substeps, snap)
      moving = anchorMoving || bubbleMoving
    }
    firstFrame = false

    const density = Math.min(devicePixelRatio || 1, 1.5, 1200 / bounds.width)
    const width = Math.max(1, Math.round(bounds.width * density))
    const height = Math.max(1, Math.round(bounds.height * density))
    if (canvas.width !== width) canvas.width = width
    if (canvas.height !== height) canvas.height = height

    if (renderer.draw(display!, [bounds.left, bounds.top, bounds.width, bounds.height], [width, height],
      anchor.value, bubble.value, [cursor[0] - bounds.left, cursor[1] - bounds.top],
      pressed && !reducedMotion ? 1 : 0, dark || !!config.dark, wallpaperStrength, time)) {
      if (!element.hasAttribute('data-liquid-rendered')) element.setAttribute('data-liquid-rendered', '')
    }
    return moving
  }

  function dispose() {
    events.abort()
    canvas.remove()
    element.removeAttribute('data-liquid-rendered')
  }

  return { draw, dispose }
}

export function useLiquidGlass(wallpaper: Wallpaper) {
  const route = useRoute()
  const groups = new Map<HTMLElement, NonNullable<ReturnType<typeof createGroup>>>()
  let renderer: ReturnType<typeof createLiquidRenderer>
  let root: Element | null
  let frame = 0
  let lastFrame = 0
  let loadedDark: boolean | undefined
  let disposed = false
  let needsScan = true
  let motion: MediaQueryList
  let forcedColors: MediaQueryList
  let events: AbortController
  let observer: MutationObserver
  let resize: ResizeObserver

  function schedule() {
    if (!disposed && renderer && !frame && !document.hidden && !forcedColors.matches) {
      frame = requestAnimationFrame(paint)
    }
  }

  function scan() {
    needsScan = false
    for (const [element, group] of groups) {
      if (root?.contains(element)) continue
      resize.unobserve(element)
      group.dispose()
      groups.delete(element)
    }
    for (const config of configurations) {
      root?.querySelectorAll<HTMLElement>(config.selector).forEach(element => {
        if (groups.has(element)) return
        const group = createGroup(element, config, schedule)
        if (!group) return
        groups.set(element, group)
        resize.observe(element)
      })
    }
  }

  function paint(time: number) {
    frame = 0
    if (!renderer) return
    if (needsScan) scan()
    const dt = lastFrame ? Math.min(1 / 30, Math.max(1 / 240, (time - lastFrame) / 1000)) : 1 / 60
    const strength = wallpaper.isHome.value ? Math.max(0.23, 1 - scrollY / 1400) : wallpaper.isArticle.value ? 0.38 : 0
    let moving = false
    for (const group of groups.values()) {
      moving = group.draw(renderer, time, dt, wallpaper.isDark.value, strength, motion.matches) || moving
    }
    if (moving || renderer.isFading(time)) {
      lastFrame = time
      schedule()
    } else {
      lastFrame = 0
    }
  }

  function loadWallpaper() {
    const frame = wallpaper.frame.value
    if (!renderer || !frame) return
    renderer.setWallpaper(frame.source, frame.tint, loadedDark === frame.dark && !motion.matches)
    loadedDark = frame.dark
    schedule()
  }

  function removeRenderer() {
    renderer?.dispose()
    renderer = null
    groups.forEach(group => group.dispose())
    groups.clear()
    cancelAnimationFrame(frame)
    frame = 0
  }

  watch(wallpaper.frame, loadWallpaper, { flush: 'post' })
  watch(() => route.path, () => {
    needsScan = true
    schedule()
  }, { flush: 'post' })

  onMounted(() => {
    root = document.querySelector('.Layout')
    if (!root) return
    motion = matchMedia('(prefers-reduced-motion: reduce)')
    forcedColors = matchMedia('(forced-colors: active)')
    renderer = createLiquidRenderer(removeRenderer)
    if (!renderer) return

    events = new AbortController()
    const passive = { signal: events.signal, passive: true }
    window.addEventListener('scroll', schedule, { ...passive, capture: true })
    window.addEventListener('resize', schedule, passive)
    document.addEventListener('visibilitychange', schedule, passive)
    motion.addEventListener('change', schedule, passive)
    forcedColors.addEventListener('change', schedule, passive)

    resize = new ResizeObserver(schedule)
    observer = new MutationObserver(mutations => {
      if (mutations.every(record => [...record.addedNodes, ...record.removedNodes].every(
        node => node instanceof HTMLCanvasElement && node.classList.contains('liquid-optics')
      ))) return
      needsScan = true
      schedule()
    })
    observer.observe(root, { childList: true, subtree: true })
    loadWallpaper()
    schedule()
  })

  onUnmounted(() => {
    disposed = true
    events?.abort()
    observer?.disconnect()
    resize?.disconnect()
    removeRenderer()
  })
}
