<script setup lang="ts">
import { toast } from 'vue-sonner'
import type { BoardColumn, BoardTask } from '~/types/board'

definePageMeta({
  middleware: 'auth',
  layout: 'app',
  title: 'Board',
  subtitle: '',
  boardCanvas: true,
})

const route = useRoute()
const boardId = computed(() => String(route.params.boardId || ''))
const boardState = useBoardDetail(boardId)
const {
  applyTaskCreated,
  applyTaskUpdated,
  applyTaskMoved,
  applyTaskDeleted,
  applyColumnCreated,
  applyColumnUpdated,
  applyColumnDeleted,
  applyBoardUpdated,
  applyBoardDeleted,
} = boardState
const appShell = useAppShell()
const boardRealtime = useBoardRealtimeSync(boardId, {
  onTaskCreated: applyTaskCreated,
  onTaskUpdated: applyTaskUpdated,
  onTaskMoved: applyTaskMoved,
  onTaskDeleted: applyTaskDeleted,
  onColumnCreated: applyColumnCreated,
  onColumnUpdated: applyColumnUpdated,
  onColumnDeleted: applyColumnDeleted,
  onBoardUpdated: applyBoardUpdated,
  onBoardDeleted: () => {
    applyBoardDeleted()
    toast.warning('This board was deleted')
    navigateTo('/dashboard')
  },
})
const taskActions = useBoardTaskActions(boardState)
const {
  taskModal,
  taskAction,
  aiBreakdown,
  openCreateTask,
  openEditTask,
  closeTaskModal,
  saveTask,
  deleteTask,
  breakdownTask,
} = taskActions
const columnActions = useBoardColumnActions(boardState)
const {
  columnModal,
  editingColumnId,
  editingColumnTitle,
  openColumnMenuId,
  columnDeleteTarget,
  columnActionStatus,
  openCreateColumn,
  closeCreateColumn,
  saveColumn,
  startColumnRename,
  cancelColumnRename,
  commitColumnRename,
  toggleColumnMenu,
  closeColumnMenu,
  openDeleteColumn,
  closeDeleteColumn,
  confirmDeleteColumn,
} = columnActions
const detail = computed(() => boardState.detail.value)
const board = computed(() => detail.value?.board ?? null)
const columns = computed<BoardColumn[]>(() => [...(detail.value?.columns ?? [])])
const allTasks = computed<BoardTask[]>(() => [...(detail.value?.tasks ?? [])])
const members = computed(() => detail.value?.members ?? [])
const memberSync = useBoardMembersRealtimeSync(boardId, members, {
  onMemberAdded: (member) => boardState.applyMemberAdded(member),
  onMemberRemoved: (payload) => boardState.applyMemberRemoved(payload),
})
const activitySync = useBoardActivityRealtimeSync(boardId, () => appShell.activityOpen.value)
const membersWithPresence = memberSync.membersWithPresence
const boardFilters = useBoardFilters(allTasks)
const {
  search,
  filterPriority,
  filterAssignee,
  filteredTasks,
  priorities,
  hasFilters,
  clearFilters,
} = boardFilters
const boardOrdering = useBoardOrdering({
  columns,
  allTasksByColumn: computed(() =>
    allTasks.value.reduce<Record<string, BoardTask[]>>((groups, task) => {
      const group = groups[task.column_id] ?? []
      group.push(task)
      group.sort((a, b) => a.position - b.position)
      groups[task.column_id] = group
      return groups
    }, {}),
  ),
  hasFilters,
  updateColumn: (columnId, input) => boardState.updateColumn(columnId, input),
  moveTask: (taskId, input) => boardState.moveTask(taskId, input),
  findTask: (taskId) => allTasks.value.find((task) => task.id === taskId),
  onColumnMoved: () => {
    openColumnMenuId.value = null
  },
})
const role = computed(() => detail.value?.role ?? 'member')
const aiActions = useBoardAiActions({
  boardId,
  boardState,
  columns,
  aiTasksOpen: () => appShell.aiTasksOpen.value,
  aiSummaryOpen: () => appShell.aiSummaryOpen.value,
  openAiTasks: () => appShell.openAiTasks(),
  closeAiTasks: () => appShell.closeAiTasks(),
  closeAiSummary: () => appShell.closeAiSummary(),
  closeTaskModal,
  onOpenColumnAiTaskModal: closeColumnMenu,
})
const {
  aiTaskModal,
  aiSummary,
  openColumnAiTaskModal,
  closeAiTaskModal,
  generateAiTasks,
  addAllAiTasks,
  loadBoardSummary,
  closeSummaryModal,
} = aiActions
const tasksByColumn = computed<Record<string, BoardTask[]>>(() => boardOrdering.groupTasks(filteredTasks.value))

function syncTopbar() {
  const value = board.value
  appShell.setTopbar({
    title: value?.title ?? 'Board',
    subtitle: value?.description || '',
    boardActionsVisible: true,
    accentColor: value?.color ?? '#2f8159',
    members: membersWithPresence.value,
  })
}

onMounted(() => {
  syncTopbar()
  joinRealtimeBoard(boardId.value)
  boardState
    .loadOnce()
    .then(() => syncTopbar())
    .catch((error) => {
      syncTopbar()
      toast.error(error instanceof Error ? error.message : 'Could not load board')
    })
})

useHead(() => ({
  title: board.value ? `${board.value.title} · Flowboard` : 'Board · Flowboard',
}))

const presenceSignature = computed(() => membersWithPresence.value.map((member) => `${member.id}:${member.is_online ? '1' : '0'}`).join('|'))

watch([detail, presenceSignature], () => syncTopbar(), { immediate: true, flush: 'post' })

watch(boardId, (nextBoardId, previousBoardId) => {
  if (previousBoardId) boardRealtime.leaveBoard(previousBoardId)
  memberSync.clearOnlineMembers()
  joinRealtimeBoard(nextBoardId)
  boardState.refresh().then(() => syncTopbar()).catch(() => syncTopbar())
})

async function joinRealtimeBoard(id: string) {
  if (!id) return
  await memberSync.bindHandlers()
  await activitySync.bindHandlers()
  const response = await boardRealtime.joinBoard(id)
  if (response?.users) {
    memberSync.setOnlineMembers(response.users.map((user) => user.id))
  }
}

onUnmounted(() => {
  activitySync.topbarActivityUnread.value = 0
  memberSync.unbindHandlers()
  activitySync.unbindHandlers()
  if (boardRealtime.joinedBoardId.value) boardRealtime.leaveBoard(boardRealtime.joinedBoardId.value)
  if (!route.path.startsWith('/board/')) appShell.resetTopbar()
})


async function refreshBoard() {
  try {
    await boardState.refresh()
    syncTopbar()
    toast.success('Board refreshed')
  } catch (error) {
    syncTopbar()
    toast.error(error instanceof Error ? error.message : 'Could not load board')
  }
}


</script>

<template>
  <div class="flex h-full min-h-160 flex-col overflow-hidden">
    <div class="shrink-0 px-6 py-3.5">
      <div
        v-if="boardState.error.value"
        class="mb-4 rounded-2xl border border-priority-urgent/20 bg-priority-urgent/5 p-5 text-center"
      >
        <p class="text-sm font-medium text-priority-urgent">Couldn't load this board</p>
        <p class="mt-1 text-xs text-muted">{{ boardState.error.value }}</p>
        <button class="mt-3 text-sm font-semibold text-brand-600 hover:text-brand-500" @click="refreshBoard">
          Try again
        </button>
      </div>

      <BoardSearchController
        v-else
        v-model:search="search"
        v-model:filter-priority="filterPriority"
        v-model:filter-assignee="filterAssignee"
        :priorities="priorities"
        :members="members"
        :filtered-task-count="filteredTasks.length"
        :has-filters="hasFilters"
        @clear="clearFilters"
      />
    </div>

    <div class="flex-1 overflow-hidden pt-4">
      <div v-if="boardState.loading.value && !boardState.loaded.value" class="flex gap-5 overflow-x-auto px-6 pb-6">
        <div v-for="i in 4" :key="i" class="h-140 w-82.5 shrink-0 rounded-2xl bg-surface-2 p-2.5">
          <div class="skeleton mb-3 h-7 rounded-xl" />
          <div class="space-y-2.5">
            <div v-for="j in 4" :key="j" class="skeleton h-32 rounded-2xl" />
          </div>
        </div>
      </div>

      <BoardCanvas
        v-else-if="detail"
        :columns="columns"
        :tasks-by-column="tasksByColumn"
        :has-filters="hasFilters"
        :editing-column-id="editingColumnId"
        v-model:editing-column-title="editingColumnTitle"
        :open-column-menu-id="openColumnMenuId"
        :column-action-status="columnActionStatus"
        @update-columns="boardOrdering.handleUpdateColumns"
        @update-tasks="boardOrdering.handleUpdateTasks"
        @create-task="openCreateTask"
        @edit-task="openEditTask"
        @add-column="openCreateColumn"
        @toggle-column-menu="toggleColumnMenu"
        @start-column-rename="startColumnRename"
        @cancel-column-rename="cancelColumnRename"
        @commit-column-rename="commitColumnRename"
        @open-column-ai-task-modal="openColumnAiTaskModal"
        @delete-column="openDeleteColumn"
      />
    </div>
    <BoardCreateColumnModal
      :open="columnModal.open"
      v-model:title="columnModal.title"
      :status="columnModal.status"
      :message="columnModal.message"
      @close="closeCreateColumn"
      @save="saveColumn"
    />

    <BoardDeleteColumnModal
      :column="columnDeleteTarget"
      :status="columnActionStatus"
      @close="closeDeleteColumn"
      @confirm="confirmDeleteColumn"
    />

    <BoardActivityController :board-id="boardId" />

    <BoardAiTaskModal
      :open="appShell.aiTasksOpen.value"
      v-model:goal="aiTaskModal.goal"
      v-model:count="aiTaskModal.count"
      v-model:column-id="aiTaskModal.columnId"
      :suggestions="aiTaskModal.suggestions"
      :status="aiTaskModal.status"
      :message="aiTaskModal.message"
      :columns="columns"
      @close="closeAiTaskModal"
      @generate="generateAiTasks"
      @add-all="addAllAiTasks"
    />

    <BoardAiSummaryModal
      :open="appShell.aiSummaryOpen.value"
      :status="aiSummary.status"
      :message="aiSummary.message"
      :thinking="aiSummary.thinking"
      :markdown="aiSummary.markdown"
      :streamed-text="aiSummary.streamedText"
      @close="closeSummaryModal"
      @retry="loadBoardSummary"
    />

    <BoardMembersController
      :board-id="boardId"
      :members="membersWithPresence"
      :owner-id="board?.owner_id"
      :role="role"
    />

    <BoardTaskModal
      :open="taskModal.open"
      :task="taskModal.task"
      :default-column-id="taskModal.columnId"
      :columns="columns"
      :members="members"
      :action-status="taskAction.status"
      :action-message="taskAction.message"
      :ai-breakdown-status="aiBreakdown.status"
      :ai-breakdown-message="aiBreakdown.message"
      :ai-breakdown-subtasks="aiBreakdown.subtasks"
      @close="closeTaskModal"
      @save="saveTask"
      @delete="deleteTask"
      @breakdown="breakdownTask"
    />
  </div>
</template>

