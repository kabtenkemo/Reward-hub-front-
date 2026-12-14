import { useEffect, useCallback } from 'react'

/**
 * Global keyboard shortcuts manager
 * Supports: Enter (open profile), Escape (close modals), Arrow keys (navigation)
 */
export function useKeyboardShortcuts(shortcuts = [], deps = []) {
  const handler = useCallback((event) => {
    // Don't trigger shortcuts when typing in inputs
    const target = event.target
    const isInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable
    if (isInput && event.key !== 'Escape') return

    for (const shortcut of shortcuts) {
      const { key, ctrl, shift, alt, meta, action, preventDefault = true } = shortcut
      const keyMatch = event.key.toLowerCase() === key.toLowerCase()
      const ctrlMatch = !!ctrl === (event.ctrlKey || event.metaKey)
      const shiftMatch = !!shift === event.shiftKey
      const altMatch = !!alt === event.altKey
      const metaMatch = !!meta === event.metaKey

      if (keyMatch && ctrlMatch && shiftMatch && altMatch && metaMatch) {
        if (preventDefault) event.preventDefault()
        action(event)
        break
      }
    }
  }, [shortcuts])

  useEffect(() => {
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [handler, ...deps])
}

/**
 * Predefined shortcuts for common actions
 */
export const SHORTCUTS = {
  OPEN_PROFILE: (onOpen) => ({ key: 'Enter', action: onOpen, description: 'Open student profile' }),
  CLOSE_MODAL: (onClose) => ({ key: 'Escape', action: onClose, description: 'Close modal/dropdown' }),
  NAV_NEXT: (onNext) => ({ key: 'ArrowRight', action: onNext, description: 'Next item/page' }),
  NAV_PREV: (onPrev) => ({ key: 'ArrowLeft', action: onPrev, description: 'Previous item/page' }),
  NAV_UP: (onUp) => ({ key: 'ArrowUp', action: onUp, description: 'Navigate up' }),
  NAV_DOWN: (onDown) => ({ key: 'ArrowDown', action: onDown, description: 'Navigate down' }),
  REFRESH: (onRefresh) => ({ key: 'r', ctrl: true, action: onRefresh, description: 'Refresh data' }),
  SEARCH: (onSearch) => ({ key: 'k', ctrl: true, action: onSearch, description: 'Focus search' }),
  HELP: (onHelp) => ({ key: '?', shift: true, action: onHelp, description: 'Show shortcuts help' }),
}

/**
 * Hook for student row navigation with Enter/Escape
 */
export function useStudentRowNavigation({ onOpen, onClose, enabled = true }) {
  useKeyboardShortcuts(
    enabled
      ? [
          SHORTCUTS.OPEN_PROFILE(onOpen),
          SHORTCUTS.CLOSE_MODAL(onClose),
        ]
      : [],
    [onOpen, onClose, enabled]
  )
}

/**
 * Hook for pagination navigation
 */
export function usePaginationNavigation({ onNext, onPrev, onFirst, onLast, enabled = true }) {
  useKeyboardShortcuts(
    enabled
      ? [
          SHORTCUTS.NAV_NEXT(onNext),
          SHORTCUTS.NAV_PREV(onPrev),
          { key: 'Home', action: onFirst, description: 'First page' },
          { key: 'End', action: onLast, description: 'Last page' },
        ]
      : [],
    [onNext, onPrev, onFirst, onLast, enabled]
  )
}

/**
 * Hook for global app shortcuts
 */
export function useGlobalShortcuts({ onRefresh, onSearch, onHelp, enabled = true }) {
  useKeyboardShortcuts(
    enabled
      ? [
          SHORTCUTS.REFRESH(onRefresh),
          SHORTCUTS.SEARCH(onSearch),
          SHORTCUTS.HELP(onHelp),
        ]
      : [],
    [onRefresh, onSearch, onHelp, enabled]
  )
}

/**
 * Context menu for showing available shortcuts (can be used in a help modal)
 */
export function getShortcutHelp() {
  return [
    { category: 'Navigation', shortcuts: ['↑/↓ Navigate rows', '←/→ Navigate pages', 'Home/End First/Last page'] },
    { category: 'Actions', shortcuts: ['Enter Open profile', 'Escape Close modal', 'Ctrl+R Refresh', 'Ctrl+K Search', 'Shift+? Help'] },
  ]
}