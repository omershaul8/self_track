import { Component, type ReactNode } from 'react'

/** Shows a recoverable screen instead of a blank page if rendering ever throws. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(e: unknown) { console.error(e) }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main>
        <h1>Something went wrong</h1>
        <p className="muted">Your data is safe on this phone.</p>
        <button className="primary wide" onClick={() => location.reload()}>Reload</button>
      </main>
    )
  }
}
