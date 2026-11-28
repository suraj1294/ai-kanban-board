<script setup lang="ts">
import { ref, watch } from "vue";
import { RouterLink, useRouter, useRoute } from "vue-router";
import { Zap } from "@lucide/vue";
import { toast } from "vue-sonner";
import { useAuthStore } from "@/stores/auth";
import { AppInput } from "@/components/ui/AppInput.vue";
import AppButton from "@/components/ui/AppButton.vue";
import AuthAside from "@/components/auth/AuthAside.vue";

const auth = useAuthStore();
const router = useRouter();
const route = useRoute();

const form = ref({ email: "", password: "" });
const loading = ref(false);
const loginError = ref("");

watch(
    () => [form.value.email, form.value.password],
    () => {
        if (loginError.value) loginError.value = "";
    },
);

function fillDemo() {
    form.value = { email: "alex@ai-kanban.com", password: "Test@1234" };
}

async function onSubmit() {
    loginError.value = "";
    loading.value = true;
    try {
        await auth.login(form.value);
        toast.success("Welcome back!");
        const redirect = (route.query.redirect as string) || "/dashboard";
        router.replace(redirect);
    } catch (err: any) {
        const message = err?.message || "Could not sign in. Please try again.";
        const friendlyMessage = message
            .toLowerCase()
            .includes("invalid email or password")
            ? "Incorrect email or password. Please try again."
            : message;

        loginError.value = friendlyMessage;
        toast.error(friendlyMessage);
        form.value.password = "";
    } finally {
        loading.value = false;
    }
}
</script>

<template>
    <div class="flex min-h-screen">
        <!-- Form side -->
        <div
            class="flex w-full items-center justify-center px-4 py-10 lg:w-1/2"
        >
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
                    <span class="font-display text-lg font-bold tracking-tight"
                        >Flowboard</span
                    >
                </RouterLink>

                <div class="card rounded-3xl p-8 shadow-(--shadow-soft)">
                    <h1
                        class="font-display text-2xl font-semibold tracking-tight"
                    >
                        Welcome back
                    </h1>
                    <p class="mt-1.5 text-sm text-muted">
                        Log in to your workspace.
                    </p>

                    <form class="mt-6 space-y-4" @submit.prevent="onSubmit">
                        <div
                            v-if="loginError"
                            class="rounded-2xl border border-priority-urgent/20 bg-priority-urgent/5 px-3 py-2 text-sm text-priority-urgent"
                        >
                            <p class="font-medium">Sign-in failed</p>
                            <p class="mt-0.5 text-xs opacity-90">
                                {{ loginError }}
                            </p>
                        </div>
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
                            placeholder="••••••••"
                            autocomplete="current-password"
                            required
                        />
                        <AppButton
                            type="submit"
                            size="lg"
                            class="w-full"
                            :loading="loading"
                        >
                            Log in
                        </AppButton>
                        <AppButton
                            type="button"
                            variant="outline"
                            size="lg"
                            class="w-full"
                            @click="fillDemo"
                        >
                            Use demo account
                        </AppButton>
                    </form>
                </div>

                <p class="mt-5 text-center text-sm text-muted">
                    New here?
                    <RouterLink
                        to="/register"
                        class="font-semibold text-brand-600 hover:text-brand-500"
                    >
                        Create an account
                    </RouterLink>
                </p>
            </div>
        </div>

        <AuthAside
            title="Welcome back to Flowboard"
            subtitle="Log in and pick up right where you and your team left off."
        />
    </div>
</template>
