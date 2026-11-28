<script setup lang="ts">
import { toast } from "vue-sonner";

definePageMeta({ middleware: "guest" });
useHead({ title: "Log in · Flowboard" });

const route = useRoute();
const auth = useAuth();
const form = reactive({ email: "", password: "" });
const pending = ref(false);
const errorMessage = ref("");

watch(
    () => [form.email, form.password],
    () => {
        if (form.email && form.password) errorMessage.value = "";
    },
);

function safeRedirect(): string {
    const redirect =
        typeof route.query.redirect === "string" ? route.query.redirect : "";
    return redirect.startsWith("/") && !redirect.startsWith("//")
        ? redirect
        : "/dashboard";
}

async function submit() {
    if (pending.value) return;
    pending.value = true;
    errorMessage.value = "";
    try {
        await auth.login(form);
        toast.success("Welcome back!");
        await navigateTo(safeRedirect());
    } catch (error) {
        const message =
            error instanceof Error
                ? error.message
                : "Could not sign in. Please try again.";
        form.password = "";
        errorMessage.value = message
            .toLowerCase()
            .includes("invalid email or password")
            ? "Incorrect email or password. Please try again."
            : message;
        toast.error(errorMessage.value);
    } finally {
        pending.value = false;
    }
}

function fillDemo() {
    form.email = "alex@ai-kanban.com";
    form.password = "Test@1234";
}
</script>

<template>
    <AuthShell
        title="Welcome back to Flowboard"
        subtitle="Log in and pick up right where you and your team left off."
    >
        <h1 class="font-display text-2xl font-semibold tracking-tight">
            Welcome back
        </h1>
        <p class="mt-1.5 text-sm text-muted">Log in to your workspace.</p>

        <form class="mt-6 space-y-4" @submit.prevent="submit">
            <AuthAlert
                v-if="errorMessage"
                title="Sign-in failed"
                :message="errorMessage"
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
                autocomplete="current-password"
                placeholder="••••••••"
                required
            />

            <AuthButton type="submit" :disabled="pending">
                {{ pending ? "Logging in…" : "Log in" }}
            </AuthButton>

            <AuthButton type="button" variant="outline" @click="fillDemo">
                Use demo account
            </AuthButton>
        </form>

        <template #footer>
            <p class="mt-5 text-center text-sm text-muted">
                New here?
                <NuxtLink
                    to="/register"
                    class="font-semibold text-brand-600 hover:text-brand-500"
                >
                    Create an account
                </NuxtLink>
            </p>
        </template>
    </AuthShell>
</template>
