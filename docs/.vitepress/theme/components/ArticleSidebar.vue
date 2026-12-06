<script setup lang="ts">
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'

const { frontmatter } = useData()
const home = withBase('/')
const tags = computed(() => {
  const values = frontmatter.value.tags ?? []
  return (Array.isArray(values) ? values : [values]).flat().filter((tag): tag is string => typeof tag === 'string' && !!tag.trim())
})
</script>

<template>
  <div class="article-sidebar-tools" data-pagefind-ignore="all">
    <div class="article-sidebar-actions" data-liquid-group>
      <a :href="`${home}#blog-articles`" data-liquid-control>
        <span class="vpi-arrow-left" aria-hidden="true" /> 全部文章
      </a>
    </div>
    <div v-if="tags.length" class="article-sidebar-tags" aria-label="文章标签" role="group">
      <a v-for="tag in new Set(tags)" :key="tag" :href="`${home}?tag=${encodeURIComponent(tag)}#blog-articles`">{{ tag }}</a>
    </div>
  </div>
</template>
