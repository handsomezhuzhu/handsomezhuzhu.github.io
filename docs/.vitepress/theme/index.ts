import BlogTheme from '@sugarat/theme'
import { defineComponent, h } from 'vue'
import BackgroundSlider from './components/BackgroundSlider.vue'
import PostQuantumTlsFooter from './components/PostQuantumTlsFooter.vue'
import { useAppearanceTransition } from './useAppearanceTransition'
import { useResponsivePagination } from './useResponsivePagination'

// 自定义样式重载
import './style.scss'

// 自定义主题色
// import './user-theme.css'

export default {
  ...BlogTheme,
  Layout: defineComponent({
    setup() {
      useAppearanceTransition()
      useResponsivePagination()
      return () => h(BlogTheme.Layout, null, {
        'layout-bottom': () => [h(BackgroundSlider), h(PostQuantumTlsFooter)]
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
