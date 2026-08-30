import { ref } from 'vue'
import type { NavigationGuard } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

/**
 * Protect a route: redirect to /login if not authenticated.
 * Use as `meta: { requiresAuth: true }` + global beforeEach.
 */
export function useAuthGuard(): NavigationGuard {
  const auth = useAuthStore()
  return (to, _from) => {
    if (to.meta.requiresAuth && !auth.isAuthenticated) {
      return { name: 'login', query: { redirect: to.fullPath } }
    }
    return true
  }
}

/**
 * Block authenticated users from public-only routes (login, register).
 * Use as `meta: { publicOnly: true }` + global beforeEach.
 */
export function usePublicOnlyGuard(): NavigationGuard {
  const auth = useAuthStore()
  return (_to, _from) => {
    if (auth.isAuthenticated) {
      return { name: 'dashboard' }
    }
    return true
  }
}
