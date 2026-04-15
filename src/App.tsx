import { ThemeToggle } from './components/ThemeToggle'
import { useTheme } from './hooks/useTheme'

function App() {
  const { isDark } = useTheme()

  return (
    <div
      className="min-h-screen"
      style={{ backgroundColor: 'var(--color-bg)', color: 'var(--color-text)' }}
    >
      {/* Header */}
      <header
        className="flex items-center justify-between px-6 py-4 border-b"
        style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
      >
        <span className="text-lg font-semibold">Theme Switcher Demo</span>
        <ThemeToggle />
      </header>

      {/* Main content */}
      <main className="max-w-2xl mx-auto px-6 py-12 flex flex-col gap-8">
        {/* Status badge */}
        <div className="flex items-center gap-2">
          <span
            className="px-3 py-1 rounded-full text-sm font-medium text-white"
            style={{ backgroundColor: 'var(--color-primary)' }}
          >
            {isDark ? 'Dark mode' : 'Light mode'}
          </span>
          <span className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
            {isDark ? 'Manual override active' : 'Following system preference'}
          </span>
        </div>

        {/* Explanation card */}
        <div
          className="rounded-2xl p-6 border"
          style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
        >
          <h2 className="text-xl font-semibold mb-2">How it works</h2>
          <p className="leading-relaxed mb-4" style={{ color: 'var(--color-text-muted)' }}>
            On load the theme is read from your OS{' '}
            <code style={{ color: 'var(--color-primary)' }}>prefers-color-scheme</code> preference.
            The page reacts to OS changes in real time — until you click the toggle above, which
            locks it for the rest of the session.
          </p>
          <button
            className="px-4 py-2 rounded-lg text-sm font-medium text-white cursor-pointer transition-opacity hover:opacity-80"
            style={{ backgroundColor: 'var(--color-primary)' }}
          >
            Primary button
          </button>
        </div>

        {/* Color palette */}
        <div>
          <h3
            className="text-sm font-medium mb-3 uppercase tracking-wider"
            style={{ color: 'var(--color-text-muted)' }}
          >
            CSS custom properties
          </h3>
          <div className="grid grid-cols-2 gap-3">
            {[
              ['--color-bg', 'Background'],
              ['--color-surface', 'Surface'],
              ['--color-text', 'Text'],
              ['--color-primary', 'Primary'],
            ].map(([token, label]) => (
              <div
                key={token}
                className="flex items-center gap-3 rounded-xl p-3 border"
                style={{
                  backgroundColor: 'var(--color-surface)',
                  borderColor: 'var(--color-border)',
                }}
              >
                <div
                  className="w-8 h-8 rounded-lg shrink-0 border"
                  style={{ backgroundColor: `var(${token})`, borderColor: 'var(--color-border)' }}
                />
                <div>
                  <p className="text-xs font-mono" style={{ color: 'var(--color-primary)' }}>
                    {token}
                  </p>
                  <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
                    {label}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}

export default App
