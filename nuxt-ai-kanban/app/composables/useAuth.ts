import type { AuthPayload, LoginInput, ProfileUpdateInput, RegisterInput, User } from '~/types/auth'

function authError(error: unknown): Error {
  if (error && typeof error === 'object') {
    const candidate = error as {
      data?: { error?: string }
      message?: string
    }
    return new Error(candidate.data?.error || candidate.message || 'Something went wrong')
  }
  return new Error('Something went wrong')
}

export function useAuth() {
  const user = useState<User | null>('auth:user', () => null)
  const sessionChecked = useState<boolean>('auth:session-checked', () => false)
  const sessionPending = useState<boolean>('auth:session-pending', () => false)

  const isAuthenticated = computed(() => user.value !== null)

  async function restoreSession(force = false): Promise<User | null> {
    if (sessionChecked.value && !force) return user.value
    if (sessionPending.value) return user.value

    sessionPending.value = true
    try {
      const payload = import.meta.server
        ? await useRequestFetch()<AuthPayload>('/api/auth/me')
        : await $fetch<AuthPayload>('/api/auth/me')
      user.value = payload.user
    } catch {
      user.value = null
    } finally {
      sessionChecked.value = true
      sessionPending.value = false
    }
    return user.value
  }

  async function login(input: LoginInput): Promise<User> {
    try {
      const payload = await $fetch<AuthPayload>('/api/auth/login', {
        method: 'POST',
        body: input,
      })
      user.value = payload.user
      sessionChecked.value = true
      return payload.user
    } catch (error) {
      throw authError(error)
    }
  }

  async function register(input: RegisterInput): Promise<User> {
    try {
      const payload = await $fetch<AuthPayload>('/api/auth/register', {
        method: 'POST',
        body: input,
      })
      user.value = payload.user
      sessionChecked.value = true
      return payload.user
    } catch (error) {
      throw authError(error)
    }
  }

  async function updateProfile(input: ProfileUpdateInput): Promise<User> {
    try {
      const payload = await $fetch<AuthPayload>('/api/auth/profile', {
        method: 'PATCH',
        body: input,
      })
      user.value = payload.user
      sessionChecked.value = true
      return payload.user
    } catch (error) {
      throw authError(error)
    }
  }

  async function logout(): Promise<void> {
    try {
      await $fetch('/api/auth/logout', { method: 'POST' })
    } finally {
      user.value = null
      sessionChecked.value = true
    }
  }

  return {
    user: readonly(user),
    sessionPending: readonly(sessionPending),
    isAuthenticated,
    restoreSession,
    login,
    register,
    updateProfile,
    logout,
  }
}
