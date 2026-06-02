import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  /** Override the default fallback UI. Receives the error + a reset callback. */
  fallback?: (error: Error, reset: () => void) => ReactNode;
}

interface State {
  error: Error | null;
}

/**
 * Top-level React error boundary. A Konva render crash, a Dexie quota
 * exception during a write, or any other uncaught render error would
 * otherwise unmount the entire React tree and leave the user looking at
 * a blank page. The boundary catches the error, shows a recovery panel
 * with the message + stack, and lets the user try again without a full
 * page reload (which would lose any in-flight state we haven't persisted).
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // Surface to the console so it's still discoverable in DevTools.
    console.error("[ErrorBoundary] caught render error", error, info.componentStack);
  }

  reset = (): void => {
    this.setState({ error: null });
  };

  render(): ReactNode {
    const { error } = this.state;
    if (!error) return this.props.children;

    if (this.props.fallback) return this.props.fallback(error, this.reset);

    return (
      <div
        role="alert"
        aria-live="assertive"
        className="flex h-full min-h-0 flex-1 flex-col items-center justify-center gap-4 bg-slate-950 p-6 text-slate-100"
      >
        <div className="w-full max-w-xl space-y-3 rounded-lg border border-red-700/60 bg-slate-900 p-5 shadow-xl">
          <h2 className="text-base font-semibold text-red-300">Something went wrong.</h2>
          <p className="text-xs text-slate-400">
            BattleTable hit an unexpected error. Your saved boards in IndexedDB are
            untouched. Reset to try again, or refresh the page if the issue persists.
          </p>
          <pre className="max-h-48 overflow-auto rounded bg-slate-950 p-2 font-mono text-[11px] text-slate-300">
            {error.message}
            {error.stack ? `\n\n${error.stack}` : ""}
          </pre>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-md bg-slate-800 px-3 py-1 text-xs text-slate-200 hover:bg-slate-700"
            >
              Reload page
            </button>
            <button
              type="button"
              onClick={this.reset}
              className="rounded-md bg-emerald-600 px-3 py-1 text-xs text-white hover:bg-emerald-500"
            >
              Reset
            </button>
          </div>
        </div>
      </div>
    );
  }
}
