<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { VueDraggable } from 'vue-draggable-plus'
import { Plus, MoreHorizontal, Trash2, Sparkles, Pencil } from '@lucide/vue'
import type { Task, Column } from '@/types'
import TaskCard from './TaskCard.vue'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import { cn, columnAccent } from '@/utils/constants'

const props = defineProps<{
  column: Column
  tasks: Task[]
  index?: number
  groupName: string
}>()

const emit = defineEmits<{
  taskClick: [task: Task]
  addTask: [columnId: string]
  rename: [columnId: string, title: string]
  delete: [columnId: string]
  aiGenerate: [columnId: string]
  updateTasks: [columnId: string, tasks: Task[]]
}>()

const accent = columnAccent(props.index ?? 0)
const menuOpen = ref(false)
const editing = ref(false)
const confirmOpen = ref(false)
const title = ref(props.column.title)
const menuRef = ref<HTMLElement | null>(null)

const deleteDescription = computed(
  () => `"${props.column.title}" and all its tasks will be permanently removed. This can't be undone.`,
)

function commitRename() {
  editing.value = false
  const t = title.value.trim()
  if (t && t !== props.column.title) emit('rename', props.column.id, t)
  else title.value = props.column.title
}

function onOutsideClick(e: MouseEvent) {
  if (menuRef.value && !menuRef.value.contains(e.target as Node)) {
    menuOpen.value = false
  }
}

onMounted(() => document.addEventListener('mousedown', onOutsideClick))
onUnmounted(() => document.removeEventListener('mousedown', onOutsideClick))
</script>

<template>
  <div
    :class="cn('flex h-full w-82.5 shrink-0 flex-col rounded-2xl p-2.5 transition-colors')"
    :style="{ backgroundColor: accent.soft }"
  >
    <!-- Header -->
    <div class="mb-2 flex items-center gap-2 px-1.5 pt-1">
      <span class="h-2.5 w-2.5 rounded-full" :style="{ backgroundColor: accent.dot }" />
      <input
        v-if="editing"
        v-model="title"
        class="w-full rounded bg-surface px-2 py-0.5 text-sm font-semibold outline-none"
        autofocus
        @blur="commitRename"
        @keydown.enter="commitRename"
      />
      <h3
        v-else
        class="cursor-text font-display text-[15px] font-bold tracking-tight text-ink"
        @dblclick="editing = true"
      >
        {{ column.title }}
      </h3>
      <span
        class="rounded-full bg-surface px-2 py-0.5 text-xs font-semibold tabular text-muted shadow-(--shadow-card)"
      >
        {{ tasks.length }}
      </span>

      <div class="ml-auto flex items-center gap-0.5">
        <button
          class="rounded-lg p-1.5 text-faint transition-colors hover:bg-surface hover:text-ink"
          title="Add task"
          @click="emit('addTask', column.id)"
        >
          <Plus class="h-4 w-4" />
        </button>
        <div ref="menuRef" class="relative">
          <button
            class="rounded-lg p-1.5 text-faint transition-colors hover:bg-surface hover:text-ink"
            @click="menuOpen = !menuOpen"
          >
            <MoreHorizontal class="h-4 w-4" />
          </button>
          <div
            v-if="menuOpen"
            class="animate-in card absolute right-0 z-10 mt-1 w-44 rounded-2xl p-1.5 shadow-(--shadow-lift)"
          >
            <button
              class="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm text-muted transition-colors hover:bg-surface-2 hover:text-ink"
              @click="menuOpen = false; emit('aiGenerate', column.id)"
            >
              <Sparkles class="h-3.5 w-3.5" /> Generate with AI
            </button>
            <button
              class="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm text-muted transition-colors hover:bg-surface-2 hover:text-ink"
              @click="menuOpen = false; editing = true"
            >
              <Pencil class="h-3.5 w-3.5" /> Rename
            </button>
            <div class="my-1 border-t" />
            <button
              class="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm text-priority-urgent transition-colors hover:bg-surface-2"
              @click="menuOpen = false; confirmOpen = true"
            >
              <Trash2 class="h-3.5 w-3.5" /> Delete column
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Drop zone with draggable tasks -->
    <div class="flex flex-1 flex-col gap-2.5 overflow-y-auto px-0.5 pb-1 no-scrollbar">
      <VueDraggable
        :model-value="tasks"
        :group="groupName"
        item-key="id"
        :animation="200"
        class="flex flex-col gap-2.5"
        ghost-class="sortable-ghost"
        @update:model-value="(val: Task[]) => emit('updateTasks', column.id, val)"
      >
        <TaskCard
          v-for="task in tasks"
          :key="task.id"
          :task="task"
          @click="emit('taskClick', task)"
        />
      </VueDraggable>

      <button
        class="flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-line/80 bg-surface/40 py-2.5 text-xs font-medium text-faint transition-colors hover:border-ink/20 hover:bg-surface hover:text-muted"
        @click="emit('addTask', column.id)"
      >
        <Plus class="h-3.5 w-3.5" /> Add task
      </button>
    </div>

    <ConfirmDialog
      :open="confirmOpen"
      title="Delete column?"
      :description="deleteDescription"
      confirm-label="Delete column"
      danger
      @close="confirmOpen = false"
      @confirm="emit('delete', column.id); confirmOpen = false"
    />
  </div>
</template>

<style scoped>
.sortable-ghost {
  opacity: 0.4;
}
</style>
