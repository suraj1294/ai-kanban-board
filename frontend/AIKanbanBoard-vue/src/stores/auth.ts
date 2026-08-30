import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { User } from '@/types'
import { authApi } from '@/api/auth'
import { connectSocket, disconnectSocket } from '@/composables/useSocket'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const loading = ref(true)

  const isAuthenticated = computed(() => user.value !== null)

  async function restoreSession() {
    try {
      const u = await authApi.me()
      user.value = u
      connectSocket()
    } catch {
      user.value = null
      disconnectSocket()
    } finally {
      loading.value = false
    }
  }

  function handleAuth(payload: { user: User }): User {
    user.value = payload.user
    connectSocket()
    return payload.user
  }

  async function login(data: { email: string; password: string }): Promise<User> {
    return handleAuth(await authApi.login(data))
  }

  async function register(data: { name: string; email: string; password: string }): Promise<User> {
    return handleAuth(await authApi.register(data))
  }

  async function logout(): Promise<void> {
    try {
      await authApi.logout()
    } finally {
      disconnectSocket()
      user.value = null
    }
  }

  return {
    user,
    loading,
    isAuthenticated,
    restoreSession,
    login,
    register,
    logout,
  }
})
