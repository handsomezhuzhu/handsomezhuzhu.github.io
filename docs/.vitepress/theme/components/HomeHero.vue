<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useData } from 'vitepress'
import type { DefaultTheme } from 'vitepress/theme'

const { frontmatter, site, theme } = useData<DefaultTheme.Config>()
const blog = computed(() => frontmatter.value.blog)
const quotes = computed<string[]>(() => [...new Set<string>(blog.value?.inspiring ?? [])])
const quoteIndex = ref(0)
const quote = computed(() => quotes.value[quoteIndex.value] || blog.value?.motto || site.value.description)
const authorSite = computed(() => theme.value.nav?.find((item): item is DefaultTheme.NavItemWithLink =>
  'link' in item && item.text === '个人主页')?.link)
let motion: MediaQueryList | undefined
let timer: ReturnType<typeof setInterval> | undefined

function updateRotation() {
  clearInterval(timer)
  const delay = blog.value?.inspiringTimeout
  if (delay > 0 && quotes.value.length > 1 && !motion?.matches) {
    timer = setInterval(nextQuote, delay)
  }
}

function nextQuote() {
  quoteIndex.value = (quoteIndex.value + 1) % quotes.value.length
}

function cycleQuote() {
  nextQuote()
  updateRotation()
}

watch([() => blog.value?.inspiringTimeout, quotes], () => {
  if (quoteIndex.value >= quotes.value.length) quoteIndex.value = 0
  if (motion) updateRotation()
})

onMounted(() => {
  motion = matchMedia('(prefers-reduced-motion: reduce)')
  motion.addEventListener('change', updateRotation)
  updateRotation()
})

onUnmounted(() => {
  motion?.removeEventListener('change', updateRotation)
  clearInterval(timer)
})
</script>

<template>
  <section class="blog-hero" aria-labelledby="home-title">
    <div class="blog-hero-copy">
      <h1 id="home-title">{{ blog?.name || site.title }}</h1>
      <div v-if="quote" class="blog-hero-quote">
        <component :is="quotes.length > 1 ? 'button' : 'p'" :type="quotes.length > 1 ? 'button' : undefined"
          :title="quotes.length > 1 ? '切换题词' : undefined" @click="quotes.length > 1 && cycleQuote()">
          <Transition name="hero-quote" mode="out-in">
            <span :key="quoteIndex">{{ quote }}</span>
          </Transition>
        </component>
      </div>
      <div class="blog-hero-actions" data-liquid-group>
        <a href="#blog-articles" data-liquid-control data-liquid-active class="blog-hero-primary">
          浏览文章 <span class="vpi-arrow-down" aria-hidden="true" />
        </a>
        <a v-if="authorSite" :href="authorSite" target="_blank" rel="noopener noreferrer" data-liquid-control class="vp-external-link-icon">
          个人主页
        </a>
      </div>
    </div>
  </section>
  <h2 id="blog-articles" tabindex="-1">文章</h2>
</template>
