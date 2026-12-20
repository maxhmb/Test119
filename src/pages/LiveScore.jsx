import React from 'react';
import { useParams } from 'react-router-dom';
import DuckpinCalculator from './DuckpinCalculator';

// The phone that scored itself in from the streamer's QR code. It is the very same scoreboard
// component, opened in its phone layout and wired to the live game instead of its own memory.
export default function LiveScore() {
  const { key } = useParams();
  return <DuckpinCalculator sessionKey={key} mobile />;
}
