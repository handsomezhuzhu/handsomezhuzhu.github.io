import { computed, inject, onMounted, onUnmounted, provide, ref, shallowRef, watch, type InjectionKey } from 'vue'
import { useData, withBase } from 'vitepress'

const dark = [
  'dark-forest', 'dark-misty-mountains', 'dark-golden-snow', 'dark-golden-valley',
  'dark-evening-tree', 'dark-mono-coast', 'dark-sailboat', 'dark-sea-cave', 'dark-misty-coast'
]

const light = ['light-forest-sunset', 'light-blue-mountains', 'light-cloud-sea', 'light-snow-lake']

type Color = [red: number, green: number, blue: number]

interface WallpaperFrame {
  url: string
  source: HTMLImageElement
  tint: Color
  dark: boolean
}

function sampleTint(image: HTMLImageElement): Color {
  const canvas = document.createElement('canvas')
  canvas.width = 40
  canvas.height = 24
  const context = canvas.getContext('2d', { willReadFrequently: true })
  const neutral: Color = [0.37, 0.49, 0.45]
  if (!context) return neutral
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data
  const color: Color = [0, 0, 0]
  let total = 0

  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i] / 255
    const g = pixels[i + 1] / 255
    const b = pixels[i + 2] / 255
    const luma = r * 0.21 + g * 0.72 + b * 0.07
    const chroma = Math.max(r, g, b) - Math.min(r, g, b)
    const row = Math.floor(i / 4 / canvas.width) / canvas.height
    // Give daylight and the landscape more influence than black shadows or pale sky.
    const weight = (0.018 + chroma * chroma) * (0.04 + luma * luma * 3) * (0.45 + row)
    color[0] += r * weight
    color[1] += g * weight
    color[2] += b * weight
    total += weight
  }
  return [color[0] / total, color[1] / total, color[2] / total]
}

function createWallpaper() {
  const { isDark, page, frontmatter } = useData()
  const index = ref(0)
  const images = computed(() => (isDark.value ? dark : light).map(name => withBase(`/backgrounds/${name}.webp`)))
  const image = computed(() => images.value[index.value])
  const isHome = computed(() => frontmatter.value.layout === 'home')
  const isArticle = computed(() => !page.value.isNotFound && (frontmatter.value.layout ?? 'doc') === 'doc')
  const visible = computed(() => isHome.value || isArticle.value)
  const frame = shallowRef<WallpaperFrame>()
  const displayedImage = computed(() => frame.value?.url ?? image.value)
  let generation = 0
  let mounted = false
  let pending: Promise<void> = Promise.resolve()

  function applyTint(tint?: Color) {
    const root = document.documentElement
    if (!tint) {
      root.style.removeProperty('--glass-wallpaper-color')
      return
    }
    const channels = tint.map(value => Math.round(value * 255))
    root.style.setProperty('--glass-wallpaper-color', 'rgb(' + channels.join(' ') + ')')
  }

  function refresh() {
    if (!mounted) return
    const request = ++generation
    const url = image.value
    if (!visible.value || frame.value?.url === url) {
      applyTint(visible.value ? frame.value?.tint : undefined)
      pending = Promise.resolve()
      return
    }

    const source = new Image()
    const dark = isDark.value
    source.src = url
    pending = source.decode().then(() => {
      if (request !== generation) return
      const tint = sampleTint(source)
      applyTint(tint)
      frame.value = { url, source, tint, dark }
    }).catch(() => {
      // A failed slide leaves the currently displayed frame and its palette intact.
    })
  }

  watch(isDark, () => { index.value = 0 }, { flush: 'sync' })
  watch([image, visible], refresh, { flush: 'sync' })

  onMounted(() => {
    mounted = true
    refresh()
  })

  onUnmounted(() => {
    mounted = false
    generation++
    applyTint()
  })

  function step(direction: number) {
    index.value = (index.value + direction + images.value.length) % images.value.length
  }

  return { isDark, isHome, isArticle, visible, image, displayedImage, images, index, step, frame, ready: () => pending }
}

export type Wallpaper = ReturnType<typeof createWallpaper>
const wallpaperKey: InjectionKey<Wallpaper> = Symbol('wallpaper')

export function provideWallpaper() {
  const wallpaper = createWallpaper()
  provide(wallpaperKey, wallpaper)
  return wallpaper
}

export function useWallpaper() {
  return inject(wallpaperKey)!
}
