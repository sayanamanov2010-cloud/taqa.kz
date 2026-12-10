import { Component, type ErrorInfo as ReactErrorInfo, type ReactNode } from 'react';
import { describeError, type ErrorInfo } from '@/lib/errors';
import { ErrorAlert } from '@/components/ErrorAlert';

type State = { error: ErrorInfo | null };

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(err: unknown): State {
    return { error: describeError(err, 'render') };
  }

  componentDidCatch(err: unknown, info: ReactErrorInfo) {
    console.error('Unhandled render error:', err, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6">
        <h1 className="text-xl font-bold">Ошибка приложения</h1>
        <ErrorAlert error={this.state.error} className="w-full max-w-md" />
        <button className="btn-ghost" onClick={() => window.location.reload()}>
          Перезагрузить
        </button>
      </div>
    );
  }
}
