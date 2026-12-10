import { Component, type ReactNode } from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

export class FirebaseErrorBoundary extends Component<
  { children: ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: null };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error instanceof Error ? error.message : String(error),
    };
  }

  render() {
    if (this.state.hasError) {
      let friendlyHint =
        'Une erreur de synchronisation ou de cache local s’est produite.';
      if (this.state.errorMessage?.includes('Missing or insufficient permissions')) {
        friendlyHint =
          'Accès refusé aux données demandées. Vérifiez votre session Google ou réessayez.';
      }
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#fafafa] px-6 text-center text-[#121212]">
          <h1 className="font-display text-2xl font-bold">
            Erreur de chargement du portfolio
          </h1>
          <p className="mt-2 max-w-md text-sm text-[#57606a]">{friendlyHint}</p>
          <button
            type="button"
            onClick={() => {
              try {
                localStorage.removeItem('portfolio_customizer_v1');
              } catch {
                // ignore
              }
              window.location.reload();
            }}
            className="mt-6 rounded-full bg-[#0d1117] px-6 py-3 text-sm font-semibold text-[#fafafa]"
          >
            Recharger le portfolio
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
