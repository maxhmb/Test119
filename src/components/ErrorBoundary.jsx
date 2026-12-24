import React from 'react';

// A render that throws normally leaves a blank white page that never comes back. This catches it
// silently - nothing is ever drawn over the board - and keeps the real error in the console for
// whoever is looking into it
export default class ErrorBoundary extends React.Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    console.error('The board stopped drawing:', error);
  }

  render() {
    if (this.state.error) return null;
    return this.props.children;
  }
}
