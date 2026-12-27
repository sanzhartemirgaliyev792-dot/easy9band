import { Component, type ErrorInfo, type ReactNode } from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Произошла непредвиденная ошибка интерфейса.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[easy9band] Uncaught render error:', error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F4EE] dark:bg-[#141311] text-[#1F1B16] dark:text-[#EFE9DE] p-6">
        <div className="max-w-md w-full rounded-xl border border-[#1F1B16]/15 dark:border-[#EFE9DE]/15 bg-[#FDFBF7] dark:bg-[#1C1A18] p-6 space-y-4 shadow-sm">
          <p className="font-mono text-xs uppercase tracking-wider text-[#8F1D22] dark:text-[#DF6C70]">
            easy9band · Восстановление
          </p>
          <h1 className="text-xl font-semibold">Не удалось открыть раздел</h1>
          <p className="text-sm text-[#584F45] dark:text-[#ADA69B] leading-relaxed">
            Страница столкнулась с ошибкой отображения (иногда это бывает после обновления сайта). Попробуйте перезагрузить страницу.
          </p>
          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-lg bg-[#1F1B16] dark:bg-[#EFE9DE] px-4 py-2 text-sm font-medium text-[#FDFBF7] dark:text-[#161513] cursor-pointer"
            >
              Обновить страницу
            </button>
          </div>
        </div>
      </div>
    );
  }
}
