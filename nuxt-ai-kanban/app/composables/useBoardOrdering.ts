import { toast } from 'vue-sonner'
import type { BoardColumn, BoardTask } from '~/types/board'

interface BoardOrderingOptions {
  columns: MaybeRefOrGetter<readonly BoardColumn[]>
  allTasksByColumn: MaybeRefOrGetter<Record<string, BoardTask[]>>
  hasFilters: MaybeRefOrGetter<boolean>
  updateColumn: (columnId: string, input: { position: number }) => Promise<BoardColumn>
  moveTask: (taskId: string, input: { column_id: string; position: number }) => Promise<BoardTask>
  findTask: (taskId: string) => BoardTask | undefined
  onColumnMoved?: () => void
}

export function useBoardOrdering(options: BoardOrderingOptions) {
  function groupTasks(tasks: readonly BoardTask[]): Record<string, BoardTask[]> {
    return tasks.reduce<Record<string, BoardTask[]>>((groups, task) => {
      const group = groups[task.column_id] ?? []
      group.push(task)
      group.sort((a, b) => a.position - b.position)
      groups[task.column_id] = group
      return groups
    }, {})
  }

  function positionForIndex(siblings: readonly { position: number }[], index: number): number {
    const previous = index > 0 ? siblings[index - 1]?.position : null
    const next = index < siblings.length ? siblings[index]?.position : null
    if (previous == null && next == null) return 1000
    if (previous == null) return (next ?? 1000) / 2
    if (next == null) return previous + 1000
    return (previous + next) / 2
  }

  function arraysEqual(a: string[], b: string[]) {
    return a.length === b.length && a.every((value, index) => value === b[index])
  }

  function detectReorderedItem<T extends { id: string }>(oldList: readonly T[], newList: readonly T[]): { itemId: string; newIndex: number } | null {
    const oldIds = oldList.map((item) => item.id)
    const newIds = newList.map((item) => item.id)

    if (arraysEqual(oldIds, newIds)) return null
    if (oldIds.length !== newIds.length) return null
    if (oldIds.some((id) => !newIds.includes(id))) return null

    let start = 0
    while (start < oldIds.length && oldIds[start] === newIds[start]) start += 1

    let end = oldIds.length - 1
    while (end >= 0 && oldIds[end] === newIds[end]) end -= 1

    if (start > end) return null

    const movedForward = arraysEqual(oldIds.slice(start + 1, end + 1), newIds.slice(start, end))
    if (movedForward) {
      const itemId = oldIds[start]
      return itemId ? { itemId, newIndex: newIds.indexOf(itemId) } : null
    }

    const movedBackward = arraysEqual(oldIds.slice(start, end), newIds.slice(start + 1, end + 1))
    if (movedBackward) {
      const itemId = oldIds[end]
      return itemId ? { itemId, newIndex: newIds.indexOf(itemId) } : null
    }

    return null
  }

  async function handleUpdateColumns(newList: BoardColumn[]) {
    const reordered = detectReorderedItem(toValue(options.columns), newList)
    if (!reordered) return

    const movedColumn = newList.find((column) => column.id === reordered.itemId)
    if (!movedColumn) return

    const siblings = newList.filter((column) => column.id !== movedColumn.id)
    const position = positionForIndex(siblings, reordered.newIndex)
    if (movedColumn.position === position) return

    try {
      await options.updateColumn(movedColumn.id, { position })
      options.onColumnMoved?.()
      toast.success('Column moved')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not move column')
    }
  }

  async function handleUpdateTasks(columnId: string, newList: BoardTask[]) {
    if (toValue(options.hasFilters)) {
      toast.info('Clear filters before moving tasks.')
      return
    }

    const oldList = toValue(options.allTasksByColumn)[columnId] || []
    const oldIds = oldList.map((task) => task.id)
    const oldIdSet = new Set(oldIds)

    const insertedTask = newList.find((task) => !oldIdSet.has(task.id))
    if (insertedTask) {
      const siblings = newList.filter((task) => task.id !== insertedTask.id)
      const newIndex = newList.findIndex((task) => task.id === insertedTask.id)
      await persistTaskMove(insertedTask.id, columnId, positionForIndex(siblings, newIndex))
      return
    }

    const reordered = detectReorderedItem(oldList, newList)
    if (!reordered) return

    const movedTask = newList.find((task) => task.id === reordered.itemId)
    if (!movedTask) return

    const siblings = newList.filter((task) => task.id !== movedTask.id)
    await persistTaskMove(movedTask.id, columnId, positionForIndex(siblings, reordered.newIndex))
  }

  async function persistTaskMove(taskId: string, columnId: string, position: number) {
    const currentTask = options.findTask(taskId)
    if (!currentTask) return
    if (currentTask.column_id === columnId && currentTask.position === position) return

    try {
      await options.moveTask(taskId, { column_id: columnId, position })
      toast.success('Task moved')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not move task')
    }
  }

  return {
    groupTasks,
    handleUpdateColumns,
    handleUpdateTasks,
  }
}
