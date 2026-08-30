import type { CalendarTask, CalendarTasksPayload } from '~/types/board'

function calendarTasksError(error: unknown): Error {
  if (error && typeof error === 'object') {
    const candidate = error as { data?: { error?: string }; message?: string }
    return new Error(candidate.data?.error || candidate.message || 'Could not load calendar tasks')
  }
  return new Error('Could not load calendar tasks')
}

export function useCalendarTasks() {
  const tasks = useState<CalendarTask[]>('calendar:tasks', () => [])
  const loading = useState<boolean>('calendar:loading', () => false)
  const loaded = useState<boolean>('calendar:loaded', () => false)
  const error = useState<string | null>('calendar:error', () => null)

  async function refresh(): Promise<CalendarTask[]> {
    loading.value = true
    error.value = null

    try {
      const payload = import.meta.server
        ? await useRequestFetch()<CalendarTasksPayload>('/api/tasks/calendar')
        : await $fetch<CalendarTasksPayload>('/api/tasks/calendar')
      tasks.value = payload.tasks
      loaded.value = true
      return payload.tasks
    } catch (err) {
      const normalized = calendarTasksError(err)
      error.value = normalized.message
      loaded.value = true
      throw normalized
    } finally {
      loading.value = false
    }
  }

  async function loadOnce(): Promise<CalendarTask[]> {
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
