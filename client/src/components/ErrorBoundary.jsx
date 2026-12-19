import { Component } from 'react';
import { Button, buttonClass, cardClass } from './ui.jsx';

export class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <main className="mx-auto flex min-h-dvh max-w-xl items-center px-5">
        <div role="alert" className={`${cardClass} w-full space-y-4 p-5 sm:p-6`}>
          <h1 className="text-page">This page stopped working</h1>
          <p className="text-small text-muted">
            Anything you already saved is safe. Reloading usually fixes it.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => window.location.reload()}>Reload the page</Button>
            <a href="/" className={buttonClass('secondary')}>
              Go to Home
            </a>
          </div>
        </div>
      </main>
    );
  }
}
