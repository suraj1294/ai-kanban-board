<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import {
  Search, Plus, LayoutGrid, LayoutDashboard,
  CornerDownLeft, CheckSquare, Calendar, Users, Settings,
} from '@lucide/vue'
import { useBoardsStore } from '@/stores/boards'
import { cn } from '@/utils/constants'

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  close: []
  createBoard: []
}>()

const boardsStore = useBoardsStore()
const router = useRouter()
const query = ref('')
const active = ref(0)
const inputRef = ref<HTMLInputElement | null>(null)

watch(
  () => props.open,
  async (isOpen) => {
    if (isOpen) {
      query.value = ''
      active.value = 0
      await nextTick()
      inputRef.value?.focus()
    }
  },
)

interface CommandItem {
  id: string
  label: string
  icon?: any
  sub?: string
  color?: string | null
  onSelect: () => void
}

const items = computed<CommandItem[]>(() => {
  const actions: CommandItem[] = [
    { id: 'create', label: 'Create new board', icon: Plus, onSelect: () => { emit('close'); emit('createBoard') } },
    { id: 'dashboard', label: 'Go to dashboard', icon: LayoutDashboard, onSelect: () => { emit('close'); router.push('/dashboard') } },
    { id: 'my-tasks', label: 'Go to My Tasks', icon: CheckSquare, onSelect: () => { emit('close'); router.push('/my-tasks') } },
    { id: 'calendar', label: 'Go to Calendar', icon: Calendar, onSelect: () => { emit('close'); router.push('/calendar') } },
    { id: 'team', label: 'Go to Team', icon: Users, onSelect: () => { emit('close'); router.push('/team') } },
    { id: 'settings', label: 'Go to Settings', icon: Settings, onSelect: () => { emit('close'); router.push('/settings') } },
  ]

  const boardItems: CommandItem[] = boardsStore.boards.map((b) => ({
    id: `board-${b.id}`,
    label: b.title,
    sub: 'Board',
    icon: LayoutGrid,
    color: b.color,
    onSelect: () => { emit('close'); router.push(`/board/${b.id}`) },
  }))

  const all = [...actions, ...boardItems]
  if (!query.value.trim()) return all
  const q = query.value.toLowerCase()
  return all.filter((i) => i.label.toLowerCase().includes(q))
})

function run(item: CommandItem) {
  item?.onSelect?.()
}

function onKeyDown(e: KeyboardEvent) {
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    active.value = Math.min(active.value + 1, items.value.length - 1)
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    active.value = Math.max(active.value - 1, 0)
  } else if (e.key === 'Enter') {
    e.preventDefault()
    run(items.value[active.value]!)
  } else if (e.key === 'Escape') {
    emit('close')
  }
}
</script>

<template>
  <Teleport to="body">
    <Transition name="cmd">
      <div
        v-if="open"
        class="fixed inset-0 z-[60] flex items-start justify-center p-4 pt-[12vh]"
      >
        <div class="fixed inset-0 bg-ink/35 backdrop-blur-sm" @click="emit('close')" />
        <div
          class="card relative z-10 w-full max-w-xl overflow-hidden rounded-3xl shadow-[var(--shadow-lift)]"
        >
          <div class="flex items-center gap-3 border-b px-4">
            <Search class="h-4 w-4 text-faint" />
            <input
              ref="inputRef"
              v-model="query"
              class="h-12 w-full bg-transparent text-sm outline-none placeholder:text-faint"
              placeholder="Search boards or run a command…"
              @keydown="onKeyDown"
              @input="active = 0"
            />
          </div>

          <div class="max-h-80 overflow-y-auto p-2">
            <p v-if="!items.length" class="px-3 py-6 text-center text-sm text-faint">
              No results
            </p>
            <button
              v-for="(item, i) in items"
              :key="item.id"
              class="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors"
              :class="active === i ? 'bg-brand-50 text-brand-700' : 'text-muted'"
              @mouseenter="active = i"
              @click="run(item)"
            >
              <span
                v-if="item.color"
                class="h-3.5 w-3.5 rounded-full"
                :style="{ backgroundColor: item.color }"
              />
              <component :is="item.icon" v-else class="h-4 w-4" />
              <span class="flex-1 truncate">{{ item.label }}</span>
              <span v-if="item.sub" class="text-[11px] text-faint">{{ item.sub }}</span>
              <CornerDownLeft v-if="active === i" class="h-3.5 w-3.5 text-faint" />
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.cmd-enter-active { transition: opacity 0.18s cubic-bezier(0.16, 1, 0.3, 1); }
.cmd-leave-active { transition: opacity 0.18s cubic-bezier(0.16, 1, 0.3, 1); }
.cmd-enter-from { opacity: 0; }
.cmd-leave-to { opacity: 0; }
.cmd-enter-active > div:nth-child(2) { transition: all 0.18s cubic-bezier(0.16, 1, 0.3, 1); }
.cmd-leave-active > div:nth-child(2) { transition: all 0.18s cubic-bezier(0.16, 1, 0.3, 1); }
.cmd-enter-from > div:nth-child(2) { opacity: 0; transform: scale(0.98) translateY(-8px); }
.cmd-leave-to > div:nth-child(2) { opacity: 0; transform: scale(0.98) translateY(-4px); }
</style>
