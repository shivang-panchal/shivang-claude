import { describe, it, expect } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useTheme } from './useTheme'

describe('useTheme', () => {
  it('throws a descriptive error when used outside ThemeProvider', () => {
    // Suppress the expected console.error from React during this test
    expect(() => renderHook(() => useTheme())).toThrowError(
      'useTheme must be used within a ThemeProvider'
    )
  })
})
