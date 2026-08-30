export default defineNuxtRouteMiddleware(async () => {
  const auth = useAuth()
  await auth.restoreSession()

  if (auth.isAuthenticated.value) {
    return navigateTo('/dashboard')
  }
})
