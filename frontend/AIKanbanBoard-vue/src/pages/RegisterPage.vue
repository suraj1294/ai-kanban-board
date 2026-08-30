<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { Zap } from '@lucide/vue'
import { toast } from 'vue-sonner'
import { useAuthStore } from '@/stores/auth'
import { AppInput } from '@/components/ui/AppInput.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AuthAside from '@/components/auth/AuthAside.vue'

const auth = useAuthStore()
const router = useRouter()

const form = ref({ name: '', email: '', password: '' })
const loading = ref(false)

async function onSubmit() {
  if (form.value.password.length < 6) {
    toast.error('Password must be at least 6 characters')
    return
  }
  loading.value = true
  try {
    await auth.register(form.value)
    toast.success('Account created!')
    router.replace('/dashboard')
  } catch (err: any) {
    toast.error(err.message)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="flex min-h-screen">
    <div class="flex w-full items-center justify-center px-4 py-10 lg:w-1/2">
      <div class="w-full max-w-sm animate-in">
        <RouterLink
          to="/"
          class="mb-8 flex items-center justify-center gap-2.5 font-semibold"
        >
          <div
            class="brand-gradient flex h-10 w-10 items-center justify-center rounded-2xl shadow-(--shadow-brand)"
          >
            <Zap class="h-5 w-5 fill-white text-white" />
          </div>
          <span class="font-display text-lg font-bold tracking-tight">Flowboard</span>
        </RouterLink>

        <div class="card rounded-3xl p-8 shadow-(--shadow-soft)">
          <h1 class="font-display text-2xl font-semibold tracking-tight">Create your account</h1>
          <p class="mt-1.5 text-sm text-muted">Start managing projects with AI.</p>

          <form class="mt-6 space-y-4" @submit.prevent="onSubmit">
            <AppInput
              id="name"
              label="Full name"
              v-model="form.name"
              placeholder="Ada Lovelace"
              autocomplete="name"
              required
            />
            <AppInput
              id="email"
              label="Email"
              type="email"
              v-model="form.email"
              placeholder="you@company.com"
              autocomplete="email"
              required
            />
            <AppInput
              id="password"
              label="Password"
              type="password"
              v-model="form.password"
              placeholder="At least 6 characters"
              autocomplete="new-password"
              required
            />
            <AppButton type="submit" size="lg" class="w-full" :loading="loading">
              Create account
            </AppButton>
          </form>
        </div>

        <p class="mt-5 text-center text-sm text-muted">
          Already have an account? <RouterLink to="/login" class="font-semibold text-brand-600 hover:text-brand-500">
            Log in
          </RouterLink>
        </p>
      </div>
    </div>

    <AuthAside
      title="Start shipping with AI"
      subtitle="Join 2,500+ teams turning one-line goals into shipped work."
    />
  </div>
</template>
