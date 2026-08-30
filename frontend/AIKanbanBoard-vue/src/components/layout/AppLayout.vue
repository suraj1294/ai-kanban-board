<script setup lang="ts">
import { ref, provide, onMounted, onUnmounted } from 'vue'
import { useBoardsStore } from '@/stores/boards'
import AppSidebar from './AppSidebar.vue'
import CreateBoardModal from '@/components/board/CreateBoardModal.vue'
import CommandMenu from '@/components/CommandMenu.vue'
import { cn } from '@/utils/constants'

// ── Layout context (provide/inject for children) ──

const createBoardOpen = ref(false)
const commandOpen = ref(false)
const sidebarCollapsed = ref(
  localStorage.getItem('sidebar-collapsed') === 'true',
)

function openCreateBoard() {
  createBoardOpen.value = true
}

function openCommand() {
  commandOpen.value = true
}

function toggleSidebar() {
  sidebarCollapsed.value = !sidebarCollapsed.value
  localStorage.setItem('sidebar-collapsed', String(sidebarCollapsed.value))
}

provide('layout', { openCreateBoard, openCommand })

// ⌘K / Ctrl+K global shortcut
function onKeyDown(e: KeyboardEvent) {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    commandOpen.value = !commandOpen.value
  }
}

onMounted(() => document.addEventListener('keydown', onKeyDown))
onUnmounted(() => document.removeEventListener('keydown', onKeyDown))

// Initialise boards store
const boardsStore = useBoardsStore()
boardsStore.refresh()
</script>

<template>
  <div class="h-screen overflow-hidden">
    <AppSidebar
      :collapsed="sidebarCollapsed"
      @toggle="toggleSidebar"
      @create-board="openCreateBoard"
      @command="openCommand"
    />
    <main
      :class="
        cn(
          'flex h-screen min-w-0 flex-col overflow-hidden transition-[padding] duration-300 ease-spring',
          sidebarCollapsed ? 'md:pl-23' : 'md:pl-70',
        )
      "
    >
      <slot />
    </main>

    <!-- CreateBoardModal and CommandMenu -->
    <CreateBoardModal :open="createBoardOpen" @close="createBoardOpen = false" />
    <CommandMenu
      :open="commandOpen"
      @close="commandOpen = false"
      @create-board="commandOpen = false; createBoardOpen = true"
    />
  </div>
</template>
