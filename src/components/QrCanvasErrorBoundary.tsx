import { Component } from 'react';

import { AlertTriangle } from 'lucide-react';

import type { ReactNode } from 'react';

interface QrCanvasErrorBoundaryProps {
  resetKey: string;
  fallbackMessage: string;
  children: ReactNode;
}

interface QrCanvasErrorBoundaryState {
  hasError: boolean;
}

export class QrCanvasErrorBoundary extends Component<
  QrCanvasErrorBoundaryProps,
  QrCanvasErrorBoundaryState
> {
  public state: QrCanvasErrorBoundaryState = {
    hasError: false,
  };

  public static getDerivedStateFromError(): QrCanvasErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidUpdate(prevProps: QrCanvasErrorBoundaryProps): void {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="flex min-h-60 w-full max-w-xs flex-col items-center justify-center gap-3 rounded-2xl border border-red-500/30 bg-red-500/5 p-6 text-center text-sm text-red-700 dark:text-red-300"
        >
          <AlertTriangle className="h-6 w-6 shrink-0" aria-hidden="true" />
          <span>{this.props.fallbackMessage}</span>
        </div>
      );
    }

    return this.props.children;
  }
}
