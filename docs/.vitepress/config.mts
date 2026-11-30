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
  // 中英文切换：root 为中文主站，en 为英文分支（docs/en/）。
  // site.locales 必须写在最终 config 里，放在 extends 的主题中不会进入 $siteData。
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
        // 根级 themeConfig 的中文项会被 locale 覆盖（浅合并）
        outline: { level: [2, 3], label: 'On this page' },
        langMenuLabel: 'Language / 语言',
        returnToTopLabel: 'Back to top',
        sidebarMenuLabel: 'Related posts',
        lastUpdatedText: 'Last updated',
        logo: '/logo.jpg',
        socialLinks: [{ icon: 'github', link: 'https://github.com/handsomezhuzhu' }],
        nav: [
          { text: 'Home', link: '/en/' },
          { text: 'Personal Homepage', link: 'https://www.zhuzihan.com/' },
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
      { text: '个人主页', link: 'https://www.zhuzihan.com/' },
      { text: '主题仓库', link: 'https://github.com/ATQQ/sugar-blog/tree/master/packages/theme' },
      { text: '关于作者', link: 'https://github.com/handsomezhuzhu' },
      { text: '探针', link: 'https://status.zhuzihan.com/' },
      { text: 'AI API测活', link: 'https://api-test.zhuzihan.com/' },
      { text: '文件快递柜', link: 'https://file.zhuzihan.com/' },
//      { text: 'OpenWebUI', link: 'https://ai.zhuzihan.com/' },
      { text: '临时2fa', link: 'https://2fa.zhuzihan.com/' }
      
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
    plugins: [
      {
        // main 分支：切换英文只换界面控件，文章列表保持中文站全部文章。
        // 主题插件按路径前缀生成 locales.en.pagesData（只含 /en/ 下文章），
        // 这里在其后把 en 替换为 root（中文）那份完整文章列表。
        name: 'blog-en-share-root-articles',
        enforce: 'post',
        configResolved(config: any) {
          const blog = config.vitepress?.site?.themeConfig?.blog
          const locales = blog?.locales
          if (!locales?.en) {
            return
          }
          const rootArticles = locales.root?.pagesData
          if (Array.isArray(rootArticles) && rootArticles.length > 0) {
            locales.en.pagesData = rootArticles
          }
        },
      },
    ],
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

