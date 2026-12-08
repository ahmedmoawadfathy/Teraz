import { Component, type ErrorInfo, type ReactNode } from 'react';
import { StateMessage } from './StateMessage';

type Props = { children: ReactNode; fallback?: (reset: () => void) => ReactNode; context?: string };
type State = { hasError: boolean };

/**
 * Catches render errors in the screens below it so one broken screen (or a native map
 * that fails to load) shows a friendly message instead of crashing the whole app.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.warn(`[Teraz] ${this.props.context ?? 'render'} error:`, error.message, info.componentStack);
  }

  reset = () => this.setState({ hasError: false });

  render() {
    if (!this.state.hasError) return this.props.children;
    if (this.props.fallback) return this.props.fallback(this.reset);
    return (
      <StateMessage
        type="error"
        title="Something went wrong"
        message="This part of the app hit an unexpected problem. Your data is safe."
        actionLabel="Try again"
        onAction={this.reset}
      />
    );
  }
}
