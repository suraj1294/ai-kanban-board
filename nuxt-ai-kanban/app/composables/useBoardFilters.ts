import type { BoardTask } from '~/types/board'

export function useBoardFilters(tasks: MaybeRefOrGetter<readonly BoardTask[]>) {
  const search = ref('')
  const filterPriority = ref('')
  const filterAssignee = ref('')

  const filteredTasks = computed(() => {
    const query = search.value.trim().toLowerCase()

    return toValue(tasks).filter((task) => {
      if (filterPriority.value && task.priority !== filterPriority.value) return false
      if (filterAssignee.value && task.assignee_id !== filterAssignee.value) return false
      if (query) {
        const haystack = `${task.title} ${task.description ?? ''}`.toLowerCase()
        if (!haystack.includes(query)) return false
      }
      return true
    })
  })

  const priorities = computed(() => [...new Set(toValue(tasks).map((task) => task.priority))])
  const hasFilters = computed(() => Boolean(search.value || filterPriority.value || filterAssignee.value))

  function clearFilters() {
    search.value = ''
    filterPriority.value = ''
    filterAssignee.value = ''
  }

  return {
    search,
    filterPriority,
    filterAssignee,
    filteredTasks,
    priorities,
    hasFilters,
    clearFilters,
  }
}
