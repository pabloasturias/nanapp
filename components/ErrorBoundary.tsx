import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 bg-slate-900/50 border border-red-500/20 rounded-3xl backdrop-blur-md flex flex-col items-center justify-center text-center space-y-4">
          <div className="w-12 h-12 bg-red-500/20 text-red-400 rounded-full flex items-center justify-center">
            <AlertTriangle size={24} />
          </div>
          <div>
            <h3 className="text-white font-bold text-lg mb-2">{this.props.fallbackTitle || 'Critical Error'}</h3>
            <p className="text-sm text-slate-300">
              We are experiencing a technical problem.
            </p>
            <p className="text-sm text-slate-400 mt-2 mb-4">
              Please wait a moment while our team fixes it.
            </p>
            <div className="w-full text-left bg-slate-950 p-3 rounded-lg overflow-auto max-h-48 text-xs text-red-400 font-mono">
              <p className="font-bold mb-1">{this.state.error?.message}</p>
              <pre className="whitespace-pre-wrap opacity-70">{this.state.error?.stack}</pre>
            </div>
            {/* Mostramos el error técnico a la vista del usuario para debug */}
          </div>
          <button 
            onClick={() => this.setState({ hasError: false })}
            className="flex items-center gap-2 px-4 py-2 bg-slate-800 text-white rounded-xl text-xs font-bold hover:bg-slate-700 transition-colors"
          >
            <RefreshCw size={14} />
            Retry
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
