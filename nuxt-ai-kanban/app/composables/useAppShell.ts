import type { BoardMember } from '~/types/board'

export function useAppShell() {
  const createBoardOpen = useState<boolean>('app-shell:create-board-open', () => false)
  const topbarTitle = useState<string | null>('app-shell:topbar-title', () => null)
  const topbarSubtitle = useState<string | null>('app-shell:topbar-subtitle', () => null)
  const boardActionsVisible = useState<boolean>('app-shell:board-actions-visible', () => false)
  const topbarAccentColor = useState<string | null>('app-shell:topbar-accent-color', () => null)
  const aiTasksOpen = useState<boolean>('app-shell:ai-tasks-open', () => false)
  const aiSummaryOpen = useState<boolean>('app-shell:ai-summary-open', () => false)
  const searchOpen = useState<boolean>('app-shell:search-open', () => false)
  const membersOpen = useState<boolean>('app-shell:members-open', () => false)
  const activityOpen = useState<boolean>('app-shell:activity-open', () => false)
  const topbarMembers = useState<BoardMember[]>('app-shell:topbar-members', () => [])

  function openCreateBoard() {
    createBoardOpen.value = true
  }

  function closeCreateBoard() {
    createBoardOpen.value = false
  }

  function setTopbar(input: {
    title?: string | null
    subtitle?: string | null
    boardActionsVisible?: boolean
    accentColor?: string | null
    members?: readonly BoardMember[]
  }) {
    topbarTitle.value = input.title ?? null
    topbarSubtitle.value = input.subtitle ?? null
    boardActionsVisible.value = input.boardActionsVisible ?? false
    topbarAccentColor.value = input.accentColor ?? null
    topbarMembers.value = input.members ? [...input.members] : []
  }

  function openSearch() {
    searchOpen.value = true
  }

  function closeSearch() {
    searchOpen.value = false
  }

  function openMembers() {
    membersOpen.value = true
  }

  function closeMembers() {
    membersOpen.value = false
  }

  function openActivity() {
    activityOpen.value = true
  }

  function closeActivity() {
    activityOpen.value = false
  }

  function openAiTasks() {
    aiTasksOpen.value = true
  }

  function closeAiTasks() {
    aiTasksOpen.value = false
  }

  function openAiSummary() {
    aiSummaryOpen.value = true
  }

  function closeAiSummary() {
    aiSummaryOpen.value = false
  }

  function resetTopbar() {
    topbarTitle.value = null
    topbarSubtitle.value = null
    boardActionsVisible.value = false
    topbarAccentColor.value = null
    aiTasksOpen.value = false
    aiSummaryOpen.value = false
    searchOpen.value = false
    membersOpen.value = false
    activityOpen.value = false
    topbarMembers.value = []
    useState<number>('board-activity:topbar-unread').value = 0
  }

  return {
    createBoardOpen,
    topbarTitle,
    topbarSubtitle,
    boardActionsVisible,
    topbarAccentColor,
    aiTasksOpen,
    aiSummaryOpen,
    searchOpen,
    membersOpen,
    activityOpen,
    topbarMembers,
    openCreateBoard,
    closeCreateBoard,
    openSearch,
    closeSearch,
    openMembers,
    closeMembers,
    openActivity,
    closeActivity,
    openAiTasks,
    closeAiTasks,
    openAiSummary,
    closeAiSummary,
    setTopbar,
    resetTopbar,
  }
}
