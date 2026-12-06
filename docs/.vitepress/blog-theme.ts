// 主题独有配置
import { getThemeConfig } from '@sugarat/theme/node'

// 开启RSS支持（RSS配置）
import type { Theme } from '@sugarat/theme'

const baseUrl = 'https://zhuzihan.com'
const RSS: Theme.RSSOptions = {
  title: 'SIMON BLOG',
  baseUrl,
  copyright: 'Copyright (c) 2025-present, SIMON',
  description: '同是天涯沦落人，相逢何必曾相识',
  language: 'zh-cn',
  // image: 'https://your-blog-domain.com/logo.jpg',
  // favicon: 'https://your-blog-domain.com/favicon.ico',
}

// 所有配置项，详见文档: https://theme.sugarat.top/
const blogTheme = getThemeConfig({
  // 开启RSS支持
  RSS,

  search: {
    btnPlaceholder: '搜索',
    placeholder: '搜索文章',
    emptyText: '没有找到相关文章',
    loadingText: '搜索中…',
    heading: '找到 {{searchResult}} 条结果',
    toSelect: '打开',
    toNavigate: '切换结果',
    toClose: '关闭',
    resetSearch: '清空搜索',
    displayDetailedList: '切换结果详情'
  },

  // 默认开启 markdown 图表支持（会增加一定的构建耗时）
  mermaid: true,

  // 使用自定义淡入淡出，关闭主题自带的圆形转场。
  darkTransition: false,

  // 页脚
  footer: {
    // message 字段支持配置为HTML内容，配置多条可以配置为数组
    message: [
      '<span>联系邮箱：<a href="mailto:zhuzihan@zhuzihan.com">zhuzihan@zhuzihan.com</a></span>',
      '<span>其他站点：<a href="https://www.zzh6.com" target="_blank" rel="noopener">www.zzh6.com</a> ｜ <a href="https://www.9q.hk" target="_blank" rel="noopener">www.9q.hk</a></span>',
    ],
    copyright: 'MIT License | SIMON',
    version: false,
    icpRecord: {
      name: '滇ICP备2025074424号',
      link: 'https://beian.miit.gov.cn/'
    },
    securityRecord: {
      name: '滇公网安备53250402000233号',
      link: 'https://www.beian.gov.cn/portal/index.do'
    },
  },

  // 主题色修改
  themeColor: 'vp-green',

  // 文章默认作者
  author: 'SIMON',

  // 友链
  friend: [
    {
      nickname: 'NoahのBlog',
      des: '我们生来就是为了成为自己，\n而不是成为某种正确的人',
      avatar: 'friends/noah.png',
      url: 'https://blog.noah0932.top/',
    },
    {
      nickname: 'LINUX DO',
      des: '真诚、友善、团结、专业，\n共建你我引以为荣之社区。',
      avatar:
        'linuxdo.png',
      url: 'https://linux.do/',
    },
    {
      nickname: '小丁的个人站',
      des: '月色被你揉碎在眼底 | 世界探索家',
      avatar:
        'friends/xiaoding.jpg',
      url: 'https://www.xiaoding77.com/',
    },
    
    {
    nickname: "Stevezxc",
    url: "https://stevezxc.github.io/",
    avatar: "friends/stevezxc.svg",
    des: "Ceaseless Seeker"
    },
    {
      nickname: 'HeZhen\'s Blog',
      des: '什么都略懂一点，生活更多彩一些',
      avatar: 'friends/hezhen.png',
      url: 'https://blog.hezhen.cc/',
    },
  ],

  // 公告
  //  popover: {
  //    title: '公告',
  //    body: [
  //     { type: 'text', content: '👇公众号👇---👇 微信 👇' },
  //      {
  //        type: 'image',
  //        src: 'https://img.cdn.sugarat.top/mdImg/MTYxNTAxODc2NTIxMA==615018765210~fmt.webp'
  //      },
  //     {
  //        type: 'text',
  //        content: '欢迎大家加群&私信交流'
  //      },
  //      {
  //        type: 'text',
  //        content: '文章首/文尾有群二维码',
  //        style: 'padding-top:0'
  //      },
  //      {
  //      type: 'button',
  //      content: '作者博客',
  //      link: 'https://sugarat.top'
  //    },
  //    {
  //      type: 'button',
  //      content: '加群交流',
  //      props: {
  //        type: 'success'
  //      },
  //      link: 'https://theme.sugarat.top/group.html',
  //    }
  //  ],
  //  duration: 0
  //},

  comment: {
    type: 'giscus',
    options: {
      repo: 'handsomezhuzhu/handsomezhuzhu.github.io',
      repoId: 'R_kgDOPjK9uQ',
      category: 'Q&A',
      categoryId: 'DIC_kwDOPjK9uc4CukWC',
      mapping: 'pathname',
      //reactionsEnabled: true,
      //emitMetadata: false,
      inputPosition: 'top',
      //theme: 'preferred_color_scheme',
      lang: 'zh-CN',
    },
    mobileMinify: false
  }
})

export { blogTheme }
