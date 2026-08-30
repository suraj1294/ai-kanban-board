import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Board } from '@/types'
import { boardApi } from '@/api/boards'

export const useBoardsStore = defineStore('boards', () => {
  const boards = ref<Board[]>([])
  const loading = ref(true)
  const error = ref<string | null>(null)

  async function refresh() {
    loading.value = true
    error.value = null
    try {
      boards.value = await boardApi.list()
    } catch (err: any) {
      error.value = err.message
      console.error('[boardsStore] refresh failed:', err)
    } finally {
      loading.value = false
    }
  }

  async function create(data: { title: string; description?: string; color?: string }): Promise<Board> {
    const board = await boardApi.create(data)
    boards.value = [board, ...boards.value]
    return board
  }

  async function remove(id: string): Promise<void> {
    await boardApi.remove(id)
    boards.value = boards.value.filter((b) => b.id !== id)
  }

  return {
    boards,
    loading,
    error,
    refresh,
    create,
    remove,
  }
})
