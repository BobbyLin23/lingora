// https://nuxt.com/docs/api/configuration/nuxt-config
import tailwindcss from '@tailwindcss/vite'

const themeBootScript = `(function(){try{var s=localStorage.getItem('lingora-theme');var t=(s==='light'||s==='dark')?s:(window.matchMedia&&window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark');document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t;var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',t==='dark'?'#0b1416':'#f9fdf6');}catch(e){document.documentElement.dataset.theme='dark';}})();`

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  ssr: false,
  typescript: {
    strict: true,
  },
  css: ['~/assets/css/tokens.css', '~/assets/css/main.css'],
  vite: {
    plugins: [tailwindcss()],
  },
  app: {
    head: {
      htmlAttrs: { lang: 'en', 'data-theme': 'dark' },
      title: 'Lingora',
      meta: [
        {
          name: 'description',
          content:
            'Lingora turns material you already read into English you can use without prompting.',
        },
        { name: 'color-scheme', content: 'dark light' },
        { name: 'theme-color', content: '#0b1416' },
      ],
      link: [{ rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
      script: [
        {
          key: 'lingora-theme-boot',
          tagPriority: 'critical',
          innerHTML: themeBootScript,
        },
      ],
    },
  },
})
