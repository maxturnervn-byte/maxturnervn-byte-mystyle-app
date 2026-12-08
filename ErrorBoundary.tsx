import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FCFCFA] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E3E1DB] rounded-2xl p-6 text-center space-y-4">
            <h1 className="font-display text-2xl font-semibold text-[#141413]">
              My_style.tm
            </h1>
            <p className="text-sm text-[#65635E]">
              Something interrupted the connection. Please reload the page.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-[#141413] text-white text-sm font-medium hover:bg-[#2D4739] transition-colors"
            >
              Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
