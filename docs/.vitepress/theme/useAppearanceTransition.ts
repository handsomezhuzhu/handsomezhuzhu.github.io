import { nextTick, provide } from 'vue'
import { useData } from 'vitepress'

export function useAppearanceTransition(wallpaperReady: () => Promise<void>) {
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
    try {
      const transition = document.startViewTransition(async () => {
        root.setAttribute('data-appearance-changing', '')
        isDark.value = nextDark
        await wallpaperReady()
        await nextTick()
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
