import { createContext, useEffect, useState, type ReactNode } from 'react'

interface ThemeContextValue {
  isDark: boolean
  toggle: () => void
}

export const ThemeContext = createContext<ThemeContextValue | null>(null)

// Singleton media query — evaluated once at module load time
const systemDarkMQ = window.matchMedia('(prefers-color-scheme: dark)')

export function ThemeProvider({ children }: { children: ReactNode }) {
  // Initialise from the OS preference
  const [isDark, setIsDark] = useState<boolean>(systemDarkMQ.matches)
  // Tracks whether the user has manually overridden the OS preference this session
  const [userOverride, setUserOverride] = useState<boolean>(false)

  // Listen for OS-level changes; only apply them when the user hasn't overridden
  useEffect(() => {
    const handler = (e: MediaQueryListEvent) => {
      if (!userOverride) {
        setIsDark(e.matches)
      }
    }
    systemDarkMQ.addEventListener('change', handler)
    return () => systemDarkMQ.removeEventListener('change', handler)
  }, [userOverride])

  // Apply or remove the .dark class on <html> whenever isDark changes
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark)
  }, [isDark])

  const toggle = () => {
    setUserOverride(true)
    setIsDark((prev) => !prev)
  }

  return (
    <ThemeContext.Provider value={{ isDark, toggle }}>
      {children}
    </ThemeContext.Provider>
  )
}
