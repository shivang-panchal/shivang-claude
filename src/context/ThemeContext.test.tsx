import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ThemeProvider, ThemeContext } from './ThemeContext'
import { useContext } from 'react'

// ── Helpers ───────────────────────────────────────────────────────

/** Mock window.matchMedia with a given `matches` value */
function mockMatchMedia(matches: boolean) {
  window.matchMedia = vi.fn().mockReturnValue({
    matches,
    media: '(prefers-color-scheme: dark)',
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })
}

/** Helper component that exposes context values to assertions */
function ThemeConsumer() {
  const ctx = useContext(ThemeContext)
  return (
    <div>
      <span data-testid="mode">{ctx?.isDark ? 'dark' : 'light'}</span>
      <button onClick={ctx?.toggle}>toggle</button>
    </div>
  )
}

// ── Tests ─────────────────────────────────────────────────────────

describe('ThemeProvider', () => {
  beforeEach(() => {
    // Reset to light preference and clean the <html> class before every test
    mockMatchMedia(false)
    document.documentElement.classList.remove('dark')
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('defaults to light mode when system preference is light', () => {
    render(
      <ThemeProvider>
        <ThemeConsumer />
      </ThemeProvider>
    )
    expect(screen.getByTestId('mode').textContent).toBe('light')
  })

  it('defaults to dark mode when system preference is dark', () => {
    mockMatchMedia(true)
    render(
      <ThemeProvider>
        <ThemeConsumer />
      </ThemeProvider>
    )
    expect(screen.getByTestId('mode').textContent).toBe('dark')
  })

  it('toggles from light to dark when toggle() is called', async () => {
    const user = userEvent.setup()
    render(
      <ThemeProvider>
        <ThemeConsumer />
      </ThemeProvider>
    )
    expect(screen.getByTestId('mode').textContent).toBe('light')
    await user.click(screen.getByRole('button', { name: 'toggle' }))
    expect(screen.getByTestId('mode').textContent).toBe('dark')
  })

  it('adds .dark class to <html> when toggled to dark', async () => {
    const user = userEvent.setup()
    render(
      <ThemeProvider>
        <ThemeConsumer />
      </ThemeProvider>
    )
    await user.click(screen.getByRole('button', { name: 'toggle' }))
    expect(document.documentElement.classList.contains('dark')).toBe(true)
  })

  it('removes .dark class from <html> when toggled back to light', async () => {
    const user = userEvent.setup()
    render(
      <ThemeProvider>
        <ThemeConsumer />
      </ThemeProvider>
    )
    await user.click(screen.getByRole('button', { name: 'toggle' }))
    await user.click(screen.getByRole('button', { name: 'toggle' }))
    expect(document.documentElement.classList.contains('dark')).toBe(false)
  })

  it('stops following system changes after user manually toggles', async () => {
    const listeners: ((e: Partial<MediaQueryListEvent>) => void)[] = []
    window.matchMedia = vi.fn().mockReturnValue({
      matches: false,
      media: '(prefers-color-scheme: dark)',
      addEventListener: (_: string, cb: (e: Partial<MediaQueryListEvent>) => void) =>
        listeners.push(cb),
      removeEventListener: (_: string, cb: (e: Partial<MediaQueryListEvent>) => void) => {
        const idx = listeners.indexOf(cb)
        if (idx > -1) listeners.splice(idx, 1)
      },
      dispatchEvent: vi.fn(),
    })

    const user = userEvent.setup()
    render(
      <ThemeProvider>
        <ThemeConsumer />
      </ThemeProvider>
    )

    // User manually overrides to dark
    await user.click(screen.getByRole('button', { name: 'toggle' }))
    expect(screen.getByTestId('mode').textContent).toBe('dark')

    // OS switches back to light — should be ignored because user overrode
    act(() => listeners.forEach((cb) => cb({ matches: false })))
    expect(screen.getByTestId('mode').textContent).toBe('dark')
  })

  it('updates theme automatically when OS changes and user has NOT overridden', () => {
    const listeners: ((e: Partial<MediaQueryListEvent>) => void)[] = []
    window.matchMedia = vi.fn().mockReturnValue({
      matches: false, // start: light
      media: '(prefers-color-scheme: dark)',
      addEventListener: (_: string, cb: (e: Partial<MediaQueryListEvent>) => void) =>
        listeners.push(cb),
      removeEventListener: (_: string, cb: (e: Partial<MediaQueryListEvent>) => void) => {
        const idx = listeners.indexOf(cb)
        if (idx > -1) listeners.splice(idx, 1)
      },
      dispatchEvent: vi.fn(),
    })

    render(
      <ThemeProvider>
        <ThemeConsumer />
      </ThemeProvider>
    )
    expect(screen.getByTestId('mode').textContent).toBe('light')

    // OS switches to dark — no manual override, so it should apply
    act(() => listeners.forEach((cb) => cb({ matches: true })))
    expect(screen.getByTestId('mode').textContent).toBe('dark')
  })
})
