import { computed, onMounted, onUnmounted, provide, ref } from 'vue'
import { dataSymbol, useData, useRouter } from 'vitepress'

type Device = 'desktop' | 'tablet' | 'mobile'

export function useResponsivePagination() {
  const data = useData()
  const router = useRouter()
  // 首次渲染与静态 HTML 保持一致，挂载后再读取设备尺寸。
  const device = ref<Device>('desktop')
  const pageSize = computed(() => {
    const blog = data.frontmatter.value.blog
    if (device.value === 'mobile') return blog?.pageSizeByDevice?.mobile ?? 6
    if (device.value === 'tablet') return blog?.pageSizeByDevice?.tablet ?? 10
    return blog?.pageSize ?? 20
  })

  // 只为首页提供响应式配置，保留原始页面数据和主题的分页、筛选逻辑。
  provide(dataSymbol, {
    ...data,
    frontmatter: computed(() => {
      const original = data.frontmatter.value
      if (original.layout !== 'home') return original
      return { ...original, blog: { ...original.blog, pageSize: pageSize.value } }
    })
  })

  let cleanup: (() => void) | undefined
  onMounted(() => {
    const mobile = window.matchMedia('(max-width: 767px)')
    const tablet = window.matchMedia('(max-width: 1199px), (pointer: coarse)')
    let initialized = false
    const update = () => {
      const previousSize = pageSize.value
      device.value = mobile.matches ? 'mobile' : tablet.matches ? 'tablet' : 'desktop'
      if (initialized && previousSize !== pageSize.value && data.frontmatter.value.layout === 'home') {
        const url = new URL(window.location.href)
        if (url.searchParams.has('pageNum')) {
          url.searchParams.delete('pageNum')
          void router.go(url.pathname + url.search + url.hash)
        }
      }
      initialized = true
    }
    mobile.addEventListener('change', update)
    tablet.addEventListener('change', update)
    update()
    cleanup = () => {
      mobile.removeEventListener('change', update)
      tablet.removeEventListener('change', update)
    }
  })
  onUnmounted(() => cleanup?.())
}
