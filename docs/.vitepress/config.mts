import { defineConfig } from 'vitepress'

// 导入主题的配置
import { blogTheme, enBlogUIConfig } from './blog-theme'
import { createOpenGraphTags, SITE_ORIGIN } from './og'

// 站点 origin，同时用于生成 canonical / sitemap 与 OG 标签的绝对地址
// 部署到其它域名时用环境变量覆盖：SITE_ORIGIN=https://xxx.com
const siteOrigin = SITE_ORIGIN

// 如果使用 GitHub/Gitee Pages 等公共平台部署
// 通常需要修改 base 路径，通常为“/仓库名/”
// 如果项目名已经为 name.github.io 域名，则不需要修改！
// const base = process.env.GITHUB_ACTIONS === 'true'
//   ? '/vitepress-blog-sugar-template/'
//   : '/'

// Vitepress 默认配置
// 详见文档：https://vitepress.dev/reference/site-config
export default defineConfig({
  // 继承博客主题(@sugarat/theme)
  extends: blogTheme,
  // base,
  // 站点绝对地址：用于 canonical、sitemap.xml 以及分享卡片的 og:url / og:image
  site: siteOrigin,
  lang: 'zh-cn',
  title: 'SIMON BLOG',
  description: '同是天涯沦落人，相逢何必曾相识',
  // 多语言：root 为中文主站，en 为英文分支（docs/en/）。
  // 注意：VitePress 的 site.locales 必须在最终 config 里声明，
  // 放在 extends 继承的主题里不会进入 $siteData，导致英文页回退到 root。
  locales: {
    root: {
      label: '简体中文',
      lang: 'zh-cn',
    },
    en: {
      label: 'English',
      lang: 'en',
      title: 'SIMON BLOG',
      description: 'Tencent Cloud International and cross-border cloud notes',
      themeConfig: {
        // 根级 themeConfig 中的中文项会被 locale 覆盖（浅合并）
        outline: { level: [2, 3], label: 'On this page' },
        returnToTopLabel: 'Back to top',
        sidebarMenuLabel: 'Related posts',
        lastUpdatedText: 'Last updated',
        logo: '/logo.jpg',
        socialLinks: [{ icon: 'github', link: 'https://github.com/handsomezhuzhu' }],
        nav: [
          { text: 'Home', link: '/en/' },
          { text: 'Tencent Cloud Deals', link: '/en/sop/intl/tencent-cloud.html' },
          { text: 'Cross-Border', link: '/en/sop/intl/tencent-lighthouse.html' },
          { text: 'AI Office', link: '/en/sop/intl/tencent-workbuddy.html' },
          { text: 'Promotions', link: '/en/sop/intl/tencent-promo.html' },
          { text: 'About', link: 'https://github.com/handsomezhuzhu' },
        ],
      },
    },
  },
  lastUpdated: true,
  markdown: {
    math: true
  },
  // 详见：https://vitepress.dev/zh/reference/site-config#head
  head: [
    // 配置网站的图标（显示在浏览器的 tab 上）
    // ['link', { rel: 'icon', href: `${base}favicon.ico` }], // 修改了 base 这里也需要同步修改
    ['link', { rel: 'icon', href: '/favicon.ico' }],
    // 预加载正文字体（首屏关键资源，提前下载）
    ['link', { rel: 'preload', href: '/fonts/harmony-sans-sc-regular.woff2', as: 'font', type: 'font/woff2', crossorigin: '' }]
  ],
  themeConfig: {
    // 展示 2,3 级标题在目录中
    outline: {
      level: [2, 3],
      label: '目录'
    },
    // 默认文案修改
    returnToTopLabel: '回到顶部',
    sidebarMenuLabel: '相关文章',
    lastUpdatedText: '上次更新于',

    // 主题级多语言：英文分支的 UI 文案。
    // 主题运行时按 localeIndex 读取 themeConfig.blog.locales[locale]，
    // 与 VitePress 的 site.locales 是两套结构，页面文章列表由主题插件注入。
    blog: {
      locales: {
        en: {
          tag: { title: '🏷 Tags' },
          ...enBlogUIConfig,
        },
      },
    },



    // 设置logo
    logo: '/logo.jpg',
    // editLink: {
    //   pattern:
    //     'https://github.com/ATQQ/sugar-blog/tree/master/packages/blogpress/:path',
    //   text: '去 GitHub 上编辑内容'
    // },
    nav: [
      { text: '首页', link: '/' },
//      { text: '导航页', link: 'http://home.zhuzihan.com/' },
      { text: '个人导航', link: 'https://home.zhuzihan.com/' },
      { text: '主题仓库', link: 'https://github.com/ATQQ/sugar-blog/tree/master/packages/theme' },
      { text: '关于作者', link: 'https://github.com/handsomezhuzhu' },
      { text: '探针', link: 'https://status.zhuzihan.com/' },
      { text: 'AI API测活', link: 'https://api-test.zhuzihan.com/' },
      { text: '文件快递柜', link: 'https://file.zhuzihan.com/' },
//      { text: 'OpenWebUI', link: 'https://ai.zhuzihan.com/' },
      { text: '临时2fa', link: 'https://2fa.zhuzihan.com/' },
      { text: 'English', link: '/en/' }
      
    ],
    socialLinks: [
      {
        icon: 'github',
        link: 'https://github.com/handsomezhuzhu'
      }
    ],
    // 主题级多语言：英文分支 UI 文案（主题按 localeIndex 读取）
    blog: {
      locales: {
        en: {
          tag: { title: '🏷 Tags' },
          ...enBlogUIConfig,
        },
      },
    },
  },
  vite: {
    css: {
      preprocessorOptions: {
        scss: {
          api: 'modern-compiler'
        }
      }
    }
  },
  // 为每个页面注入 Open Graph / Twitter Card 标签
  // 微信、QQ 等抓取链接时靠这些标签渲染分享卡片（标题、描述、封面图）
  transformHead(ctx) {
    return createOpenGraphTags(ctx)
  }
})

