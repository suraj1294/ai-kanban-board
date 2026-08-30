<script setup lang="ts">
import { FileText, Loader2 } from '@lucide/vue'

interface SummaryMarkdownBlock {
  type: 'heading' | 'paragraph' | 'bullet'
  text: string
}

const props = defineProps<{
  open: boolean
  status: 'idle' | 'loading' | 'error'
  message?: string
  thinking?: string
  markdown?: string
  streamedText?: string
}>()

const emit = defineEmits<{
  close: []
  retry: []
}>()

const summaryMarkdownBlocks = computed<SummaryMarkdownBlock[]>(() => parseSummaryMarkdown(props.markdown || props.streamedText || ''))

function parseSummaryMarkdown(markdown: string): SummaryMarkdownBlock[] {
  return markdown
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      if (line.startsWith('#')) return { type: 'heading', text: line.replace(/^#+\s*/, '') }
      if (/^[-*]\s+/.test(line)) return { type: 'bullet', text: line.replace(/^[-*]\s+/, '') }
      return { type: 'paragraph', text: line }
    })
}
</script>

<template>
  <div
    v-if="open"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/35 px-4 backdrop-blur-sm"
    @click.self="emit('close')"
  >
    <div class="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-line bg-surface p-6 shadow-(--shadow-lift) no-scrollbar">
      <div class="mb-1 flex items-center gap-2">
        <FileText class="h-5 w-5 shrink-0 text-brand-600" />
        <h2 class="font-display text-lg font-semibold tracking-tight text-ink">AI Sprint Summary</h2>
      </div>

      <div v-if="status === 'loading'" class="py-6">
        <div class="mb-5 flex items-center justify-center gap-2 text-sm text-muted">
          <Loader2 class="h-5 w-5 animate-spin text-brand-600" /> Writing sprint summary…
        </div>

        <div v-if="summaryMarkdownBlocks.length" class="rounded-3xl border border-line bg-muted/10 p-5">
          <div class="space-y-3">
            <template v-for="(block, index) in summaryMarkdownBlocks" :key="`${block.type}-${index}-${block.text}`">
              <h3 v-if="block.type === 'heading'" class="pt-2 font-display text-base font-semibold tracking-tight text-ink first:pt-0">
                {{ block.text }}
              </h3>
              <p v-else-if="block.type === 'paragraph'" class="text-sm leading-relaxed text-muted">
                {{ block.text }}
              </p>
              <div v-else class="flex gap-2 text-sm leading-relaxed text-muted">
                <span class="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                <span>{{ block.text }}</span>
              </div>
            </template>
            <span class="inline-block h-4 w-2 animate-pulse rounded-sm bg-brand-500 align-middle" />
          </div>
        </div>

        <div v-else class="mt-6 space-y-4">
          <div v-if="thinking" class="flex items-center gap-2 rounded-2xl border border-brand-500/15 bg-brand-50 px-4 py-3 text-sm text-brand-700">
            <span class="flex gap-1">
              <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-500" />
              <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-500 [animation-delay:150ms]" />
              <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-500 [animation-delay:300ms]" />
            </span>
            {{ thinking }}
          </div>
          <div class="grid gap-3">
            <div class="h-16 animate-pulse rounded-2xl bg-brand-50" />
            <div class="h-10 animate-pulse rounded-2xl bg-muted/20" />
            <div class="h-10 animate-pulse rounded-2xl bg-muted/20" />
          </div>
        </div>
      </div>

      <div v-else-if="status === 'error'" class="rounded-2xl border border-priority-urgent/20 bg-priority-urgent/5 p-4 text-priority-urgent">
        <p class="text-sm font-semibold">Couldn’t summarize board</p>
        <p class="mt-1 text-sm">{{ message }}</p>
        <button class="mt-3 text-sm font-bold text-priority-urgent underline-offset-4 hover:underline" @click="emit('retry')">
          Try again
        </button>
      </div>

      <div v-else-if="summaryMarkdownBlocks.length" class="mt-5 rounded-3xl border border-line bg-muted/10 p-5">
        <div class="space-y-3">
          <template v-for="(block, index) in summaryMarkdownBlocks" :key="`${block.type}-${index}-${block.text}`">
            <h3 v-if="block.type === 'heading'" class="pt-2 font-display text-base font-semibold tracking-tight text-ink first:pt-0">
              {{ block.text }}
            </h3>
            <p v-else-if="block.type === 'paragraph'" class="text-sm leading-relaxed text-muted">
              {{ block.text }}
            </p>
            <div v-else class="flex gap-2 text-sm leading-relaxed text-muted">
              <span class="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
              <span>{{ block.text }}</span>
            </div>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>
