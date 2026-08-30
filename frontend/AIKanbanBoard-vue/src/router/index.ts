import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    // ── Public routes ──
    {
      path: '/',
      name: 'landing',
      component: () => import('@/pages/LandingPage.vue'),
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('@/pages/LoginPage.vue'),
      meta: { publicOnly: true },
    },
    {
      path: '/register',
      name: 'register',
      component: () => import('@/pages/RegisterPage.vue'),
      meta: { publicOnly: true },
    },

    // ── Protected routes (wrapped in AppLayout) ──
    {
      path: '/dashboard',
      name: 'dashboard',
      components: {
        default: () => import('@/pages/DashboardPage.vue'),
      },
      meta: { requiresAuth: true, layout: 'app' },
    },
    {
      path: '/board/:boardId',
      name: 'board',
      components: {
        default: () => import('@/pages/BoardPage.vue'),
      },
      meta: { requiresAuth: true, layout: 'app' },
    },
    {
      path: '/my-tasks',
      name: 'myTasks',
      components: {
        default: () => import('@/pages/MyTasksPage.vue'),
      },
      meta: { requiresAuth: true, layout: 'app' },
    },
    {
      path: '/calendar',
      name: 'calendar',
      components: {
        default: () => import('@/pages/CalendarPage.vue'),
      },
      meta: { requiresAuth: true, layout: 'app' },
    },
    {
      path: '/team',
      name: 'team',
      components: {
        default: () => import('@/pages/TeamPage.vue'),
      },
      meta: { requiresAuth: true, layout: 'app' },
    },
    {
      path: '/settings',
      name: 'settings',
      components: {
        default: () => import('@/pages/SettingsPage.vue'),
      },
      meta: { requiresAuth: true, layout: 'app' },
    },

    // ── Catch-all ──
    {
      path: '/404',
      name: 'notFound',
      component: () => import('@/pages/NotFoundPage.vue'),
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/404',
    },
  ],
})

export default router
