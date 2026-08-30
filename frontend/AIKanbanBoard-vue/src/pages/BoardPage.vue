<script setup lang="ts">
import { ref, computed, inject } from 'vue'
import { useRoute, RouterLink } from 'vue-router'
import { Sparkles, FileText, Users, Activity, Search, ChevronLeft } from '@lucide/vue'
import { toast } from 'vue-sonner'
import { useBoard } from '@/composables/useBoard'
import { aiApi } from '@/api'
import { PRIORITIES } from '@/utils/constants'
import type { Task, Priority } from '@/types'

import AppTopbar from '@/components/layout/AppTopbar.vue'
import AppButton from '@/components/ui/AppButton.vue'
import { FilterSelect } from '@/components/ui/AppInput.vue'
import AvatarStack from '@/components/ui/AvatarStack.vue'
import { ColumnSkeleton } from '@/components/ui/AppSkeleton.vue'
import PromptDialog from '@/components/ui/PromptDialog.vue'
import KanbanBoard from '@/components/board/KanbanBoard.vue'
import TaskModal from '@/components/board/TaskModal.vue'
import AIGenerateModal from '@/components/ai/AIGenerateModal.vue'
import AISummaryModal from '@/components/ai/AISummaryModal.vue'
import MembersModal from '@/components/board/MembersModal.vue'
import ActivityFeed from '@/components/ActivityFeed.vue'

const route = useRoute()
const boardId = computed(() => route.params.boardId as string)
const b = useBoard(boardId)
const layout = inject<{ openCreateBoard: () => void }>('layout')

// ── Modals ──
const taskModal = ref({ open: false, task: null as Task | null, columnId: null as string | null })
const aiGen = ref({ open: false, columnId: null as string | null })
const addColumnOpen = ref(false)
const summaryOpen = ref(false)
const membersOpen = ref(false)
const activityOpen = ref(false)

const breakdownState = ref<{
  taskId: string | null
  status: 'idle' | 'loading' | 'success' | 'error'
  addedCount: number
  message: string
}>({
  taskId: null,
  status: 'idle',
  addedCount: 0,
  message: '',
})

const taskActionState = ref<{
  status: 'idle' | 'saving' | 'deleting' | 'error'
  message: string
}>({
  status: 'idle',
  message: '',
})

// ── Filters ──
const filterPriority = ref<Priority | ''>('')
const filterAssignee = ref('')
const search = ref('')

const filteredTasks = computed(() =>
  b.tasks.value.filter((t) => {
    if (filterPriority.value && t.priority !== filterPriority.value) return false
    if (filterAssignee.value && t.assignee_id !== filterAssignee.value) return false
    if (search.value) {
      const q = search.value.toLowerCase()
      if (!t.title.toLowerCase().includes(q) && !(t.description || '').toLowerCase().includes(q))
        return false
    }
    return true
  }),
)

function clearFilters() {
  filterPriority.value = ''
  filterAssignee.value = ''
  search.value = ''
}

// ── Actions ──
function resetBreakdownState() {
  breakdownState.value = {
    taskId: null,
    status: 'idle',
    addedCount: 0,
    message: '',
  }
}

function resetTaskActionState() {
  taskActionState.value = {
    status: 'idle',
    message: '',
  }
}

function closeTaskModal() {
  taskModal.value = { open: false, task: null, columnId: null }
  resetBreakdownState()
  resetTaskActionState()
}

async function handleTaskSave(data: {
  title: string
  description: string | null
  priority: Priority
  due_date: string | null
  assignee_id: string | null
  column_id?: string
}) {
  taskActionState.value = {
    status: 'saving',
    message: '',
  }

  try {
    if (taskModal.value.task) {
      await b.updateTask(taskModal.value.task.id, data)
      toast.success('Task updated')
    } else {
      await b.createTask({ ...data, column_id: data.column_id! })
      toast.success('Task created')
    }
    closeTaskModal()
  } catch (err: any) {
    taskActionState.value = {
      status: 'error',
      message: err?.message || 'Could not save this task.',
    }
  }
}

async function handleTaskDelete(taskId: string) {
  taskActionState.value = {
    status: 'deleting',
    message: '',
  }

  try {
    await b.deleteTask(taskId)
    closeTaskModal()
  } catch (err: any) {
    taskActionState.value = {
      status: 'error',
      message: err?.message || 'Could not delete this task.',
    }
  }
}

async function handleBreakdown(task: Task) {
  breakdownState.value = {
    taskId: task.id,
    status: 'loading',
    addedCount: 0,
    message: 'Generating subtasks with AI…',
  }

  try {
    const subtasks = await aiApi.breakdown(boardId.value, { taskId: task.id })
    for (const s of subtasks) {
      await b.createTask({
        column_id: task.column_id,
        title: s.title,
        description: s.description,
        priority: s.priority,
      })
    }

    const addedCount = subtasks.length
    breakdownState.value = {
      taskId: task.id,
      status: 'success',
      addedCount,
      message:
        addedCount > 0
          ? `Added ${addedCount} subtask${addedCount === 1 ? '' : 's'} to this column.`
          : 'AI did not return any subtasks for this task.',
    }
    toast.success(
      addedCount > 0
        ? `Added ${addedCount} subtask${addedCount === 1 ? '' : 's'}`
        : 'No subtasks generated',
    )
  } catch (err: any) {
    breakdownState.value = {
      taskId: task.id,
      status: 'error',
      addedCount: 0,
      message: err.message || 'Could not generate subtasks.',
    }
    toast.error(err.message)
  }
}

const canManage = computed(() => b.role.value === 'owner' || b.role.value === 'admin')

// ── Error state ──
if (b.error.value) {
  // Will re-render when error changes
}
</script>

<template>
  <!-- Topbar -->
  <AppTopbar
    :subtitle="b.board.value?.description ?? undefined"
    @create-board="layout?.openCreateBoard()"
  >
    <template #title>
      <span class="flex items-center gap-2">
        <RouterLink to="/dashboard" class="text-faint hover:text-ink md:hidden">
          <ChevronLeft class="h-4 w-4" />
        </RouterLink>
        <template v-if="b.board.value">
          <span
            class="h-2.5 w-2.5 rounded-full"
            :style="{ backgroundColor: b.board.value.color ?? '#2f8159' }"
          />
          {{ b.board.value.title }}
        </template>
        <template v-else>Loading…</template>
      </span>
    </template>

    <template #actions>
      <div class="flex items-center gap-2">
        <div v-if="b.presence.value.length > 0" class="mr-1 hidden items-center gap-2 sm:flex">
          <span class="text-[11px] text-faint">Viewing</span>
          <AvatarStack
            :users="b.presence.value"
            size="xs"
            :max="3"
          />
        </div>
        <AppButton size="sm" variant="ghost" title="Activity" @click="activityOpen = true">
          <Activity class="h-4 w-4" />
        </AppButton>
        <AppButton size="sm" variant="ghost" title="Members" @click="membersOpen = true">
          <Users class="h-4 w-4" />
        </AppButton>
        <AppButton size="sm" variant="outline" @click="summaryOpen = true">
          <FileText class="h-4 w-4" />
          <span class="hidden lg:inline">Summary</span>
        </AppButton>
        <AppButton size="sm" @click="aiGen = { open: true, columnId: b.columns.value[0]?.id ?? null }">
          <Sparkles class="h-4 w-4" />
          <span class="hidden lg:inline">AI tasks</span>
        </AppButton>
      </div>
    </template>
  </AppTopbar>

  <!-- Error state -->
  <div
    v-if="b.error.value"
    class="flex flex-1 flex-col items-center justify-center gap-4 text-center"
  >
    <p class="text-lg font-semibold">Couldn't load this board</p>
    <p class="text-muted">{{ b.error.value }}</p>
    <RouterLink to="/dashboard">
      <AppButton variant="outline">Back to dashboard</AppButton>
    </RouterLink>
  </div>

  <template v-else>
    <!-- Filter bar -->
    <div class="flex flex-wrap items-center gap-2.5 px-6 py-3.5">
      <div class="relative">
        <Search
          class="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint"
        />
        <input
          v-model="search"
          placeholder="Search tasks"
          class="h-9 w-52 rounded-full border border-line bg-surface pl-9 pr-4 text-xs shadow-(--shadow-card) outline-none transition-all duration-200 focus:border-brand-500/50 focus:ring-2 focus:ring-brand-500/15"
        />
      </div>
      <FilterSelect v-model="filterPriority">
        <option value="">All priorities</option>
        <option v-for="p in PRIORITIES" :key="p.value" :value="p.value">{{ p.label }}</option>
      </FilterSelect>
      <FilterSelect v-model="filterAssignee">
        <option value="">All assignees</option>
        <option v-for="m in b.members.value" :key="m.id" :value="m.id">{{ m.name }}</option>
      </FilterSelect>
      <button
        v-if="filterPriority || filterAssignee || search"
        class="rounded-full px-3 py-1.5 text-xs font-medium text-faint transition-colors hover:bg-surface-2 hover:text-ink"
        @click="clearFilters"
      >
        Clear
      </button>
      <span class="ml-auto rounded-full bg-surface-2 px-3 py-1 text-xs font-medium tabular text-muted">
        {{ filteredTasks.length }} tasks
      </span>
    </div>

    <!-- Board -->
    <div class="flex-1 overflow-hidden pt-4">
      <!-- Loading skeletons -->
      <div v-if="b.loading.value" class="flex gap-4 px-6">
        <ColumnSkeleton v-for="i in 4" :key="i" />
      </div>

      <!-- Kanban -->
      <KanbanBoard
        v-else
        :columns="b.columns.value"
        :tasks="filteredTasks"
        @task-click="(t: Task) => taskModal = { open: true, task: t, columnId: t.column_id }"
        @add-task="(colId: string) => taskModal = { open: true, task: null, columnId: colId }"
        @ai-generate="(colId: string) => aiGen = { open: true, columnId: colId }"
        @rename-column="(colId: string, title: string) => b.renameColumn(colId, title)"
        @delete-column="(colId: string) => b.deleteColumn(colId)"
        @add-column="addColumnOpen = true"
        @move-task="(taskId: string, colId: string, pos: number) => b.moveTask(taskId, colId, pos)"
      />
    </div>

    <!-- Add column dialog -->
    <PromptDialog
      :open="addColumnOpen"
      title="Add column"
      description="Give your new column a name."
      label="Column name"
      placeholder="e.g. Backlog"
      submit-label="Add column"
      @close="addColumnOpen = false"
      @submit="(name: string) => { b.addColumn(name); addColumnOpen = false }"
    />

    <!-- Task modal -->
    <TaskModal
      :open="taskModal.open"
      :task="taskModal.task"
      :default-column-id="taskModal.columnId"
      :columns="b.columns.value"
      :members="b.members.value"
      :action-status="taskActionState.status"
      :action-message="taskActionState.message"
      :breakdown-status="breakdownState.taskId === taskModal.task?.id ? breakdownState.status : 'idle'"
      :breakdown-added-count="breakdownState.taskId === taskModal.task?.id ? breakdownState.addedCount : 0"
      :breakdown-message="breakdownState.taskId === taskModal.task?.id ? breakdownState.message : ''"
      @close="closeTaskModal()"
      @save="handleTaskSave"
      @delete="handleTaskDelete"
      @breakdown="(task) => handleBreakdown(task)"
    />

    <!-- AI Generate modal -->
    <AIGenerateModal
      :open="aiGen.open"
      :board-id="boardId"
      :columns="b.columns.value"
      :default-column-id="aiGen.columnId"
      @close="aiGen = { open: false, columnId: null }"
      @created="(tasks) => tasks.forEach(b.upsertTask)"
    />

    <!-- AI Summary modal -->
    <AISummaryModal
      :open="summaryOpen"
      :board-id="boardId"
      @close="summaryOpen = false"
    />

    <!-- Members modal -->
    <MembersModal
      :open="membersOpen"
      :board-id="boardId"
      :members="b.members.value"
      :can-manage="canManage"
      :owner-id="b.board.value?.owner_id"
      @close="membersOpen = false"
      @update-members="b.setMembers"
    />

    <!-- Activity feed -->
    <ActivityFeed
      :open="activityOpen"
      :board-id="boardId"
      @close="activityOpen = false"
    />
  </template>
</template>
