<script setup lang="ts">
import { onMounted, ref } from 'vue'

const hybridGroups = new Set(['x25519mlkem768', 'x25519kyber768draft00'])
const classicalGroups = /^(?:X25519|X448|P-?(?:256|384|521)|secp(?:256|384|521)r1|ffdhe(?:2048|3072|4096|6144|8192))$/i
const unavailable = '无法自动确认'
const status = ref(unavailable)

onMounted(async () => {
  if (window.location.protocol !== 'https:') {
    status.value = '当前页面未使用 HTTPS'
    return
  }

  status.value = '正在检测…'
  try {
    const response = await fetch('/cdn-cgi/trace', {
      cache: 'no-store',
      credentials: 'omit',
      redirect: 'error',
      signal: AbortSignal.timeout(5000)
    })

    if (!response.ok || !response.headers.has('cf-ray') ||
      !response.headers.get('content-type')?.startsWith('text/plain')) {
      status.value = unavailable
      return
    }

    // 诊断响应还包含 IP 等信息。只读取密钥交换组，不输出或保存其他字段。
    const trace = await response.text()
    const group = /^kex=([a-z0-9-]+)\r?$/im.exec(trace)?.[1]
    if (group && hybridGroups.has(group.toLowerCase())) {
      status.value = `已协商抗量子密钥交换（${group}）`
    } else if (group && classicalGroups.test(group)) {
      status.value = `使用传统密钥交换（${group}）`
    } else {
      status.value = unavailable
    }
  } catch {
    status.value = unavailable
  }
})
</script>

<template>
  <div class="pqc-footer">
    <p role="status">抗量子 TLS 探测 · {{ status }}</p>
    <details>
      <summary>如何核验</summary>
      <p>自动结果来自本站同域诊断请求。要确认打开此页面时使用的算法，可在 Chrome 开发者工具的「安全」面板查看本站连接的「密钥交换」。显示 <code>X25519MLKEM768</code> 即表示协商了抗量子混合密钥交换。</p>
    </details>
  </div>
</template>

<style scoped>
.pqc-footer {
  padding: 12px 16px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-2);
  text-align: center;
  font-size: 13px;
  line-height: 1.6;
}

.pqc-footer summary {
  width: fit-content;
  margin: auto;
  color: var(--vp-c-brand-1);
  cursor: pointer;
}

.pqc-footer details p {
  max-width: 40rem;
  margin: 4px auto 0;
}
</style>
