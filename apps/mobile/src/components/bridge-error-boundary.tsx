import { Component, type ReactNode } from 'react';

interface BridgeErrorBoundaryProps {
  children: ReactNode;
}

interface BridgeErrorBoundaryState {
  failed: boolean;
}

/**
 * Optional OS bridges (share intent, widgets) must never take down the capture
 * UI if a lazy import or native module fails. Failures render nothing.
 */
export class BridgeErrorBoundary extends Component<
  BridgeErrorBoundaryProps,
  BridgeErrorBoundaryState
> {
  state: BridgeErrorBoundaryState = { failed: false };

  static getDerivedStateFromError(): BridgeErrorBoundaryState {
    return { failed: true };
  }

  componentDidCatch(): void {
    // Deliberately silent: never log note content or crash the root layout.
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
