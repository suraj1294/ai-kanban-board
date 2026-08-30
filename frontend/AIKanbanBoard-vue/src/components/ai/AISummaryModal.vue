<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { toast } from 'vue-sonner'
import { FileText, Loader2, CheckCircle2, Clock, AlertTriangle, ArrowRight } from '@lucide/vue'
import { aiApi } from '@/api'
import AppModal from '@/components/ui/AppModal.vue'

interface SectionData {
  icon: any
  title: string
  items: string[]
  color: string
}

const props = defineProps<{
  open: boolean
  boardId: string
}>()

const emit = defineEmits<{
  close: []
}>()

const loading = ref(false)
const summary = ref<{
  headline?: string
  completed?: string[]
  inProgress?: string[]
  risks?: string[]
  recommendations?: string[]
} | null>(null)

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) return
    summary.value = null
    loading.value = true
    aiApi
      .summary(props.boardId)
      .then((s) => {
        summary.value = typeof s === 'string' ? { headline: s } : s
      })
      .catch((err: any) => {
        toast.error(err.message)
        emit('close')
      })
      .finally(() => {
        loading.value = false
      })
  },
)

const sections = computed<SectionData[]>(() => [
  { icon: CheckCircle2, title: 'Completed', items: summary.value?.completed ?? [], color: '#10b981' },
  { icon: Clock, title: 'In progress', items: summary.value?.inProgress ?? [], color: '#fbbf24' },
  { icon: AlertTriangle, title: 'Risks & blockers', items: summary.value?.risks ?? [], color: '#f43f5e' },
  { icon: ArrowRight, title: 'Recommendations', items: summary.value?.recommendations ?? [], color: '#818cf8' },
])
</script>

<template>
  <AppModal :open="open" size="lg" @close="emit('close')">
    <div class="mb-1 flex items-center gap-2">
      <FileText class="h-5 w-5 text-brand-500" />
      <h2 class="font-display text-lg font-semibold tracking-tight">AI Sprint Summary</h2>
    </div>

    <div v-if="loading" class="flex items-center justify-center gap-2 py-12 text-muted">
      <Loader2 class="h-5 w-5 animate-spin text-brand-500" /> Analyzing board…
    </div>

    <div v-else-if="summary" class="mt-5 space-y-5">
      <p
        v-if="summary.headline"
        class="rounded-2xl border border-brand-500/15 bg-brand-50 p-4 text-sm leading-relaxed"
      >
        {{ summary.headline }}
      </p>

      <div v-for="s in sections" :key="s.title">
        <template v-if="s.items.length">
          <h4 class="mb-2 flex items-center gap-2 text-sm font-semibold" :style="{ color: s.color }">
            <component :is="s.icon" class="h-4 w-4" /> {{ s.title }}
          </h4>
          <ul class="space-y-1.5">
            <li v-for="(it, i) in s.items" :key="i" class="flex gap-2 text-sm text-muted">
              <span class="mt-1.5 h-1 w-1 shrink-0 rounded-full" :style="{ backgroundColor: s.color }" />
              {{ it }}
            </li>
          </ul>
        </template>
      </div>
    </div>
  </AppModal>
</template>
