import { nextTick, provide } from 'vue'
import { useData } from 'vitepress'

export function useAppearanceTransition() {
  const { isDark } = useData()
  let changing = false

  provide('toggle-appearance', async () => {
    if (changing) return
    const nextDark = !isDark.value
    if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      isDark.value = nextDark
      return
    }

    changing = true
    const root = document.documentElement
    // 保持目标背景的解码结果，直到新画面完全接替旧画面。
    const images: HTMLImageElement[] = []
    try {
      const transition = document.startViewTransition(async () => {
        root.setAttribute('data-appearance-changing', '')
        isDark.value = nextDark
        await nextTick()
        await Promise.all(Array.from(document.querySelectorAll<HTMLElement>('.bg-slide-item')).map(async (background) => {
          const source = background.style.backgroundImage.match(/^url\(["']?(.*?)["']?\)$/)?.[1]
          if (!source) return
          const image = new Image()
          images.push(image)
          image.src = source
          await image.decode().catch(() => undefined)
        }))
      })
      await transition.ready.catch(() => undefined)
      await transition.finished
    } catch {
      isDark.value = nextDark
    } finally {
      root.removeAttribute('data-appearance-changing')
      changing = false
    }
  })
}
