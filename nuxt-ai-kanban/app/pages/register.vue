<script setup lang="ts">
import { toast } from 'vue-sonner'

definePageMeta({ middleware: 'guest' })
useHead({ title: 'Create account · Flowboard' })

const auth = useAuth()
const form = reactive({ name: '', email: '', password: '' })
const pending = ref(false)
const errorMessage = ref('')

watch(form, () => { errorMessage.value = '' })

async function submit() {
  if (pending.value) return
  if (form.password.length < 6) {
    errorMessage.value = 'Password must be at least 6 characters.'
    toast.error(errorMessage.value)
    return
  }

  pending.value = true
  errorMessage.value = ''
  try {
    await auth.register(form)
    toast.success('Account created!')
    await navigateTo('/dashboard')
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'Could not create your account.'
    toast.error(errorMessage.value)
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <AuthShell
    title="Start shipping with AI"
    subtitle="Join 2,500+ teams turning one-line goals into shipped work."
  >
    <h1 class="font-display text-2xl font-semibold tracking-tight">Create your account</h1>
    <p class="mt-1.5 text-sm text-muted">Start managing projects with AI.</p>

    <form class="mt-6 space-y-4" @submit.prevent="submit">
      <AuthAlert v-if="errorMessage" title="Registration failed" :message="errorMessage" />

      <AuthInput
        v-model="form.name"
        label="Full name"
        autocomplete="name"
        placeholder="Ada Lovelace"
        required
      />

      <AuthInput
        v-model="form.email"
        label="Email"
        type="email"
        autocomplete="email"
        placeholder="you@company.com"
        required
      />

      <AuthInput
        v-model="form.password"
        label="Password"
        type="password"
        minlength="6"
        autocomplete="new-password"
        placeholder="At least 6 characters"
        required
      />

      <AuthButton type="submit" :disabled="pending">
        {{ pending ? 'Creating account…' : 'Create account' }}
      </AuthButton>
    </form>

    <template #footer>
      <p class="mt-5 text-center text-sm text-muted">
        Already have an account?
        <NuxtLink to="/login" class="font-semibold text-brand-600 hover:text-brand-500">
          Log in
        </NuxtLink>
      </p>
    </template>
  </AuthShell>
</template>
