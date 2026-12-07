export type ThemeMode = 'light' | 'dark'

const THEME_STORAGE_KEY = 'jsa_theme'

export function useTheme() {
  const isDark = useState<boolean>('jsa-is-dark', () => false)

  const applyTheme = (dark: boolean, persist = true) => {
    isDark.value = dark
    if (import.meta.client) {
      document.documentElement.classList.toggle('dark', dark)
      if (persist) {
        try {
          localStorage.setItem(THEME_STORAGE_KEY, dark ? 'dark' : 'light')
        }
        catch {
          // Ignore storage quota / privacy mode errors
        }
      }
    }
  }

  const initTheme = () => {
    if (!import.meta.client) return
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY)
      if (saved === 'dark' || saved === 'light') {
        applyTheme(saved === 'dark', false)
        return
      }
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
      applyTheme(prefersDark, false)
    }
    catch {
      applyTheme(false, false)
    }
  }

  const toggleTheme = () => {
    applyTheme(!isDark.value, true)
  }

  const setTheme = (mode: ThemeMode) => {
    applyTheme(mode === 'dark', true)
  }

  return {
    isDark: readonly(isDark),
    initTheme,
    toggleTheme,
    setTheme,
  }
}
