<script setup lang="ts">
const auth = useAuth()
await auth.restoreSession()
await navigateTo(auth.isAuthenticated.value ? '/dashboard' : '/login')
</script>

<template><div /></template>
