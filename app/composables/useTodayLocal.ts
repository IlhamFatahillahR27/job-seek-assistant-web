import { onBeforeUnmount, onMounted, ref } from 'vue'
import { getLocalDateString } from '~/utils/applicationMerge'

/**
 * Reactive local date string (`YYYY-MM-DD`) that automatically refreshes
 * when the tab regains visibility or crosses local midnight.
 */
export function useTodayLocal() {
  const todayLocal = ref(getLocalDateString())
  let timer: ReturnType<typeof setInterval> | null = null

  const refresh = () => {
    const next = getLocalDateString()
    if (next !== todayLocal.value) {
      todayLocal.value = next
    }
  }

  const handleVisibility = () => {
    if (document.visibilityState === 'visible') {
      refresh()
    }
  }

  onMounted(() => {
    refresh()
    document.addEventListener('visibilitychange', handleVisibility)
    timer = setInterval(refresh, 60_000)
  })

  onBeforeUnmount(() => {
    document.removeEventListener('visibilitychange', handleVisibility)
    if (timer !== null) {
      clearInterval(timer)
      timer = null
    }
  })

  return todayLocal
}
