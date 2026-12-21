import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('AINAK ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'Something went wrong while communicating with the studio database.';
      if (this.state.message.includes('Quota exceeded')) {
        friendly = 'Daily database quota exceeded. Please try again after midnight Pacific.';
      } else if (this.state.message.includes('Missing or insufficient permissions')) {
        friendly = 'You do not have permission to perform that action.';
      }

      return (
        <div className="min-h-screen bg-surface text-on-surface flex items-center justify-center p-6">
          <div className="max-w-md w-full border border-outline-variant bg-surface-container-low p-8 flex flex-col gap-4 text-center">
            <span className="font-display text-headline-lg text-on-surface">AINAK</span>
            <h1 className="font-headline text-headline-sm text-on-surface">Studio Notice</h1>
            <p className="font-body text-body-sm text-on-surface-variant">{friendly}</p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, message: '' });
                  window.location.hash = '#/';
                }}
                className="rounded-full bg-primary text-on-primary px-6 py-2.5 font-label text-label-lg hover:bg-secondary transition-colors cursor-pointer"
              >
                Return to Storefront
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
