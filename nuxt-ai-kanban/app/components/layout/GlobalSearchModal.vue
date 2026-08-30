<script setup lang="ts">
import {
  ArrowUpRight,
  Calendar,
  CheckSquare,
  CornerDownLeft,
  FolderKanban,
  LayoutDashboard,
  LayoutGrid,
  Loader2,
  Plus,
  Search,
  Settings,
  Users,
  X,
} from '@lucide/vue'
import type { Component } from 'vue'
import type { SearchBoardResult, SearchPayload, SearchTaskResult } from '~/types/board'
import { relativeTime } from '~/utils/formatters'

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  close: []
  createBoard: []
}>()

interface CommandItem {
  kind: 'command'
  id: string
  label: string
  sub?: string
  icon: Component
  run: () => void | Promise<void>
}

type BoardActiveItem = { kind: 'board' } & SearchBoardResult
type TaskActiveItem = { kind: 'task' } & SearchTaskResult
type ActiveItem = CommandItem | BoardActiveItem | TaskActiveItem

const router = useRouter()
const query = ref('')
const status = ref<'idle' | 'loading' | 'error'>('idle')
const message = ref('')
const results = ref<SearchPayload>({ boards: [], tasks: [] })
const active = ref(0)
const inputRef = ref<HTMLInputElement | null>(null)
let debounceTimer: ReturnType<typeof setTimeout> | null = null
let requestId = 0

const trimmedQuery = computed(() => query.value.trim())
const hasQuery = computed(() => trimmedQuery.value.length >= 2)

const commands = computed<CommandItem[]>(() => [
  {
    kind: 'command',
    id: 'create',
    label: 'Create new board',
    icon: Plus,
    run: () => {
      emit('close')
      emit('createBoard')
    },
  },
  { kind: 'command', id: 'dashboard', label: 'Go to dashboard', icon: LayoutDashboard, run: () => goTo('/dashboard') },
  { kind: 'command', id: 'my-tasks', label: 'Go to My Tasks', icon: CheckSquare, run: () => goTo('/my-tasks') },
  { kind: 'command', id: 'calendar', label: 'Go to Calendar', icon: Calendar, run: () => goTo('/calendar') },
  { kind: 'command', id: 'team', label: 'Go to Team', icon: Users, run: () => goTo('/team') },
  { kind: 'command', id: 'settings', label: 'Go to Settings', icon: Settings, run: () => goTo('/settings') },
])

const filteredCommands = computed(() => {
  if (!trimmedQuery.value) return commands.value
  const q = trimmedQuery.value.toLowerCase()
  return commands.value.filter((item) => item.label.toLowerCase().includes(q))
})

const boardItems = computed<BoardActiveItem[]>(() =>
  hasQuery.value && status.value === 'idle'
    ? results.value.boards.map((board) => ({ ...board, kind: 'board' as const }))
    : [],
)

const taskItems = computed<TaskActiveItem[]>(() =>
  hasQuery.value && status.value === 'idle'
    ? results.value.tasks.map((task) => ({ ...task, kind: 'task' as const }))
    : [],
)

const activeItems = computed<ActiveItem[]>(() => [
  ...filteredCommands.value,
  ...boardItems.value,
  ...taskItems.value,
])

const hasResults = computed(() => activeItems.value.length > 0)
const commandCount = computed(() => filteredCommands.value.length)
const boardStart = computed(() => commandCount.value)
const taskStart = computed(() => commandCount.value + boardItems.value.length)

watch(
  () => props.open,
  async (open) => {
    if (open) {
      query.value = ''
      active.value = 0
      await nextTick()
      inputRef.value?.focus()
      return
    }

    resetSearch()
  },
)

watch(query, () => {
  active.value = 0
  if (debounceTimer) clearTimeout(debounceTimer)

  if (!hasQuery.value) {
    results.value = { boards: [], tasks: [] }
    status.value = 'idle'
    message.value = ''
    return
  }

  debounceTimer = setTimeout(() => search(), 180)
})

watch(activeItems, (items) => {
  if (!items.length) active.value = 0
  else if (active.value > items.length - 1) active.value = items.length - 1
})

onUnmounted(() => {
  if (debounceTimer) clearTimeout(debounceTimer)
})

async function search() {
  const current = ++requestId
  status.value = 'loading'
  message.value = ''

  try {
    const payload = await $fetch<SearchPayload>('/api/search', {
      query: { q: trimmedQuery.value },
    })

    if (current !== requestId) return
    results.value = payload
    status.value = 'idle'
  } catch (error) {
    if (current !== requestId) return
    const candidate = error as { data?: { error?: string }; message?: string }
    message.value = candidate.data?.error || candidate.message || 'Could not search workspace'
    status.value = 'error'
    results.value = { boards: [], tasks: [] }
  }
}

function resetSearch() {
  query.value = ''
  status.value = 'idle'
  message.value = ''
  results.value = { boards: [], tasks: [] }
  active.value = 0
  requestId += 1
  if (debounceTimer) clearTimeout(debounceTimer)
}

async function goTo(path: string) {
  emit('close')
  await router.push(path)
}

function isActive(index: number) {
  return active.value === index
}

function onKeyDown(event: KeyboardEvent) {
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    active.value = Math.min(active.value + 1, Math.max(activeItems.value.length - 1, 0))
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    active.value = Math.max(active.value - 1, 0)
  } else if (event.key === 'Enter') {
    event.preventDefault()
    runActive()
  } else if (event.key === 'Escape') {
    emit('close')
  }
}

function runActive() {
  const item = activeItems.value[active.value]
  if (!item) return
  runItem(item)
}

function runItem(item: ActiveItem) {
  if (item.kind === 'command') {
    item.run()
    return
  }

  if (item.kind === 'board') {
    goTo(`/board/${item.id}`)
    return
  }

  goTo(`/board/${item.board_id}`)
}
</script>

<template>
  <Teleport to="body">
    <Transition name="search-modal">
      <div v-if="open" class="fixed inset-0 z-90 flex items-start justify-center overflow-y-auto bg-ink/35 p-4 pt-[12vh] backdrop-blur-sm" @click.self="emit('close')">
        <section class="card relative w-full max-w-xl overflow-hidden rounded-3xl shadow-(--shadow-lift)" aria-labelledby="global-search-title" role="dialog" aria-modal="true">
          <div class="flex items-center gap-3 border-b px-4">
            <Search class="h-4 w-4 shrink-0 text-faint" aria-hidden="true" />
            <label id="global-search-title" for="global-search-input" class="sr-only">Search boards, tasks, or run a command</label>
            <input
              id="global-search-input"
              ref="inputRef"
              v-model="query"
              class="h-12 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-faint"
              placeholder="Search boards, tasks, or run a command…"
              autocomplete="off"
              @keydown="onKeyDown"
            >
            <button
              type="button"
              class="grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-ink"
              aria-label="Close command menu"
              @click="emit('close')"
            >
              <X class="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div class="max-h-96 overflow-y-auto p-2">
            <div v-if="status === 'error'" class="m-2 rounded-2xl border border-priority-urgent/20 bg-priority-urgent/5 p-4 text-sm text-priority-urgent" role="alert">
              <p class="font-semibold">Couldn’t search workspace</p>
              <p class="mt-1 opacity-90">{{ message }}</p>
            </div>

            <template v-if="filteredCommands.length">
              <p class="px-3 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-faint">
                Commands
              </p>
              <button
                v-for="(item, index) in filteredCommands"
                :key="item.id"
                type="button"
                class="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors"
                :class="isActive(index) ? 'bg-brand-50 text-brand-700' : 'text-muted hover:bg-surface-2 hover:text-ink'"
                @mouseenter="active = index"
                @click="runItem(item)"
              >
                <component :is="item.icon" class="h-4 w-4 shrink-0" aria-hidden="true" />
                <span class="flex-1 truncate">{{ item.label }}</span>
                <CornerDownLeft v-if="isActive(index)" class="h-3.5 w-3.5 text-faint" aria-hidden="true" />
              </button>
            </template>

            <div v-if="status === 'loading'" class="flex items-center justify-center gap-2 px-3 py-6 text-sm text-muted">
              <Loader2 class="h-4 w-4 animate-spin text-brand-600" aria-hidden="true" />
              Searching workspace…
            </div>

            <template v-if="boardItems.length">
              <p class="px-3 pb-1 pt-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-faint">
                Boards
              </p>
              <button
                v-for="(board, localIndex) in boardItems"
                :key="`board-${board.id}`"
                type="button"
                class="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors"
                :class="isActive(boardStart + localIndex) ? 'bg-brand-50 text-brand-700' : 'text-muted hover:bg-surface-2 hover:text-ink'"
                @mouseenter="active = boardStart + localIndex"
                @click="runItem(board)"
              >
                <span class="h-3.5 w-3.5 shrink-0 rounded-full" :style="{ backgroundColor: board.color || '#2f8159' }" />
                <span class="min-w-0 flex-1">
                  <span class="block truncate">{{ board.title }}</span>
                  <span class="block truncate text-[11px] text-faint">{{ board.task_count ?? 0 }} tasks · Updated {{ relativeTime(board.updated_at) }}</span>
                </span>
                <ArrowUpRight v-if="!isActive(boardStart + localIndex)" class="h-3.5 w-3.5 text-faint" aria-hidden="true" />
                <CornerDownLeft v-else class="h-3.5 w-3.5 text-faint" aria-hidden="true" />
              </button>
            </template>

            <template v-if="taskItems.length">
              <p class="px-3 pb-1 pt-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-faint">
                Tasks
              </p>
              <button
                v-for="(task, localIndex) in taskItems"
                :key="`task-${task.id}`"
                type="button"
                class="flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors"
                :class="isActive(taskStart + localIndex) ? 'bg-brand-50 text-brand-700' : 'text-muted hover:bg-surface-2 hover:text-ink'"
                @mouseenter="active = taskStart + localIndex"
                @click="runItem(task)"
              >
                <CheckSquare class="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span class="min-w-0 flex-1">
                  <span class="block truncate">{{ task.title }}</span>
                  <span class="block truncate text-[11px] text-faint">
                    {{ task.board_title }} · {{ task.column_title }}<template v-if="task.assignee_name"> · {{ task.assignee_name }}</template>
                  </span>
                </span>
                <CornerDownLeft v-if="isActive(taskStart + localIndex)" class="mt-0.5 h-3.5 w-3.5 text-faint" aria-hidden="true" />
              </button>
            </template>

            <p v-if="!hasResults && status !== 'loading' && status !== 'error'" class="px-3 py-6 text-center text-sm text-faint">
              No results
            </p>

            <p v-if="trimmedQuery && !hasQuery" class="px-3 py-3 text-center text-xs text-faint">
              Type at least 2 characters to search boards and tasks.
            </p>
          </div>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.search-modal-enter-active,
.search-modal-leave-active {
  transition: opacity 0.18s var(--ease-spring);
}
.search-modal-enter-from,
.search-modal-leave-to {
  opacity: 0;
}
.search-modal-enter-active section,
.search-modal-leave-active section {
  transition: all 0.18s var(--ease-spring);
}
.search-modal-enter-from section,
.search-modal-leave-to section {
  opacity: 0;
  transform: scale(0.98) translateY(-8px);
}
</style>
