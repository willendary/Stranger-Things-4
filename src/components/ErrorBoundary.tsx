import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Erro inesperado no aplicativo.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('[ErrorBoundary]', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 flex items-center justify-center bg-[#07070c] p-6 text-[#f5efe8]">
          <div className="w-full max-w-md rounded-lg border border-[#9f1239] bg-[#120d17] p-6 shadow-2xl">
            <h1 className="font-display text-xl font-bold text-[#fca5a5] mb-2">
              Algo deu errado em Hawkins
            </h1>
            <p className="text-xs text-[#d6cad2] leading-relaxed mb-4">
              Ocorreu um erro inesperado ao sincronizar os dados. Seu progresso local continua salvo.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] w-full rounded-md bg-[#dc2626] hover:bg-[#b91c1c] text-sm font-semibold text-white"
            >
              Recarregar Jogo
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
