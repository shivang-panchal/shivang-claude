import { createContext, useEffect, useState, type ReactNode } from 'react'

interface ThemeContextValue {
  isDark: boolean
  toggle: () => void
}

// Context object is exported alongside the Provider — disable react-refresh rule for this file
// eslint-disable-next-line react-refresh/only-export-components
export const ThemeContext = createContext<ThemeContextValue | null>(null)

const DARK_MQ = '(prefers-color-scheme: dark)'

export function ThemeProvider({ children }: { children: ReactNode }) {
  // Read matchMedia fresh on each mount so tests can override window.matchMedia
  const [isDark, setIsDark] = useState<boolean>(() => window.matchMedia(DARK_MQ).matches)
  // Tracks whether the user has manually overridden the OS preference this session
  const [userOverride, setUserOverride] = useState<boolean>(false)

  // Listen for OS-level changes; only apply them when the user hasn't overridden
  useEffect(() => {
    const mq = window.matchMedia(DARK_MQ)
    const handler = (e: MediaQueryListEvent) => {
      if (!userOverride) {
        setIsDark(e.matches)
      }
    }
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [userOverride])

  // Apply or remove the .dark class on <html> whenever isDark changes
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark)
  }, [isDark])

  const toggle = () => {
    setUserOverride(true)
    setIsDark((prev) => !prev)
  }

  return <ThemeContext.Provider value={{ isDark, toggle }}>{children}</ThemeContext.Provider>
}
