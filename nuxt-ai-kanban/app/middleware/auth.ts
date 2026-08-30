export default defineNuxtRouteMiddleware(async (to) => {
  const auth = useAuth()
  await auth.restoreSession()

  if (!auth.isAuthenticated.value) {
    return navigateTo({
      path: '/login',
      query: { redirect: to.fullPath },
    })
  }
})
