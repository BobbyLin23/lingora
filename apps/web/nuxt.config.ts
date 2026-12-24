// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  ssr: false,
  typescript: {
    strict: true,
  },
  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      title: 'Lingora',
      meta: [
        {
          name: 'description',
          content:
            'Lingora turns material you already read into English you can use without prompting.',
        },
        { name: 'theme-color', media: '(prefers-color-scheme: dark)', content: '#0b1416' },
        { name: 'theme-color', media: '(prefers-color-scheme: light)', content: '#f9fdf6' },
      ],
      link: [{ rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
    },
  },
})
