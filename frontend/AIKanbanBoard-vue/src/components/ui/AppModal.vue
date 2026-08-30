<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import { X } from '@lucide/vue'
import { cn } from '@/utils/constants'

const props = withDefaults(
  defineProps<{
    open: boolean
    title?: string
    description?: string
    size?: 'sm' | 'md' | 'lg' | 'xl'
  }>(),
  { size: 'md' },
)

const emit = defineEmits<{
  close: []
}>()

const widths: Record<string, string> = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-3xl',
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') emit('close')
}

onMounted(() => {
  if (props.open) document.addEventListener('keydown', onKey)
})

onUnmounted(() => {
  document.removeEventListener('keydown', onKey)
})
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div
        v-if="open"
        class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4 sm:p-8"
      >
        <div class="fixed inset-0 bg-ink/35 backdrop-blur-sm" @click="emit('close')" />
        <div
          :class="
            cn(
              'card relative z-10 mt-8 w-full rounded-3xl p-6 shadow-[var(--shadow-lift)]',
              widths[props.size],
            )
          "
        >
          <!-- Header -->
          <div v-if="title" class="mb-5 flex items-start justify-between gap-4">
            <div>
              <h2 class="font-display text-lg font-semibold tracking-tight">
                {{ title }}
              </h2>
              <p v-if="description" class="mt-1 text-sm text-muted">
                {{ description }}
              </p>
            </div>
            <button
              class="-mr-1 -mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-ink"
              @click="emit('close')"
            >
              <X class="h-4.5 w-4.5" />
            </button>
          </div>
          <!-- Body -->
          <slot />
          <!-- Footer -->
          <div v-if="$slots.footer" class="mt-6 flex justify-end gap-2">
            <slot name="footer" />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal-enter-active {
  transition: opacity 0.22s cubic-bezier(0.16, 1, 0.3, 1);
}
.modal-leave-active {
  transition: opacity 0.22s cubic-bezier(0.16, 1, 0.3, 1);
}
.modal-enter-from {
  opacity: 0;
}
.modal-leave-to {
  opacity: 0;
}

.modal-enter-active > div:last-child {
  transition: all 0.22s cubic-bezier(0.16, 1, 0.3, 1);
}
.modal-leave-active > div:last-child {
  transition: all 0.22s cubic-bezier(0.16, 1, 0.3, 1);
}
.modal-enter-from > div:last-child {
  opacity: 0;
  transform: scale(0.97) translateY(10px);
}
.modal-leave-to > div:last-child {
  opacity: 0;
  transform: scale(0.98) translateY(8px);
}
</style>
