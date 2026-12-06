import BlogTheme from '@sugarat/theme'
import { defineComponent, h } from 'vue'
import ArticleSidebar from './components/ArticleSidebar.vue'
import BackgroundSlider from './components/BackgroundSlider.vue'
import { useAppearanceTransition } from './useAppearanceTransition'
import { useLiquidGlass } from './useLiquidGlass'
import { useResponsivePagination } from './useResponsivePagination'
import { provideWallpaper } from './wallpaper'

// 自定义样式重载
import './style.scss'
import './glass.scss'
import './home.scss'
import './article.scss'

// 自定义主题色
// import './user-theme.css'

export default {
  ...BlogTheme,
  Layout: defineComponent({
    setup() {
      const wallpaper = provideWallpaper()
      useAppearanceTransition(wallpaper.ready)
      useResponsivePagination()
      useLiquidGlass(wallpaper)
      return () => h(BlogTheme.Layout, null, {
        'layout-bottom': () => h(BackgroundSlider),
        'sidebar-nav-before': () => h(ArticleSidebar)
      })
    }
  }),
  enhanceApp({ app, router, siteData }) {
    // 调用原主题的 enhanceApp
    if (BlogTheme.enhanceApp) {
      BlogTheme.enhanceApp({ app, router, siteData })
    }
  }
}
