<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { motion, LayoutGroup } from 'motion-v'

const props = withDefaults(
  defineProps<{
    class?: string
    theme?: 'dark' | 'light'
  }>(),
  {
    class: '',
    theme: 'dark',
  },
)

type ColumnName = 'Todo' | 'In progress' | 'Done'
type CardId = 1 | 2 | 3 | 4 | 5 | 6

const CARDS: Record<CardId, { title: string; color: string }> = {
  1: { title: 'Design checkout UI', color: '#0ea5e9' },
  2: { title: 'Integrate Stripe payments', color: '#d97706' },
  3: { title: 'Real-time presence', color: '#e11d48' },
  4: { title: 'Ship sprint summary', color: '#2f8159' },
  5: { title: 'Write API tests', color: '#8b5cf6' },
  6: { title: 'Auth & onboarding', color: '#0ea5e9' },
} as const

const COLUMNS = ['Todo', 'In progress', 'Done'] as const satisfies readonly ColumnName[]

const initialBoard: Record<ColumnName, CardId[]> = {
  Todo: [3, 6],
  'In progress': [1, 2],
  Done: [4, 5],
}

const board = ref<Record<ColumnName, CardId[]>>(structuredClone(initialBoard))
const movingId = ref<CardId | null>(null)
const sourceIndex = ref(0)

const spring = { type: 'spring', stiffness: 420, damping: 34 }

const themeClasses = computed(() => {
  return props.theme === 'light'
    ? {
        column: 'bg-surface-2 ring-1 ring-inset ring-line',
        header: 'text-ink',
        count: 'bg-elevated text-muted',
      }
    : {
        column: 'bg-white/[0.08] ring-1 ring-inset ring-white/10 backdrop-blur-sm',
        header: 'text-white/85',
        count: 'bg-white/15 text-white/75',
      }
})

let intervalId: number | null = null
let movingTimeoutId: number | null = null

function columnAt(index: number): ColumnName {
  return COLUMNS[index]!
}

function moveNextCard() {
  const current = board.value
  let s = sourceIndex.value
  let guard = 0

  while (current[columnAt(s)].length === 0 && guard < COLUMNS.length) {
    s = (s + 1) % COLUMNS.length
    guard += 1
  }

  const src = columnAt(s)
  if (current[src].length === 0) return

  const dst = columnAt((s + 1) % COLUMNS.length)
  const moving = current[src][0]!

  sourceIndex.value = (s + 1) % COLUMNS.length
  board.value = {
    ...current,
    [src]: current[src].slice(1),
    [dst]: [...current[dst], moving],
  }

  movingId.value = moving

  if (movingTimeoutId) window.clearTimeout(movingTimeoutId)
  movingTimeoutId = window.setTimeout(() => {
    movingId.value = null
  }, 700)
}

onMounted(() => {
  intervalId = window.setInterval(moveNextCard, 2200)
})

onUnmounted(() => {
  if (intervalId) window.clearInterval(intervalId)
  if (movingTimeoutId) window.clearTimeout(movingTimeoutId)
})
</script>

<template>
  <LayoutGroup>
    <div :class="['grid grid-cols-3 gap-3.5', props.class]">
      <div v-for="col in COLUMNS" :key="col" :class="['rounded-2xl p-3', themeClasses.column]">
        <div class="mb-2.5 flex items-center justify-between px-1.5 pt-0.5">
          <span :class="['text-xs font-semibold', themeClasses.header]">{{ col }}</span>
          <span :class="['grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[10px] font-semibold', themeClasses.count]">
            {{ board[col].length }}
          </span>
        </div>

        <div class="flex h-94 flex-col gap-2.5 bg">
          <motion.div
            v-for="id in board[col]"
            :key="id"
            layout
            :layout-id="`card-${id}`"
            :transition="spring"
          >
            <motion.div
              :animate="movingId === id ? { scale: 1.06, rotate: -3 } : { scale: 1, rotate: 0 }"
              :transition="{ duration: 0.3, ease: 'easeOut' }"
              :class="[
                'rounded-xl border border-line bg-surface p-3 text-left',
                movingId === id
                  ? 'relative z-10 shadow-(--shadow-lift) ring-2 ring-brand-300'
                  : 'shadow-(--shadow-card)',
              ]"
            >
              <div class="flex items-start gap-2">
                <span
                  class="mt-1 h-2 w-2 shrink-0 rounded-full"
                  :style="{ backgroundColor: CARDS[id].color }"
                />
                <span class="line-clamp-2 text-[13px] font-medium leading-snug text-ink">
                  {{ CARDS[id].title }}
                </span>
              </div>
              <div class="mt-3 flex items-center justify-between">
                <span class="h-1.5 w-10 rounded-full bg-surface-2" />
                <span class="brand-gradient h-5 w-5 rounded-full ring-2 ring-surface" />
              </div>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </div>
  </LayoutGroup>
</template>
