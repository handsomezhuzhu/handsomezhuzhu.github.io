<script setup lang="ts">
import { inject, onMounted, onUnmounted, ref, watch } from 'vue'
import { useWallpaper } from '../wallpaper'

const { isDark, isArticle, visible, image, displayedImage, images, index, step } = useWallpaper()
const toggleAppearance = inject<() => void | Promise<void>>('toggle-appearance')
const isDev = import.meta.env.DEV
const paused = ref(false)
let motion: MediaQueryList | undefined
let timer: ReturnType<typeof setInterval> | undefined

function restartRotation() {
  clearInterval(timer)
  if (!visible.value || paused.value || motion?.matches || document.hidden) return

  const next = new Image()
  next.src = images.value[(index.value + 1) % images.value.length]
  timer = setInterval(() => step(1), 15000)
}

function stepBackground(direction: number) {
  paused.value = true
  step(direction)
}

watch([image, visible, paused], () => {
  if (motion) restartRotation()
})

onMounted(() => {
  motion = matchMedia('(prefers-reduced-motion: reduce)')
  motion.addEventListener('change', restartRotation)
  document.addEventListener('visibilitychange', restartRotation)
  restartRotation()
})

onUnmounted(() => {
  clearInterval(timer)
  motion?.removeEventListener('change', restartRotation)
  document.removeEventListener('visibilitychange', restartRotation)
})
</script>

<template>
  <ClientOnly>
    <div v-if="visible" :key="isDark ? 'dark' : 'light'" class="bg-slider-container" :class="{ 'is-article': isArticle }" aria-hidden="true">
      <Transition name="bg-fade">
        <div :key="displayedImage" class="bg-slide-item" :style="{ backgroundImage: 'url(' + displayedImage + ')' }" />
      </Transition>
    </div>
    <details v-if="isDev && visible" class="bg-debug-panel">
      <summary>背景调试</summary>
      <p>{{ displayedImage.split('/').pop() }} · {{ index + 1 }}/{{ images.length }}</p>
      <div class="bg-debug-actions">
        <button type="button" @click="stepBackground(-1)">上一张</button>
        <button type="button" @click="stepBackground(1)">下一张</button>
        <button type="button" @click="toggleAppearance?.()">切到{{ isDark ? '浅色' : '暗色' }}</button>
        <button type="button" @click="paused = !paused">{{ paused ? '继续轮播' : '暂停轮播' }}</button>
      </div>
    </details>
  </ClientOnly>
</template>

<style scoped>
.bg-slider-container {
  position: fixed;
  inset: 0;
  z-index: -10;
  pointer-events: none;
  overflow: hidden;
}

.bg-slider-container.is-article {
  opacity: var(--glass-reading-wallpaper, .12);
}

.bg-slide-item {
  position: absolute;
  inset: 0;
  z-index: 2;
  background-size: cover;
  background-position: center;
}

.bg-fade-enter-active {
  transition: opacity 1.5s ease;
}

.bg-fade-leave-active {
  z-index: 1;
  transition: opacity 1.5s ease;
}

.bg-fade-enter-from {
  opacity: 0;
}

.bg-debug-panel {
  position: fixed;
  bottom: 16px;
  left: 16px;
  z-index: 49;
  max-width: calc(100vw - 32px);
  padding: 6px 12px;
  border: 1px solid var(--glass-edge);
  border-radius: 16px;
  background: var(--glass-raised);
  color: var(--vp-c-text-2);
  font-size: 12px;
}

summary {
  cursor: pointer;
}

.bg-debug-panel p {
  margin: 6px 0;
}

.bg-debug-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 4px 0;
}

.bg-debug-actions button {
  padding: 4px 8px;
  border-radius: 8px;
  background: var(--vp-c-default-soft);
}

@media (prefers-reduced-motion: reduce) {
  .bg-fade-enter-active,
  .bg-fade-leave-active {
    transition: none;
  }
}
</style>
