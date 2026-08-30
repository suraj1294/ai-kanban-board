import type { MyTask, MyTasksPayload } from '~/types/board'

function myTasksError(error: unknown): Error {
  if (error && typeof error === 'object') {
    const candidate = error as { data?: { error?: string }; message?: string }
    return new Error(candidate.data?.error || candidate.message || 'Could not load your tasks')
  }
  return new Error('Could not load your tasks')
}

export function useMyTasks() {
  const tasks = useState<MyTask[]>('my-tasks:list', () => [])
  const loading = useState<boolean>('my-tasks:loading', () => false)
  const loaded = useState<boolean>('my-tasks:loaded', () => false)
  const error = useState<string | null>('my-tasks:error', () => null)

  async function refresh(): Promise<MyTask[]> {
    loading.value = true
    error.value = null

    try {
      const payload = import.meta.server
        ? await useRequestFetch()<MyTasksPayload>('/api/tasks/my')
        : await $fetch<MyTasksPayload>('/api/tasks/my')
      tasks.value = payload.tasks
      loaded.value = true
      return payload.tasks
    } catch (err) {
      const normalized = myTasksError(err)
      error.value = normalized.message
      loaded.value = true
      throw normalized
    } finally {
      loading.value = false
    }
  }

  async function loadOnce(): Promise<MyTask[]> {
    if (loaded.value) return tasks.value
    return refresh()
  }

  return {
    tasks: readonly(tasks),
    loading: readonly(loading),
    loaded: readonly(loaded),
    error: readonly(error),
    refresh,
    loadOnce,
  }
}
