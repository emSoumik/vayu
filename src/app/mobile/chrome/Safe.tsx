/** Error boundary with user-friendly recovery UI; technical error text is shown in DEV only. */
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { COLORS } from '../theme';

export class Safe extends Component<
  { name: string; children: ReactNode },
  { error: Error | null }
> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[Safe:' + this.props.name + ']', error, info.componentStack);
  }
  private retry = () => {
    this.setState({ error: null });
  };
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div
        role="alert"
        style={{
          margin: 20,
          padding: 20,
          borderRadius: 20,
          background: 'rgba(255,255,255,0.96)',
          color: COLORS.ink,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          gap: 10,
          boxShadow: '0 8px 24px -12px rgba(16,22,43,0.18)',
        }}
      >
        <div style={{ fontSize: 17, fontWeight: 600, lineHeight: 1.3 }}>
          Something went wrong
        </div>
        <p
          style={{
            margin: 0,
            fontSize: 14,
            lineHeight: 1.45,
            color: COLORS.ink2,
          }}
        >
          This view couldn&apos;t load right now. Try again to reload it.
        </p>
        {import.meta.env.DEV && (
          <pre
            style={{
              margin: 0,
              width: '100%',
              overflowX: 'auto',
              font: '12px/1.4 ui-monospace, monospace',
              color: '#8a1c1c',
              whiteSpace: 'pre-wrap',
            }}
          >
            {this.props.name}: {String(this.state.error.message).slice(0, 400)}
          </pre>
        )}
        <button
          type="button"
          className="app-focus"
          onClick={this.retry}
          style={{
            marginTop: 4,
            minHeight: 44,
            padding: '0 20px',
            borderRadius: 999,
            border: 'none',
            background: COLORS.ink,
            color: COLORS.white,
            fontSize: 15,
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Try again
        </button>
      </div>
    );
  }
}
