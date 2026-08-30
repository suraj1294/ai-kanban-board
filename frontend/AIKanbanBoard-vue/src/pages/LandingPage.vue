<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import {
  Zap,
  Sparkles,
  ArrowRight,
  TrendingUp,
  CheckCircle2,
  Users,
  Gauge,
  Star,
  GitBranch,
  FileText,
  LayoutGrid,
  Command,
  Brain,
  Check,
  Rocket,
  Layers,
  ChevronDown,
  LogOut,
} from '@lucide/vue'
import Button from '@/components/ui/AppButton.vue'
import AppAvatar from '@/components/ui/AppAvatar.vue'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()
const scrolled = ref(false)
const userMenuOpen = ref(false)
const userMenuRef = ref<HTMLElement | null>(null)

function onScroll() {
  scrolled.value = window.scrollY > 24
}

function onOutsideClick(event: MouseEvent) {
  if (!userMenuOpen.value) return
  if (userMenuRef.value?.contains(event.target as Node)) return
  userMenuOpen.value = false
}

async function logout() {
  userMenuOpen.value = false
  await auth.logout()
  router.push('/')
}

onMounted(() => {
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
  document.addEventListener('mousedown', onOutsideClick)
})

onUnmounted(() => {
  window.removeEventListener('scroll', onScroll)
  document.removeEventListener('mousedown', onOutsideClick)
})

const navLinks = [
  ['Features', '#features'],
  ['How it works', '#how-it-works'],
  ['AI', '#ai'],
] as const

const aiTasks = [
  ['Design checkout UI', '#0ea5e9'],
  ['Integrate payments', '#e11d48'],
  ['Write API tests', '#2f8159'],
] as const

const boardCols = [
  ['Todo', 8, 40],
  ['In progress', 6, 55],
  ['Review', 4, 30],
  ['Done', 18, 100],
] as const

const stats = [
  { icon: Users, value: '2,500+', label: 'Teams planning with AI' },
  { icon: Gauge, value: '40%', label: 'Faster sprint planning' },
  { icon: Star, value: '4.9', suffix: '/5.0', label: 'Average team rating' },
]

const flagship = {
  icon: Sparkles,
  title: 'AI Task Generation',
  desc: 'Describe a goal in one line and watch a prioritized, ready-to-refine backlog appear in seconds.',
}

const featureCards = [
  { icon: GitBranch, title: 'AI Task Breakdown', desc: 'Expand any complex task into clear, estimable subtasks with one click.' },
  { icon: FileText, title: 'AI Sprint Summaries', desc: "Concise progress reports highlighting what's done, pending and at risk." },
  { icon: Users, title: 'Real-Time Collaboration', desc: "See teammates' moves instantly with live presence and an activity feed." },
  { icon: LayoutGrid, title: 'Drag & Drop Boards', desc: 'Smooth, fast kanban with Todo, In Progress, Review and Done.' },
  { icon: Command, title: 'Command Menu', desc: 'Press ⌘K to jump anywhere, search tasks, or spin up a board.' },
]

const genTasks = [
  ['Set up referral rewards', '#0ea5e9'],
  ['Build the invite flow', '#2f8159'],
  ['Track conversions', '#d97706'],
] as const

const steps = [
  { icon: LayoutGrid, title: 'Create a board', desc: 'Spin up a board pre-built with Todo, In Progress, Review and Done — in one click.' },
  { icon: Sparkles, title: 'Let AI draft your backlog', desc: 'Describe your goal and watch a prioritized set of tasks appear, ready to refine.' },
  { icon: Rocket, title: 'Collaborate & ship', desc: 'Assign, drag and track in real time while AI keeps everyone in sync.' },
]

const aiPoints = [
  'Generate a full backlog from a one-line goal',
  'Break any task into clear subtasks instantly',
  'Auto-summarize sprint progress, blockers and risks',
]

const mockTasks = [
  { title: 'Design cart & checkout UI', tag: 'High', color: '#ea580c' },
  { title: 'Integrate Stripe payments', tag: 'Urgent', color: '#e11d48' },
  { title: 'Order confirmation emails', tag: 'Medium', color: '#d97706' },
  { title: 'Address validation', tag: 'Low', color: '#0ea5e9' },
]

const avatars = ['AR', 'MJ', 'SK', 'TL']

const footerColumns = [
  {
    heading: 'Product',
    links: [
      ['Features', '#features'],
      ['How it works', '#how-it-works'],
      ['Built-in AI', '#ai'],
    ],
  },
  {
    heading: 'Get started',
    links: [
      ['Log in', '/login'],
      ['Create account', '/register'],
      ['Live demo', '/login'],
    ],
  },
] as const

const currentYear = new Date().getFullYear()

function isRoute(href: string) {
  return href.startsWith('/')
}
</script>

<template>
  <div class="min-h-screen overflow-x-clip bg-white">
    <header
      :class="[
        'sticky top-0 z-30 transition-all duration-300',
        scrolled ? 'px-3 pt-3 sm:px-4' : 'glass border-b border-line',
      ]"
    >
      <div
        :class="[
          'mx-auto flex items-center justify-between transition-all duration-300',
          scrolled
            ? 'glass mt-3 max-w-5xl rounded-full border border-line px-5 py-2.5 shadow-(--shadow-soft)'
            : 'max-w-6xl px-6 py-3.5',
        ]"
      >
        <RouterLink to="/" class="flex items-center gap-2.5 font-semibold">
          <div class="brand-gradient flex h-9 w-9 items-center justify-center rounded-xl shadow-(--shadow-brand)">
            <Zap class="h-4.5 w-4.5 fill-white text-white" />
          </div>
          <span class="font-display text-lg font-bold tracking-tight">Flowboard</span>
        </RouterLink>

        <nav class="hidden items-center gap-1 md:flex">
          <a
            v-for="[label, href] in navLinks"
            :key="href"
            :href="href"
            class="rounded-full px-3.5 py-2 text-sm font-medium text-muted transition-colors hover:bg-surface-2 hover:text-ink"
          >
            {{ label }}
          </a>
        </nav>

        <div v-if="auth.isAuthenticated && auth.user" class="flex items-center gap-2">
          <RouterLink to="/dashboard">
            <Button size="sm">Go to dashboard</Button>
          </RouterLink>

          <div ref="userMenuRef" class="relative">
            <button
              type="button"
              class="flex items-center gap-2 rounded-full border border-line bg-surface px-2.5 py-1.5 text-left shadow-(--shadow-soft) transition-colors hover:bg-surface-2"
              @click="userMenuOpen = !userMenuOpen"
            >
              <AppAvatar
                :id="auth.user.id"
                :name="auth.user.name"
                :src="auth.user.avatar_url"
                size="sm"
              />
              <div class="hidden min-w-0 sm:block">
                <p class="max-w-36 truncate text-sm font-medium text-ink">{{ auth.user.name }}</p>
                <p class="max-w-36 truncate text-[11px] text-faint">Signed in</p>
              </div>
              <ChevronDown class="h-4 w-4 text-faint" />
            </button>

            <div
              v-if="userMenuOpen"
              class="absolute right-0 top-full z-20 mt-2 w-56 rounded-2xl border border-line bg-white p-1.5 shadow-(--shadow-card)"
            >
              <div class="rounded-xl px-3 py-2">
                <p class="truncate text-sm font-medium text-ink">{{ auth.user.name }}</p>
                <p class="truncate text-xs text-faint">{{ auth.user.email }}</p>
              </div>
              <RouterLink
                to="/dashboard"
                class="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-surface-2"
                @click="userMenuOpen = false"
              >
                <LayoutGrid class="h-4 w-4 text-brand-600" />
                Go to dashboard
              </RouterLink>
              <button
                type="button"
                class="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-surface-2"
                @click="logout"
              >
                <LogOut class="h-4 w-4 text-faint" />
                Log out
              </button>
            </div>
          </div>
        </div>

        <div v-else class="flex items-center gap-2">
          <RouterLink to="/login">
            <Button variant="ghost" size="sm">Log in</Button>
          </RouterLink>
          <RouterLink to="/register">
            <Button size="sm">Get started</Button>
          </RouterLink>
        </div>
      </div>
    </header>

    <section class="px-3 pb-20 pt-4 sm:px-6 sm:pb-24 sm:pt-6">
      <div class="mx-auto max-w-[88rem]">
        <div class="brand-gradient animate-gradient-pan relative overflow-hidden rounded-[2rem] px-6 pb-56 pt-16 text-center shadow-(--shadow-lift) sm:rounded-[2.5rem] sm:pb-64 sm:pt-24">
          <div class="pointer-events-none absolute inset-0" aria-hidden="true">
            <div class="absolute inset-0 mix-blend-screen">
              <div
                class="absolute left-[-15%] top-[6%] h-56 w-[70%] rounded-[50%] blur-3xl"
                style="background: radial-gradient(closest-side, rgba(124,214,164,0.85), transparent)"
              />
              <div
                class="absolute right-[-15%] top-[22%] h-64 w-[72%] rounded-[50%] blur-3xl"
                style="background: radial-gradient(closest-side, rgba(150,236,186,0.7), transparent)"
              />
              <div
                class="absolute left-1/4 top-[42%] h-52 w-[58%] rounded-[50%] blur-3xl"
                style="background: radial-gradient(closest-side, rgba(196,250,216,0.6), transparent)"
              />
              <div
                class="absolute right-[6%] top-[2%] h-44 w-[40%] rounded-[50%] blur-3xl"
                style="background: radial-gradient(closest-side, rgba(90,200,140,0.7), transparent)"
              />
            </div>

            <div class="absolute -right-20 -top-24 h-80 w-80 rounded-full bg-white/12 blur-3xl" />
            <div class="absolute -bottom-16 -left-20 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
            <div class="absolute left-1/2 top-1/3 h-[26rem] w-[26rem] -translate-x-1/2 rounded-full bg-white/[0.06] blur-3xl" />
            <div class="absolute inset-x-0 bottom-0 flex items-end justify-center gap-5 opacity-[0.07]">
              <div class="h-56 w-40 rounded-t-[2.5rem] bg-white" />
              <div class="h-72 w-44 rounded-t-[2.5rem] bg-white" />
              <div class="h-52 w-40 rounded-t-[2.5rem] bg-white" />
            </div>
            <div class="absolute -left-8 top-12 h-36 w-36 rotate-12 rounded-3xl border border-white/10" />
            <div class="absolute right-6 top-24 h-24 w-24 rotate-6 rounded-2xl border border-white/10" />
          </div>

          <div class="relative z-10 mx-auto max-w-3xl text-white">
            <span class="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur">
              <Sparkles class="h-3.5 w-3.5" /> AI-native project management
            </span>
            <h1 class="mx-auto mt-6 max-w-2xl font-display text-[clamp(36px,5.4vw,62px)] font-medium leading-[1.04] tracking-tight">
              Plan smarter, ship faster with AI
            </h1>
            <p class="mx-auto mt-5 max-w-xl text-[15px] leading-relaxed text-white/80 sm:text-lg">
              Flowboard turns a one-line goal into a prioritized backlog and keeps
              your whole team moving in real time — so you plan less and ship more.
            </p>
            <div class="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <RouterLink to="/register">
                <button class="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white px-7 text-sm font-semibold text-brand-700 shadow-(--shadow-soft) transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98]">
                  Start now — it's free <ArrowRight class="h-4 w-4" />
                </button>
              </RouterLink>
              <RouterLink to="/login">
                <button class="inline-flex h-12 items-center justify-center rounded-full border border-white/30 bg-white/10 px-6 text-sm font-semibold text-white backdrop-blur transition-colors hover:bg-white/20">
                  Live demo
                </button>
              </RouterLink>
            </div>
            <p class="mt-5 text-xs text-white/65">Free for small teams · No credit card required</p>
          </div>
        </div>

        <div class="relative z-10 mx-auto -mt-48 max-w-6xl px-2 sm:-mt-52">
          <div class="grid items-end gap-4 sm:grid-cols-12">
            <div class="rounded-3xl border border-line bg-surface p-5 text-left shadow-(--shadow-lift) sm:col-span-3">
              <div class="flex items-center justify-between">
                <span class="text-xs font-semibold uppercase tracking-wide text-muted">This sprint</span>
                <span class="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand-700">On track</span>
              </div>
              <p class="mt-3 font-display text-3xl font-semibold tabular tracking-tight">24</p>
              <p class="text-xs text-faint">tasks in flight</p>
              <div class="mt-4 grid grid-cols-2 gap-2">
                <div class="rounded-xl bg-surface-2 p-2.5">
                  <p class="font-display text-base font-semibold tabular">18</p>
                  <p class="text-[10px] text-muted">Done</p>
                </div>
                <div class="rounded-xl bg-surface-2 p-2.5">
                  <p class="font-display text-base font-semibold tabular">6</p>
                  <p class="text-[10px] text-muted">In progress</p>
                </div>
              </div>
            </div>

            <div class="overflow-hidden rounded-3xl border border-line bg-surface text-left shadow-(--shadow-lift) sm:col-span-6 sm:-translate-y-8">
              <div class="flex items-center gap-2 border-b border-line px-4 py-3">
                <span class="flex gap-1.5">
                  <span class="h-2.5 w-2.5 rounded-full bg-elevated" />
                  <span class="h-2.5 w-2.5 rounded-full bg-elevated" />
                  <span class="h-2.5 w-2.5 rounded-full bg-elevated" />
                </span>
                <span class="ml-2 text-xs font-medium text-muted">Flowboard · Sprint 14</span>
                <span class="ml-auto inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-brand-700">
                  <span class="h-1.5 w-1.5 rounded-full bg-brand-500" /> Live
                </span>
              </div>

              <div class="p-5">
                <div class="flex items-start justify-between">
                  <div>
                    <p class="text-[11px] font-semibold uppercase tracking-[0.14em] text-faint">Sprint velocity</p>
                    <div class="mt-1.5 flex items-baseline gap-2">
                      <span class="font-display text-[28px] font-semibold tabular leading-none tracking-tight">87%</span>
                      <span class="inline-flex items-center gap-0.5 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">
                        <TrendingUp class="h-3 w-3" /> +12%
                      </span>
                    </div>
                  </div>
                  <span class="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-brand-600">
                    <TrendingUp class="h-[18px] w-[18px]" />
                  </span>
                </div>

                <svg viewBox="0 0 480 120" preserveAspectRatio="none" class="mt-4 h-28 w-full">
                  <defs>
                    <linearGradient id="hero-spark" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stop-color="#2f8159" stop-opacity="0.26" />
                      <stop offset="100%" stop-color="#2f8159" stop-opacity="0" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M0,92 C52,82 78,40 120,52 C166,66 188,22 236,36 C284,50 308,18 356,28 C404,38 436,60 480,24"
                    fill="none"
                    stroke="#2f8159"
                    stroke-width="3"
                    stroke-linecap="round"
                  />
                  <path
                    d="M0,92 C52,82 78,40 120,52 C166,66 188,22 236,36 C284,50 308,18 356,28 C404,38 436,60 480,24 L480,120 L0,120 Z"
                    fill="url(#hero-spark)"
                  />
                </svg>

                <div class="mt-4 grid grid-cols-4 gap-2">
                  <div v-for="[name, count, pct] in boardCols" :key="name" class="rounded-xl bg-surface-2 p-2.5">
                    <div class="flex items-center justify-between">
                      <span class="text-[10px] font-medium text-muted">{{ name }}</span>
                    </div>
                    <p class="mt-1 font-display text-lg font-semibold tabular tracking-tight">{{ count }}</p>
                    <div class="mt-1.5 h-1 rounded-full bg-elevated">
                      <div class="h-1 rounded-full bg-brand-500" :style="{ width: `${pct}%` }" />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div class="rounded-3xl border border-line bg-surface p-5 text-left shadow-(--shadow-lift) sm:col-span-3">
              <div class="flex items-center gap-2">
                <span class="brand-gradient grid h-7 w-7 place-items-center rounded-lg text-white">
                  <Sparkles class="h-4 w-4" />
                </span>
                <span class="text-sm font-semibold tracking-tight">AI generated</span>
              </div>
              <div class="mt-3 space-y-2">
                <div
                  v-for="[title, color] in aiTasks"
                  :key="title"
                  class="flex items-center gap-2 rounded-xl border border-line bg-surface-2/60 px-2.5 py-2"
                >
                  <span class="h-1.5 w-1.5 shrink-0 rounded-full" :style="{ backgroundColor: color }" />
                  <span class="flex-1 truncate text-xs font-medium text-ink">{{ title }}</span>
                  <CheckCircle2 class="h-3.5 w-3.5 text-brand-500" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="mx-auto mt-20 max-w-6xl px-2 sm:mt-24">
          <div class="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-end">
            <h2 class="max-w-xl font-display text-[clamp(26px,3.6vw,40px)] font-semibold leading-[1.08] tracking-tight">
              Real results for teams that <span class="text-gradient">ship faster</span>
            </h2>
            <RouterLink to="/register">
              <button class="brand-gradient inline-flex h-11 items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold text-white shadow-(--shadow-brand) transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98]">
                Start free trial <ArrowRight class="h-4 w-4" />
              </button>
            </RouterLink>
          </div>

          <div class="mt-8 grid gap-4 sm:grid-cols-3">
            <div
              v-for="s in stats"
              :key="s.label"
              class="flex items-center gap-4 rounded-3xl border border-line bg-surface p-5 shadow-(--shadow-card) transition-shadow duration-300 hover:shadow-(--shadow-soft)"
            >
              <span class="brand-gradient grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-white shadow-(--shadow-brand)">
                <component :is="s.icon" class="h-[22px] w-[22px]" />
              </span>
              <div>
                <p class="font-display text-2xl font-semibold tabular leading-none tracking-tight">
                  {{ s.value }}
                  <span v-if="s.suffix" class="text-base font-medium text-faint">{{ s.suffix }}</span>
                </p>
                <p class="mt-1.5 text-sm text-muted">{{ s.label }}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section id="features" class="mx-auto max-w-6xl scroll-mt-24 px-6 py-20 sm:py-28">
      <div class="mx-auto max-w-3xl text-center">
        <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-600">Features</p>
        <h2 class="mt-3 font-display text-[clamp(28px,4vw,46px)] font-semibold tracking-tight">
          Everything you need to plan and ship
        </h2>
        <p class="mx-auto mt-4 max-w-2xl text-[15px] leading-relaxed text-muted">
          A focused toolkit that removes busywork so your team can move from idea to done, faster.
        </p>
      </div>

      <div class="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:auto-rows-fr">
        <div class="brand-gradient group relative flex flex-col overflow-hidden rounded-3xl p-8 text-white shadow-(--shadow-lift) sm:col-span-2 lg:row-span-2">
          <div class="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-white/15 blur-3xl" />
          <div class="pointer-events-none absolute -bottom-20 -left-12 h-56 w-56 rounded-full bg-white/10 blur-3xl" />

          <div class="relative flex h-full flex-col">
            <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/70">Built-in AI</p>
            <div class="mt-4 flex items-center gap-3">
              <span class="grid h-12 w-12 place-items-center rounded-2xl bg-white/15 ring-1 ring-inset ring-white/20">
                <component :is="flagship.icon" class="h-[22px] w-[22px] text-white" />
              </span>
              <h3 class="font-display text-2xl font-semibold tracking-tight">{{ flagship.title }}</h3>
            </div>
            <p class="mt-4 max-w-md leading-relaxed text-white/80">{{ flagship.desc }}</p>

            <div class="mt-auto pt-8">
              <div class="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
                <div class="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/10 px-3 py-2">
                  <Sparkles class="h-4 w-4 shrink-0 text-white/80" />
                  <span class="flex-1 truncate text-sm text-white/90">Launch a referral program</span>
                  <span class="shrink-0 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-brand-700">Generate</span>
                </div>
                <div class="mt-3 space-y-2">
                  <div
                    v-for="[title, color] in genTasks"
                    :key="title"
                    class="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.07] px-3 py-2.5"
                  >
                    <span class="h-2 w-2 shrink-0 rounded-full" :style="{ backgroundColor: color }" />
                    <span class="flex-1 truncate text-sm text-white/90">{{ title }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div
          v-for="f in featureCards"
          :key="f.title"
          class="group relative overflow-hidden rounded-3xl border border-line bg-surface p-7 shadow-(--shadow-card) transition-all duration-300 hover:-translate-y-1 hover:border-brand-100 hover:shadow-(--shadow-soft)"
        >
          <div class="pointer-events-none absolute -left-6 -top-6 h-28 w-28 rounded-full bg-brand-500/[0.08] opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100" />
          <div class="relative">
            <div class="mb-5 grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 ring-1 ring-inset ring-brand-100/70">
              <component :is="f.icon" class="h-[22px] w-[22px] text-brand-600" />
            </div>
            <h3 class="font-display text-base font-semibold tracking-tight">{{ f.title }}</h3>
            <p class="mt-2 text-sm leading-relaxed text-muted">{{ f.desc }}</p>
          </div>
        </div>
      </div>
    </section>

    <section id="how-it-works" class="mx-auto max-w-6xl scroll-mt-24 px-6 py-20 sm:py-28">
      <div class="mx-auto max-w-3xl text-center">
        <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-600">How it works</p>
        <h2 class="mt-3 font-display text-[clamp(28px,4vw,46px)] font-semibold tracking-tight">
          From goal to shipped in three steps
        </h2>
      </div>

      <div class="relative mt-14">
        <div class="pointer-events-none absolute inset-x-[16%] top-[3.75rem] hidden h-px bg-gradient-to-r from-transparent via-brand-300/60 to-transparent md:block" />

        <div class="grid gap-5 md:grid-cols-3">
          <div
            v-for="(s, i) in steps"
            :key="s.title"
            class="group relative overflow-hidden rounded-3xl border border-line bg-surface p-7 shadow-(--shadow-card) transition-all duration-300 hover:-translate-y-1 hover:shadow-(--shadow-soft)"
          >
            <span class="pointer-events-none absolute -right-2 -top-4 select-none font-display text-[104px] font-bold leading-none text-brand-50 transition-colors duration-300 group-hover:text-brand-100/70">
              {{ i + 1 }}
            </span>

            <div class="relative">
              <div class="brand-gradient flex h-14 w-14 items-center justify-center rounded-2xl text-white shadow-(--shadow-brand) transition-transform duration-300 group-hover:scale-[1.06]">
                <component :is="s.icon" class="h-6 w-6" />
              </div>
              <p class="mt-5 text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-600">
                Step {{ String(i + 1).padStart(2, '0') }}
              </p>
              <h3 class="mt-1.5 font-display text-lg font-semibold tracking-tight">{{ s.title }}</h3>
              <p class="mt-2 text-sm leading-relaxed text-muted">{{ s.desc }}</p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section id="ai" class="scroll-mt-24">
      <div class="brand-gradient animate-gradient-pan relative overflow-hidden py-20 text-white sm:py-28">
        <div class="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full bg-white/15 blur-3xl" />
        <div class="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-white/10 blur-3xl" />

        <div class="relative mx-auto grid max-w-6xl items-center gap-12 px-6 lg:grid-cols-2">
          <div>
            <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/70">Built-in AI</p>
            <h2 class="mt-3 font-display text-[clamp(26px,3.4vw,40px)] font-semibold leading-[1.08] tracking-tight">
              AI that does the busywork
            </h2>
            <p class="mt-4 max-w-md leading-relaxed text-white/80">
              Stop staring at an empty board. Flowboard's AI plans, breaks down and reports on your work so you can focus on shipping.
            </p>
            <ul class="mt-7 space-y-3.5">
              <li v-for="p in aiPoints" :key="p" class="flex items-center gap-3">
                <span class="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white/15 ring-1 ring-white/15">
                  <Check class="h-3.5 w-3.5" :stroke-width="2.5" />
                </span>
                <span class="text-[15px] text-white/90">{{ p }}</span>
              </li>
            </ul>
            <RouterLink to="/register" class="mt-8 inline-block">
              <button class="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-brand-700 shadow-(--shadow-card) transition-transform duration-200 hover:scale-[1.02] active:scale-[0.97]">
                Try it free <ArrowRight class="h-4 w-4" />
              </button>
            </RouterLink>
          </div>

          <div class="relative">
            <div class="relative rounded-2xl border border-white/15 bg-white/10 p-5 shadow-2xl backdrop-blur-md">
              <div class="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/10 p-2.5">
                <Sparkles class="h-4 w-4 shrink-0 text-white/80" />
                <span class="flex-1 truncate text-sm text-white/90">Build an e-commerce checkout flow</span>
                <span class="shrink-0 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-brand-700">Generate</span>
              </div>
              <p class="mb-2 mt-4 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/55">Generated tasks</p>
              <div class="space-y-2">
                <div
                  v-for="t in mockTasks"
                  :key="t.title"
                  class="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.07] px-3 py-2.5"
                >
                  <span class="h-2 w-2 shrink-0 rounded-full" :style="{ backgroundColor: t.color }" />
                  <span class="flex-1 truncate text-sm text-white/90">{{ t.title }}</span>
                  <span class="shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-white/70">
                    {{ t.tag }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="mx-auto max-w-6xl px-6 py-20 sm:py-28">
      <div class="relative overflow-hidden rounded-[2rem] border border-line bg-surface px-6 py-16 text-center sm:py-20">
        <div
          class="pointer-events-none absolute inset-0"
          style="background: radial-gradient(40rem 22rem at 50% -20%, rgba(47,129,89,0.14), transparent 70%)"
        />
        <div class="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rotate-12 rounded-[2rem] border border-line" />
        <div class="pointer-events-none absolute -bottom-12 -left-8 h-32 w-32 rotate-6 rounded-3xl border border-line" />

        <div class="relative">
          <span class="inline-flex items-center gap-2 rounded-full border border-brand-500/25 bg-brand-50 px-3.5 py-1.5 text-xs font-semibold text-brand-600">
            <Sparkles class="h-3.5 w-3.5" /> Start in seconds
          </span>
          <h2 class="mx-auto mt-6 max-w-2xl font-display text-[clamp(30px,4.5vw,50px)] font-semibold leading-[1.05] tracking-tight">
            Ready to <span class="text-gradient">ship faster?</span>
          </h2>
          <p class="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-muted">
            Join teams turning goals into shipped work with an AI-native Kanban. Free to start.
          </p>
          <div class="mt-9 flex items-center justify-center gap-3">
            <RouterLink to="/register">
              <Button size="lg" class="gap-2">
                Start for free <ArrowRight class="h-4 w-4" />
              </Button>
            </RouterLink>
            <RouterLink to="/login">
              <Button size="lg" variant="outline">
                Live demo
              </Button>
            </RouterLink>
          </div>

          <div class="mt-8 flex items-center justify-center gap-3">
            <div class="flex -space-x-2.5">
              <span
                v-for="initials in avatars"
                :key="initials"
                class="brand-gradient grid h-8 w-8 place-items-center rounded-full text-[11px] font-semibold text-white ring-2 ring-surface"
              >
                {{ initials }}
              </span>
            </div>
            <p class="text-sm text-muted">
              Loved by <span class="font-semibold text-ink">2,500+</span> teams
            </p>
          </div>
        </div>
      </div>
    </section>

    <footer class="border-t">
      <div class="mx-auto max-w-6xl px-6 py-14">
        <div class="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div class="lg:col-span-2">
            <RouterLink to="/" class="flex items-center gap-2.5 font-semibold">
              <span class="brand-gradient flex h-9 w-9 items-center justify-center rounded-xl shadow-(--shadow-brand)">
                <Zap class="h-4.5 w-4.5 fill-white text-white" />
              </span>
              <span class="font-display text-lg font-bold tracking-tight">Flowboard</span>
            </RouterLink>
            <p class="mt-4 max-w-xs text-sm leading-relaxed text-muted">
              The AI-native Kanban that turns goals into shipped work — planning less so your team ships more.
            </p>
          </div>

          <div v-for="col in footerColumns" :key="col.heading">
            <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-faint">{{ col.heading }}</p>
            <ul class="mt-4 space-y-2.5">
              <li v-for="[label, href] in col.links" :key="label">
                <RouterLink v-if="isRoute(href)" :to="href" class="text-sm text-muted transition-colors hover:text-ink">
                  {{ label }}
                </RouterLink>
                <a v-else :href="href" class="text-sm text-muted transition-colors hover:text-ink">
                  {{ label }}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div class="mt-12 flex flex-col items-center justify-between gap-3 border-t pt-6 text-sm text-muted sm:flex-row">
          <span>© {{ currentYear }} Flowboard. All rights reserved.</span>
          <a href="#" class="flex items-center gap-1.5 transition-colors hover:text-ink">
            <Layers class="h-4 w-4" /> Built with the PERN stack
          </a>
        </div>
      </div>
    </footer>
  </div>
</template>
