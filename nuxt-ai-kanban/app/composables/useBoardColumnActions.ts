import { toast } from 'vue-sonner'
import type { BoardColumn } from '~/types/board'

type BoardDetailActions = ReturnType<typeof useBoardDetail>

export function useBoardColumnActions(boardState: BoardDetailActions) {
  const columnModal = reactive<{ open: boolean; title: string; status: 'idle' | 'saving' | 'error'; message: string }>({
    open: false,
    title: '',
    status: 'idle',
    message: '',
  })
  const editingColumnId = ref<string | null>(null)
  const editingColumnTitle = ref('')
  const openColumnMenuId = ref<string | null>(null)
  const columnDeleteTarget = ref<BoardColumn | null>(null)
  const columnActionStatus = ref<'idle' | 'saving' | 'deleting'>('idle')

  function openCreateColumn() {
    columnModal.open = true
    columnModal.title = ''
    columnModal.status = 'idle'
    columnModal.message = ''
    openColumnMenuId.value = null
  }

  function closeCreateColumn() {
    if (columnModal.status === 'saving') return
    columnModal.open = false
    columnModal.title = ''
    columnModal.status = 'idle'
    columnModal.message = ''
  }

  async function saveColumn() {
    const title = columnModal.title.trim()
    if (!title) {
      columnModal.status = 'error'
      columnModal.message = 'Column title is required'
      return
    }

    columnModal.status = 'saving'
    columnModal.message = ''

    try {
      await boardState.createColumn({ title })
      toast.success('Column created')
      columnModal.status = 'idle'
      closeCreateColumn()
    } catch (error) {
      columnModal.status = 'error'
      columnModal.message = error instanceof Error ? error.message : 'Could not create column'
      toast.error(columnModal.message)
    }
  }

  function startColumnRename(column: BoardColumn) {
    editingColumnId.value = column.id
    editingColumnTitle.value = column.title
    openColumnMenuId.value = null
    nextTick(() => {
      document.querySelector<HTMLInputElement>(`[data-column-title-input="${column.id}"]`)?.focus()
    })
  }

  function cancelColumnRename() {
    editingColumnId.value = null
    editingColumnTitle.value = ''
  }

  async function commitColumnRename(column: BoardColumn) {
    if (editingColumnId.value !== column.id) return

    const title = editingColumnTitle.value.trim()
    if (!title) {
      toast.error('Column title is required')
      return
    }

    if (title === column.title) {
      cancelColumnRename()
      return
    }

    columnActionStatus.value = 'saving'
    try {
      await boardState.updateColumn(column.id, { title })
      toast.success('Column renamed')
      cancelColumnRename()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not rename column')
    } finally {
      columnActionStatus.value = 'idle'
    }
  }

  function toggleColumnMenu(columnId: string) {
    openColumnMenuId.value = openColumnMenuId.value === columnId ? null : columnId
  }

  function closeColumnMenu() {
    openColumnMenuId.value = null
  }

  function openDeleteColumn(column: BoardColumn) {
    columnDeleteTarget.value = column
    openColumnMenuId.value = null
  }

  function closeDeleteColumn() {
    if (columnActionStatus.value === 'deleting') return
    columnDeleteTarget.value = null
  }

  async function confirmDeleteColumn() {
    if (!columnDeleteTarget.value) return
    columnActionStatus.value = 'deleting'

    try {
      await boardState.deleteColumn(columnDeleteTarget.value.id)
      toast.success('Column deleted')
      columnDeleteTarget.value = null
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not delete column')
    } finally {
      columnActionStatus.value = 'idle'
    }
  }

  return {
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
  }
}
