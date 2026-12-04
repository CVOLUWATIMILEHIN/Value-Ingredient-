import React from 'react';
import { AlertTriangle, Home, RotateCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallbackTitle?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(): void {
    // Intentionally suppress raw runtime error details and stack traces in production UI
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleReturnHome = () => {
    this.setState({ hasError: false });
    if (window.location.pathname !== '/') {
      window.location.assign('/');
    } else {
      window.location.reload();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[60vh] flex items-center justify-center px-5 py-16 bg-[#f8f7f2]">
          <div className="max-w-md w-full bg-white border border-[#e2ebe2] p-8 text-center shadow-xs space-y-5">
            <div className="w-12 h-12 rounded-full bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-2">
              <h2 className="font-display text-2xl font-semibold text-[#181e19]">
                {this.props.fallbackTitle || 'Something went wrong'}
              </h2>
              <p className="text-sm text-[#5f695f] leading-relaxed">
                We encountered an unexpected interruption while loading this view. Please refresh
                the page or return to the homepage.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={this.handleReload}
                className="vil-btn-solid"
              >
                <RotateCw className="w-4 h-4" />
                <span>Refresh Page</span>
              </button>
              <button
                type="button"
                onClick={this.handleReturnHome}
                className="vil-btn-outline"
              >
                <Home className="w-4 h-4" />
                <span>Homepage</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
