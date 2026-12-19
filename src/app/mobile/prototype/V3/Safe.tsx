/** PROTOTYPE: error boundary so one broken prototype file cannot take the whole screen down while several people edit in parallel. */
import { Component, type ErrorInfo, type ReactNode } from 'react';

export class Safe extends Component<{ name: string; children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[Safe:' + this.props.name + ']', error, info.componentStack);
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div role="alert" style={{ margin: 20, padding: 16, borderRadius: 16, background: 'rgba(255,255,255,0.9)', font: '12px/1.4 ui-monospace, monospace', color: '#8a1c1c', whiteSpace: 'pre-wrap' }}>
        {this.props.name} failed to render:{'\n'}{String(this.state.error.message).slice(0, 400)}
      </div>
    );
  }
}
