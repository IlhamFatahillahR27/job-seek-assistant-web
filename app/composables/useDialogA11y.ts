import { nextTick, onBeforeUnmount, watch, type Ref } from 'vue'

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ')

let activeScrollLocks = 0
let previousBodyOverflow = ''

function lockBodyScroll() {
  if (!import.meta.client) return
  if (activeScrollLocks === 0) {
    previousBodyOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
  }
  activeScrollLocks += 1
}

function unlockBodyScroll() {
  if (!import.meta.client) return
  activeScrollLocks = Math.max(0, activeScrollLocks - 1)
  if (activeScrollLocks === 0) {
    document.body.style.overflow = previousBodyOverflow
  }
}

/**
 * Provides accessible focus trapping (Tab / Shift+Tab cycling + focus restoration)
 * and reference-counted body scroll locking for modal dialogs, drawers, lightboxes, and tours.
 */
export function useDialogA11y(
  isOpen: Ref<boolean>,
  containerRef: Ref<HTMLElement | null>,
  options: { lockScroll?: boolean } = {},
) {
  const shouldLockScroll = options.lockScroll ?? true
  let previouslyFocused: HTMLElement | null = null
  let isCurrentlyLocked = false

  const getFocusable = (): HTMLElement[] => {
    const root = containerRef.value
    if (!root) return []
    return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
      el => el.offsetParent !== null || el === document.activeElement,
    )
  }

  const handleTrapKeydown = (event: KeyboardEvent) => {
    if (!isOpen.value || event.key !== 'Tab') return
    const root = containerRef.value
    if (!root) return

    const focusables = getFocusable()
    if (focusables.length === 0) {
      event.preventDefault()
      return
    }

    const first = focusables[0]!
    const last = focusables[focusables.length - 1]!
    const active = document.activeElement as HTMLElement | null

    if (event.shiftKey) {
      if (!active || !root.contains(active) || active === first) {
        event.preventDefault()
        last.focus()
      }
    }
    else if (!active || !root.contains(active) || active === last) {
      event.preventDefault()
      first.focus()
    }
  }

  const activate = async () => {
    if (!import.meta.client) return
    previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null
    if (shouldLockScroll && !isCurrentlyLocked) {
      lockBodyScroll()
      isCurrentlyLocked = true
    }
    window.addEventListener('keydown', handleTrapKeydown)
    await nextTick()
    const focusables = getFocusable()
    if (focusables[0]) {
      focusables[0].focus()
    }
    else {
      containerRef.value?.focus()
    }
  }

  const deactivate = () => {
    if (!import.meta.client) return
    window.removeEventListener('keydown', handleTrapKeydown)
    if (isCurrentlyLocked) {
      unlockBodyScroll()
      isCurrentlyLocked = false
    }
    if (previouslyFocused && previouslyFocused.isConnected) {
      previouslyFocused.focus()
    }
    previouslyFocused = null
  }

  watch(
    isOpen,
    (open) => {
      if (open) {
        void activate()
      }
      else {
        deactivate()
      }
    },
    { immediate: true },
  )

  onBeforeUnmount(() => {
    deactivate()
  })
}
