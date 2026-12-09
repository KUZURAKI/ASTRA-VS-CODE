import { Component, type ReactNode } from "react";

class MilkyWayBoundary extends Component<{ children: ReactNode; fallback?: ReactNode }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export default MilkyWayBoundary;
