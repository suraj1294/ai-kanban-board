import { ref, watchEffect } from 'vue'
import type { Board, Task, Member } from '@/types'
import { boardApi } from '@/api/boards'
import { useBoardsStore } from '@/stores/boards'

/**
 * Aggregates every board the user can see into a single flat list of tasks
 * (each tagged with its board + status) and a de-duplicated member directory.
 * Built entirely from existing endpoints — one boardApi.get() per board.
 */
export function useWorkspace() {
  const boardsStore = useBoardsStore()
  const tasks = ref<Task[]>([])
  const members = ref<Member[]>([])
  const loading = ref(true)

  watchEffect(async () => {
    const boards = boardsStore.boards
    const boardsLoading = boardsStore.loading

    if (boardsLoading) return

    if (!boards.length) {
      tasks.value = []
      members.value = []
      loading.value = false
      return
    }

    loading.value = true

    const results = await Promise.all(
      boards.map((b: Board) => boardApi.get(b.id).catch(() => null)),
    )

    const allTasks: Task[] = []
    const memberMap = new Map<string, Member>()

    results.forEach((res, i) => {
      if (!res) return
      const board = res.board || boards[i]!
      const colTitle: Record<string, string> = {}
      ;(res.columns || []).forEach((c: { id: string; title: string }) => {
        colTitle[c.id] = c.title
      })
      ;(res.tasks || []).forEach((t: Task) =>
        allTasks.push({
          ...t,
          board_id: board.id,
          board_title: board.title,
          board_color: board.color ?? undefined,
          status: colTitle[t.column_id] || '',
        }),
      )
      ;(res.members || []).forEach((m: Member) => {
        const existing = memberMap.get(m.id)
        if (existing) {
          if (existing.boards && !existing.boards.includes(board.title)) {
            existing.boards.push(board.title)
          }
        } else {
          memberMap.set(m.id, { ...m, boards: [board.title] })
        }
      })
    })

    tasks.value = allTasks
    members.value = [...memberMap.values()]
    loading.value = false
  })

  return { tasks, members, loading }
}
