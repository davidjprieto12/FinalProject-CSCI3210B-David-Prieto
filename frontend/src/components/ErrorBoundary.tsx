import { Component, type ErrorInfo, type ReactNode } from "react";

interface ErrorBoundaryProps {
    children: ReactNode;
}

interface ErrorBoundaryState {
    hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
    state: ErrorBoundaryState = { hasError: false };

    static getDerivedStateFromError(): ErrorBoundaryState {
        return { hasError: true };
    }

    componentDidCatch(error: Error, info: ErrorInfo) {
        console.error("Unhandled render error:", error, info.componentStack);
    }

    render() {
        if (this.state.hasError) {
            return (
                <>
                    <a className="skip-link" href="#main-content">Skip to main content</a>
                    <>
                    <a className="skip-link" href="#main-content">Skip to main content</a>
                    <main className="error-page" id="main-content" tabIndex={-1}>
                    <h1>Something went wrong</h1>
                    <div className="retry-block" id="unexpected-error" role="alert">
                        <p>An unexpected error occurred. Try reloading the page.</p>
                        <a href="/">Reload the board</a>
                    </div>
                    </main>
                    </>
                </>
            );
        }
        return this.props.children;
    }
}