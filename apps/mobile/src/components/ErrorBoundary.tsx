import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { ErrorFallback } from '@/features/shared/ErrorFallback';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

/** Catches render errors anywhere in the app and shows a themed "Try again" screen. */
export class ErrorBoundary extends Component<Props, State> {
  public state: State = { error: null };

  public static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, errorInfo);
  }

  private handleRetry = () => {
    this.setState({ error: null });
  };

  public render() {
    if (this.state.error) return <ErrorFallback error={this.state.error} onRetry={this.handleRetry} />;
    return this.props.children;
  }
}
