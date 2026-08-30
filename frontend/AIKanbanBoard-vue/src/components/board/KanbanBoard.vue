<script setup lang="ts">
import { computed } from 'vue'
import { Plus } from '@lucide/vue'
import type { Task, Column } from '@/types'
import BoardColumn from './BoardColumn.vue'

const props = defineProps<{
  columns: Column[]
  tasks: Task[]
}>()

const emit = defineEmits<{
  taskClick: [task: Task]
  addTask: [columnId: string]
  aiGenerate: [columnId: string]
  renameColumn: [columnId: string, title: string]
  deleteColumn: [columnId: string]
  addColumn: []
  moveTask: [taskId: string, columnId: string, position: number]
}>()

const GROUP = 'kanban-board'

const tasksByColumn = computed(() => {
  const map: Record<string, Task[]> = {}
  for (const col of props.columns) {
    map[col.id] = props.tasks
      .filter((t) => t.column_id === col.id)
      .sort((a, b) => a.position - b.position)
  }
  return map
})

function positionForIndex(siblings: Task[], index: number): number {
  const prev: number | null = index > 0 ? (siblings[index - 1]?.position ?? null) : null
  const next: number | null = index < siblings.length ? (siblings[index]?.position ?? null) : null
  if (prev == null && next == null) return 1000
  if (prev == null) return (next as number) / 2
  if (next == null) return prev + 1000
  return (prev + next) / 2
}

function arraysEqual(a: string[], b: string[]) {
  return a.length === b.length && a.every((value, index) => value === b[index])
}

function detectReorderedTask(oldList: Task[], newList: Task[]): { taskId: string; newIndex: number } | null {
  const oldIds = oldList.map((task) => task.id)
  const newIds = newList.map((task) => task.id)

  if (arraysEqual(oldIds, newIds)) return null
  if (oldIds.length !== newIds.length) return null
  if (oldIds.some((id) => !newIds.includes(id))) return null

  let start = 0
  while (start < oldIds.length && oldIds[start] === newIds[start]) start++

  let end = oldIds.length - 1
  while (end >= 0 && oldIds[end] === newIds[end]) end--

  if (start > end) return null

  const movedForward = arraysEqual(oldIds.slice(start + 1, end + 1), newIds.slice(start, end))
  if (movedForward) {
    const taskId = oldIds[start]!
    return { taskId, newIndex: newIds.indexOf(taskId) }
  }

  const movedBackward = arraysEqual(oldIds.slice(start, end), newIds.slice(start + 1, end + 1))
  if (movedBackward) {
    const taskId = oldIds[end]!
    return { taskId, newIndex: newIds.indexOf(taskId) }
  }

  return null
}

function handleUpdateTasks(columnId: string, newList: Task[]) {
  const oldList = tasksByColumn.value[columnId] || []
  const oldIds = oldList.map((task) => task.id)
  const oldIdSet = new Set(oldIds)

  const insertedTask = newList.find((task) => !oldIdSet.has(task.id))
  if (insertedTask) {
    const siblings = newList.filter((task) => task.id !== insertedTask.id)
    const newIndex = newList.findIndex((task) => task.id === insertedTask.id)
    const newPosition = positionForIndex(siblings, newIndex)
    const currentTask = props.tasks.find((task) => task.id === insertedTask.id)

    if (currentTask?.column_id !== columnId || currentTask?.position !== newPosition) {
      emit('moveTask', insertedTask.id, columnId, newPosition)
    }
    return
  }

  const reordered = detectReorderedTask(oldList, newList)
  if (!reordered) return

  const movedTask = newList.find((task) => task.id === reordered.taskId)
  if (!movedTask) return

  const siblings = newList.filter((task) => task.id !== movedTask.id)
  const newPosition = positionForIndex(siblings, reordered.newIndex)
  const currentTask = props.tasks.find((task) => task.id === movedTask.id)

  if (currentTask?.column_id !== columnId || currentTask?.position !== newPosition) {
    emit('moveTask', movedTask.id, columnId, newPosition)
  }
}
</script>

<template>
  <div class="flex h-full gap-5 overflow-x-auto px-6 pb-6">
    <BoardColumn
      v-for="(col, i) in props.columns"
      :key="col.id"
      :column="col"
      :tasks="tasksByColumn[col.id] || []"
      :index="i"
      :group-name="GROUP"
      @task-click="emit('taskClick', $event)"
      @add-task="emit('addTask', $event)"
      @ai-generate="emit('aiGenerate', $event)"
      @rename="(colId, title) => emit('renameColumn', colId, title)"
      @delete="emit('deleteColumn', $event)"
      @update-tasks="handleUpdateTasks"
    />

    <!-- Add column -->
    <button
      class="flex h-11 w-75 shrink-0 items-center justify-center gap-1.5 rounded-2xl border border-dashed border-line text-sm font-medium text-faint transition-colors hover:border-brand-500/50 hover:bg-surface hover:text-muted"
      @click="emit('addColumn')"
    >
      <Plus class="h-4 w-4" /> Add column
    </button>
  </div>
</template>
