import React from 'react';

// A render that throws normally leaves a blank white page that never comes back. This catches it
// silently - nothing is ever drawn over the board - and keeps the real error in the console for
// whoever is looking into it.
//
// resetKey lets a section that stopped drawing come back on its own: when the sheet moves on
// (the next ball, the next name typed) the piece is drawn again instead of staying blank for the
// rest of the game.
//
// retryAfter lets a piece draw itself again without waiting for anything: a failure that happens
// in the middle of a change is usually gone by the next paint, so it tries again - quickly at
// first, then a little slower - rather than leaving a white page for a manual refresh.
// maxRetries stops a spot that is broken for good from flashing for ever; the page itself never
// gives up, because a blank page is worse than a page that keeps trying.
export default class ErrorBoundary extends React.Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    console.error('The board stopped drawing:', error);
    if (!this.props.retryAfter) return;
    this.tries = (this.tries || 0) + 1;
    if (this.tries > (this.props.maxRetries ?? Infinity)) return;
    clearTimeout(this.timer);
    const delay = Math.min(this.props.retryAfter * this.tries, 3000);
    this.timer = setTimeout(() => this.setState({ error: null }), delay);
  }

  componentDidUpdate(prevProps, prevState) {
    // It drew again - the next failure starts counting from the beginning
    if (prevState.error && !this.state.error) {
      this.tries = 0;
      return;
    }
    if (!this.state.error) return;
    if (prevProps.resetKey === this.props.resetKey) return;
    this.setState({ error: null });
  }

  componentWillUnmount() {
    clearTimeout(this.timer);
  }

  render() {
    if (this.state.error) return null;
    return this.props.children;
  }
}
