import { readonly, ref } from 'vue'

const message = ref('')
let timer: ReturnType<typeof setTimeout> | undefined

export function announce(text: string) {
  if (typeof window === 'undefined') return
  if (timer) clearTimeout(timer)
  message.value = ''
  timer = setTimeout(() => {
    message.value = text
  }, 30)
}

export function useLiveAnnouncer() {
  return {
    message: readonly(message),
    announce,
  }
}
