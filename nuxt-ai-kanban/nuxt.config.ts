import tailwindcss from '@tailwindcss/vite'

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  css: ['vue-sonner/style.css', '~/assets/css/main.css'],
  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      title: 'Flowboard',
      meta: [
        { name: 'description', content: 'AI-powered Kanban planning and task management built with Nuxt.' },
      ],
    },
  },
  runtimeConfig: {
    databaseUrl: process.env.DATABASE_URL || '',
    jwtSecret: process.env.JWT_SECRET || '',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
    cookieName: process.env.COOKIE_NAME || 'kanban_token',
    nodeEnv: process.env.NODE_ENV || 'development',
    cookieSecure: process.env.COOKIE_SECURE || '',
    cookieSameSite: process.env.COOKIE_SAME_SITE || 'lax',
    cookieDomain: process.env.COOKIE_DOMAIN || '',
    aiProvider: process.env.AI_PROVIDER || 'gemini',
    geminiApiKey: process.env.GEMINI_API_KEY || '',
    geminiModel: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
    zaiApiKey: process.env.ZAI_API_KEY || '',
    zaiModel: process.env.ZAI_MODEL || 'glm-4.5',
    zaiBaseUrl: process.env.ZAI_BASE_URL || 'https://api.z.ai/api/paas/v4',
    zaiThinkingType: process.env.ZAI_THINKING_TYPE || 'disabled',
    zaiTemperature: process.env.ZAI_TEMPERATURE || '0.6',
    zaiMaxTokens: process.env.ZAI_MAX_TOKENS || '4096',
    realtimePort: process.env.REALTIME_PORT || '3001',
    public: {
      realtimeUrl: process.env.NUXT_PUBLIC_REALTIME_URL || '',
    },
  },
  vite: {
    plugins: [tailwindcss()],
  },
})
