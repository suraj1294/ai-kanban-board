import { createApp } from 'vue'
import { createPinia } from 'pinia'
import 'vue-sonner/style.css'
import './index.css'

import App from './App.vue'
import router from './router'
import { useAuthStore } from './stores/auth'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)

// Apply persisted preferences before app mount
if (localStorage.getItem('pref-reduced-motion') === 'true') {
  document.documentElement.dataset.reduceMotion = 'true'
}

// Restore auth session before the first navigation
const auth = useAuthStore()

router.beforeEach(async (to, _from) => {
  // Restore session only once (loading starts true)
  if (auth.loading) {
    await auth.restoreSession()
  }

  // Public-only routes (login, register) — redirect if authenticated
  if (to.meta.publicOnly && auth.isAuthenticated) {
    return { name: 'dashboard' }
  }

  // Protected routes — redirect to login if not authenticated
  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }

  return true
})

app.mount('#app')
