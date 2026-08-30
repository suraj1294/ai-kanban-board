<script setup lang="ts">
import { toast } from 'vue-sonner'

const route = useRoute()
const boards = useBoards()
const appShell = useAppShell()
const sidebarCollapsed = ref(false)
const mobileSidebarOpen = ref(false)

const pageTitle = computed(() => {
  if (appShell.topbarTitle.value) return appShell.topbarTitle.value
  const title = route.meta.title
  return typeof title === 'string' ? title : 'Dashboard'
})

const pageSubtitle = computed(() => {
  if (appShell.topbarSubtitle.value !== null) return appShell.topbarSubtitle.value
  const subtitle = route.meta.subtitle
  return typeof subtitle === 'string' ? subtitle : ''
})

const contentClass = computed(() => {
  return route.meta.boardCanvas
    ? 'min-h-0 flex-1 overflow-hidden'
    : 'min-h-0 flex-1 overflow-y-auto p-5 sm:p-6 lg:p-8'
})

onMounted(() => {
  sidebarCollapsed.value = localStorage.getItem('sidebar-collapsed') === 'true'
  document.addEventListener('keydown', onKeyDown)
  boards.loadOnce().catch(() => {
    toast.error('Could not load boards')
  })
})

onUnmounted(() => document.removeEventListener('keydown', onKeyDown))

watch(
  () => route.fullPath,
  () => {
    mobileSidebarOpen.value = false
    if (!route.path.startsWith('/board/')) appShell.resetTopbar()
  },
  { immediate: true },
)

function toggleSidebar() {
  sidebarCollapsed.value = !sidebarCollapsed.value
  localStorage.setItem('sidebar-collapsed', String(sidebarCollapsed.value))
}

function onKeyDown(e: KeyboardEvent) {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && !e.repeat) {
    e.preventDefault()
    if (appShell.searchOpen.value) appShell.closeSearch()
    else appShell.openSearch()
  }
}
</script>

<template>
  <div class="h-screen overflow-hidden">
    <a
      href="#main-content"
      class="focus-ring fixed left-4 top-4 z-100 -translate-y-20 rounded-full bg-surface px-4 py-2 text-sm font-semibold text-ink shadow-(--shadow-lift) transition-transform focus:translate-y-0"
    >
      Skip to main content
    </a>

    <LayoutAppSidebar :collapsed="sidebarCollapsed" @toggle="toggleSidebar" @command="appShell.openSearch" />

    <Transition name="page">
      <div v-if="mobileSidebarOpen" class="fixed inset-0 z-50 md:hidden">
        <button
          class="absolute inset-0 bg-ink/30 backdrop-blur-sm"
          aria-label="Close navigation"
          @click="mobileSidebarOpen = false"
        />
        <div class="absolute inset-y-0 left-0 w-72 p-3">
          <LayoutAppSidebar
            :collapsed="false"
            force-visible
            @toggle="mobileSidebarOpen = false"
            @command="appShell.openSearch(); mobileSidebarOpen = false"
          />
        </div>
      </div>
    </Transition>

    <main
      :class="[
        'flex h-screen min-w-0 flex-col overflow-hidden transition-[padding] duration-300 ease-spring',
        sidebarCollapsed ? 'md:pl-23' : 'md:pl-70',
      ]"
    >
      <LayoutAppTopbar
        :title="pageTitle"
        :subtitle="pageSubtitle"
        :board-actions-visible="appShell.boardActionsVisible.value"
        :accent-color="appShell.topbarAccentColor.value"
        :members="appShell.topbarMembers.value"
        @toggle-mobile-sidebar="mobileSidebarOpen = true"
      />
      <div id="main-content" :class="contentClass" tabindex="-1">
        <slot />
      </div>
    </main>

    <LayoutGlobalSearchModal
      :open="appShell.searchOpen.value"
      @close="appShell.closeSearch"
      @create-board="appShell.closeSearch(); appShell.openCreateBoard()"
    />
    <BoardCreateBoardModal :open="appShell.createBoardOpen.value" @close="appShell.closeCreateBoard" />
  </div>
</template>
