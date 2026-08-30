<script setup lang="ts">
const props = defineProps<{
  boardId: string
}>()

const appShell = useAppShell()
</script>

<template>
  <BoardActivityFeed
    :open="appShell.activityOpen.value"
    :board-id="props.boardId"
    @close="appShell.closeActivity"
  />
</template>
