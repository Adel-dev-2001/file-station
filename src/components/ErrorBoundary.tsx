import { Component } from 'react';

import { AlertOctagon, Home, RotateCcw } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import i18n from '@/i18n';

import type { ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught application error:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.href = import.meta.env.BASE_URL;
  };

  private handleReload = () => {
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <main
          role="alert"
          className="flex min-h-screen items-center justify-center bg-gray-50 p-4 text-gray-900 dark:bg-page dark:text-white"
        >
          <div className="w-full max-w-md space-y-6 rounded-3xl border border-gray-200 bg-white p-8 text-center shadow-xl dark:border-white/10 dark:bg-surface">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-red-500/10 text-red-500">
              <AlertOctagon className="h-8 w-8" aria-hidden="true" />
            </div>

            <div className="space-y-2">
              <h1 className="text-2xl font-bold tracking-tight">
                {i18n.t('errorBoundary.title')}
              </h1>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {i18n.t('errorBoundary.desc')}
              </p>
            </div>

            {import.meta.env.DEV && this.state.error?.message && (
              <div className="truncate rounded-xl bg-gray-100 p-3 text-start font-mono text-xs text-red-600 dark:bg-white/5 dark:text-red-400">
                {this.state.error.message}
              </div>
            )}

            <div className="flex flex-col gap-3 sm:flex-row">
              <Button
                onClick={this.handleReload}
                size="lg"
                className="flex-1 gap-2 rounded-xl px-4"
              >
                <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
                {i18n.t('errorBoundary.reload')}
              </Button>
              <Button
                onClick={this.handleReset}
                variant="outline"
                size="lg"
                className="flex-1 gap-2 rounded-xl px-4"
              >
                <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
                {i18n.t('errorBoundary.home')}
              </Button>
            </div>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
