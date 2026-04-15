import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ThemeProvider } from '../context/ThemeContext'
import { ThemeToggle } from './ThemeToggle'

function renderWithProvider() {
  return render(
    <ThemeProvider>
      <ThemeToggle />
    </ThemeProvider>
  )
}

describe('ThemeToggle', () => {
  it('renders a button with an accessible label', () => {
    renderWithProvider()
    expect(screen.getByRole('button', { name: /switch to dark mode/i })).toBeInTheDocument()
  })

  it('shows moon icon in light mode', () => {
    renderWithProvider()
    // In light mode the button label says "Switch to dark mode"
    expect(screen.getByLabelText(/switch to dark mode/i)).toBeInTheDocument()
  })

  it('shows sun icon after switching to dark mode', async () => {
    const user = userEvent.setup()
    renderWithProvider()
    await user.click(screen.getByRole('button'))
    expect(screen.getByLabelText(/switch to light mode/i)).toBeInTheDocument()
  })

  it('toggles theme on each click', async () => {
    const user = userEvent.setup()
    renderWithProvider()
    const btn = screen.getByRole('button')

    // light → dark
    await user.click(btn)
    expect(document.documentElement.classList.contains('dark')).toBe(true)

    // dark → light
    await user.click(btn)
    expect(document.documentElement.classList.contains('dark')).toBe(false)
  })
})
