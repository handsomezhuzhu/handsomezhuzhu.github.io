<script setup lang="ts">
import { ref, computed, inject, onMounted, onUnmounted, watch } from 'vue'
import { useData } from 'vitepress'

const { isDark, frontmatter, page } = useData()
const toggleAppearance = inject<() => void | Promise<void>>('toggle-appearance', () => {
  isDark.value = !isDark.value
})

// 图片配置
const darkImages = [
  '/backgrounds/dark-forest.webp',
  '/backgrounds/dark-misty-mountains.webp',
  '/backgrounds/dark-golden-snow.webp',
  '/backgrounds/dark-golden-valley.webp',
  '/backgrounds/dark-evening-tree.webp',
  '/backgrounds/dark-mono-coast.webp',
  '/backgrounds/dark-sailboat.webp',
  '/backgrounds/dark-sea-cave.webp',
  '/backgrounds/dark-misty-coast.webp'
]

const lightImages = [
  '/backgrounds/light-forest-sunset.webp',
  '/backgrounds/light-blue-mountains.webp',
  '/backgrounds/light-cloud-sea.webp',
  '/backgrounds/light-snow-lake.webp'
]

const currentImages = computed(() => isDark.value ? darkImages : lightImages)
const currentIndex = ref(0)
const isDev = import.meta.env.DEV
const rotationPaused = ref(false)

// 控制显示的图片
const activeImage = computed(() => currentImages.value[currentIndex.value])
// const nextImage = computed(() => currentImages.value[nextIndex.value])

// 简单的淡入淡出逻辑：
// 我们使用 <transition> 包裹一个 div 作为背景
// 也可以使用两个 div 叠加，一个 fadeOut 一个 fadeIn
// 这里使用 Vue Transition Group 或 Key 切换

// --- 配置区域 ---
const INTERVAL_TIME = 15000 // 每 15 秒切换一次
// ----------------

let timer: ReturnType<typeof setInterval> | null = null

const startRotation = () => {
  stopRotation()
  if (rotationPaused.value) return
  timer = setInterval(() => {
    currentIndex.value = (currentIndex.value + 1) % currentImages.value.length
  }, INTERVAL_TIME)
}

const stopRotation = () => {
  if (timer !== null) clearInterval(timer)
  timer = null
}

// 手动检查时暂停轮播，避免刚选中的图片又被自动换走。
const pauseRotation = () => {
  rotationPaused.value = true
  stopRotation()
}

const stepBackground = (direction: number) => {
  pauseRotation()
  currentIndex.value = (currentIndex.value + direction + currentImages.value.length) % currentImages.value.length
}

const toggleDebugTheme = () => {
  pauseRotation()
  void toggleAppearance()
}

const toggleRotation = () => {
  if (rotationPaused.value) {
    rotationPaused.value = false
    startRotation()
  } else {
    pauseRotation()
  }
}

// 监听模式变化，重置索引，防止索引越界
watch(isDark, () => {
  // 切换模式时，重置 index，确保展示对应模式的第一张图
  currentIndex.value = 0
  // 避免自动轮播紧接着触发，打断主题切换动画。
  if (timer !== null) {
    startRotation()
  }
})


const preloadImages = (images: string[]) => {
  images.forEach(src => {
    const img = new Image()
    img.src = src
  })
}

onMounted(() => {
  // 预加载所有图片
  preloadImages([...darkImages, ...lightImages])
  startRotation()
})

onUnmounted(() => {
  stopRotation()
})

// 首页正常展示，文章页以低透明度复用同一套轮播；404 和自定义布局不显示。
const isArticle = computed(() => !page.value.isNotFound && (frontmatter.value.layout ?? 'doc') === 'doc')
const show = computed(() => frontmatter.value.layout === 'home' || isArticle.value)
</script>

<template>
  <ClientOnly>
    <!-- 明暗切换时重建容器，清除上一模式尚未结束的图片动画。 -->
    <div
      :key="isDark ? 'dark' : 'light'"
      v-show="show"
      class="bg-slider-container"
      :class="{ 'is-article': isArticle }"
      aria-hidden="true"
    >
      <transition name="bg-fade">
        <div
          :key="activeImage"
          class="bg-slide-item"
          :style="{ backgroundImage: `url(${activeImage})` }"
        ></div>
      </transition>
    </div>
    <aside v-if="isDev && show" class="bg-debug-panel" aria-label="背景调试工具">
      <div class="bg-debug-heading">
        <strong>背景调试 · DEV</strong>
        <span>{{ isDark ? '暗色' : '浅色' }} {{ currentIndex + 1 }}/{{ currentImages.length }} · {{ rotationPaused ? '已暂停' : '自动轮播' }}</span>
      </div>
      <div class="bg-debug-filename" :title="activeImage">{{ activeImage.split('/').pop() }}</div>
      <div class="bg-debug-actions">
        <button type="button" @click="stepBackground(-1)">上一张</button>
        <button type="button" @click="stepBackground(1)">下一张</button>
        <button type="button" @click="toggleDebugTheme">切到{{ isDark ? '浅色' : '暗色' }}</button>
        <button type="button" @click="toggleRotation">{{ rotationPaused ? '继续轮播' : '暂停轮播' }}</button>
      </div>
    </aside>
  </ClientOnly>
</template>

<style scoped>
.bg-debug-panel {
  position: fixed;
  bottom: 16px;
  left: 16px;
  z-index: 100;
  width: min(420px, calc(100vw - 32px));
  padding: 12px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 10px;
  background: var(--vp-c-bg);
  box-shadow: 0 4px 20px rgb(0 0 0 / 18%);
  color: var(--vp-c-text-1);
  font-size: 12px;
  line-height: 1.5;
}

.bg-debug-heading,
.bg-debug-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.bg-debug-heading {
  justify-content: space-between;
}

.bg-debug-filename {
  margin: 6px 0 10px;
  overflow-wrap: anywhere;
  font-family: var(--vp-font-family-mono);
}

.bg-debug-actions button {
  padding: 5px 10px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  background: var(--vp-c-bg-soft);
  color: inherit;
  cursor: pointer;
}

.bg-debug-actions button:hover {
  border-color: var(--vp-c-brand-1);
}

.bg-debug-actions button:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}

.bg-slider-container {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  z-index: -10; /* 放在最底层 */
  pointer-events: none;
  overflow: hidden;
}

/* 在整个图片容器上降低强度，轮播交叠时也不会变深或闪烁。 */
.bg-slider-container.is-article {
  opacity: 0.08;
}

.dark .bg-slider-container.is-article {
  opacity: 0.12;
}

.bg-slide-item {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-size: cover;
  background-position: center;
  /* 渐入结束移除动画类后，新图仍需在尚未移除的旧图之上。 */
  z-index: 2;
  opacity: 1;
  /* 保持与原主题一致的暗度调整，如果需要的话。
     原主题是在 .VPHome 上盖了一层渐变，所以这里只需要纯图片。
  */
}

/* Vue Transition 动画 */
.bg-fade-enter-active {
  transition: opacity 1.5s ease;
}

.bg-fade-leave-active {
  /* 旧图片保持显示，直到被新图片覆盖 */
  transition: opacity 1.5s ease;
  z-index: 1; /* 旧图片在中间 */
}

.bg-fade-enter-from {
  opacity: 0;
}

.bg-fade-enter-to {
  opacity: 1;
}

.bg-fade-leave-from {
  opacity: 1;
}

.bg-fade-leave-to {
  /* 旧图片保持不透明（或者可以设为 0 但在 enter 之后）
     这里设为 0，因为如果 enter 是 opacity 1，它覆盖在上面。
     如果设为 1，可能会在 transition 结束后突然消失，如果新图片有透明度的话。
     但我们的图片是背景图，理论上是不透明的。
     为了保险，我们让旧图片淡出，但新图片覆盖在上面。
     如果新图片淡入 (0->1) 同时旧图片淡出 (1->0)，中间时刻 (0.5+0.5) 可能会透。
     所以策略是：旧图片 保持 1 (或极慢淡出)，新图片 淡入。
  */
  opacity: 1;
}
</style>
