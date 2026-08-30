import type { WorkspaceMember, WorkspacePayload } from '~/types/board'

function workspaceError(error: unknown): Error {
  if (error && typeof error === 'object') {
    const candidate = error as { data?: { error?: string }; message?: string }
    return new Error(candidate.data?.error || candidate.message || 'Could not load workspace')
  }
  return new Error('Could not load workspace')
}

export function useWorkspace() {
  const members = useState<WorkspaceMember[]>('workspace:members', () => [])
  const loading = useState<boolean>('workspace:loading', () => false)
  const loaded = useState<boolean>('workspace:loaded', () => false)
  const error = useState<string | null>('workspace:error', () => null)

  async function refresh(): Promise<WorkspaceMember[]> {
    loading.value = true
    error.value = null
    try {
      const payload = import.meta.server
        ? await useRequestFetch()<WorkspacePayload>('/api/workspace')
        : await $fetch<WorkspacePayload>('/api/workspace')
      members.value = payload.members
      loaded.value = true
      return members.value
    } catch (err) {
      const normalized = workspaceError(err)
      members.value = []
      error.value = normalized.message
      loaded.value = true
      throw normalized
    } finally {
      loading.value = false
    }
  }

  async function loadOnce(): Promise<WorkspaceMember[]> {
    if (loaded.value || loading.value) return members.value
    return refresh()
  }

  return {
    members: readonly(members),
    loading: readonly(loading),
    loaded: readonly(loaded),
    error: readonly(error),
    refresh,
    loadOnce,
  }
}
