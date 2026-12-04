import React from 'react';
import { getData } from '../services/db';

interface State { error: Error | null }

/**
 * Evita a tela branca quando algum componente quebra: mostra o erro, permite recarregar
 * e baixar uma cópia bruta dos dados salvos antes de qualquer outra tentativa.
 */
class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Erro não tratado na interface', error, info.componentStack);
  }

  private downloadRawData = async () => {
    try {
      const data = await getData('focus-app-data');
      if (!data) { alert('Não há dados salvos neste navegador.'); return; }
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Focus-dados-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      alert('Não foi possível ler os dados salvos.');
    }
  };

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="flex min-h-screen items-center justify-center p-6 bg-zinc-950 text-zinc-100">
        <div className="max-w-md text-center space-y-4">
          <h1 className="text-2xl font-bold">Algo deu errado</h1>
          <p className="text-sm text-zinc-400">
            O Focus encontrou um erro inesperado. Seus dados continuam salvos. Você pode baixar uma cópia deles antes de recarregar.
          </p>
          <p className="text-xs text-zinc-500 break-words">{this.state.error.message}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <button onClick={() => window.location.reload()} className="px-5 py-2.5 rounded-xl bg-white text-black text-sm font-bold hover:bg-zinc-200 transition-colors">
              Recarregar
            </button>
            <button onClick={this.downloadRawData} className="px-5 py-2.5 rounded-xl bg-zinc-800 text-zinc-100 text-sm font-bold hover:bg-zinc-700 transition-colors">
              Baixar cópia dos dados
            </button>
          </div>
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;
