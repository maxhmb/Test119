import React, { useRef, useEffect, useState, memo } from 'react';

const ScrollingTicker = memo(function ScrollingTicker({
  text,
  tickerSettings,
  // How much bigger than its own layout the ticker is drawn - the head to head sheet is
  // doubled, so the text has to step half as far to read at the same pace
  scale = 1
}) {
  const containerRef = useRef(null);
  const textRef = useRef(null);
  const positionRef = useRef(0);
  const widthRef = useRef(0);
  const [, forceUpdate] = useState(0);
  const [metrics, setMetrics] = useState({ container: 0, text: 0 });

  // The empty state is a message like any other, so it scrolls instead of sitting still
  const message = text || 'Enter ticker text...';

  // A new message always begins at the start of the ticker
  useEffect(() => {
    positionRef.current = 0;
    forceUpdate((n) => n + 1);
  }, [text, tickerSettings?.fontSize, tickerSettings?.fontFamily, tickerSettings?.bold]);

  // When the ticker gets longer or shorter (frames extended, lock switched on) the
  // message starts over from its beginning instead of picking up part way through
  // or waiting off screen for the distance it used to have
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const update = () => {
      const container = el.offsetWidth;
      if (widthRef.current && widthRef.current !== container) {
        positionRef.current = 0;
      }
      widthRef.current = container;
      setMetrics({ container, text: textRef.current?.offsetWidth || 0 });
      forceUpdate((n) => n + 1);
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    if (textRef.current) observer.observe(textRef.current);
    return () => observer.disconnect();
  }, [text, tickerSettings?.fontSize, tickerSettings?.fontFamily, tickerSettings?.bold]);

  useEffect(() => {
    if (!message || !metrics.container) return;

    const speed = tickerSettings?.speed || 50;
    // A message takes the same time to cross whatever the format. The head to head sheet is
    // drawn twice the size, so its text steps twice as far in the same time - it reads at the
    // same pace there as on a wide board, never crawling on the doubled one
    const PASS_TICKS = 2500;
    const step = (metrics.container + metrics.text) / PASS_TICKS;

    const interval = setInterval(() => {
      positionRef.current -= step;
      // Once the message has fully left, it comes back in from the right edge
      if (positionRef.current < -metrics.text) {
        positionRef.current = metrics.container;
      }
      forceUpdate((n) => n + 1);
    }, 1000 / speed);

    return () => clearInterval(interval);
  }, [message, metrics.container, metrics.text, tickerSettings?.speed, scale]);

  const bgColor = tickerSettings?.backgroundColor || '#1e293b';
  const textColor = tickerSettings?.textColor || '#ffffff';
  const fontSize = tickerSettings?.fontSize || 11;
  const fontFamily = tickerSettings?.fontFamily || 'Inter, sans-serif';
  const height = tickerSettings?.height || 16;

  return (
    <div
      className="flex items-stretch"
      style={{
        backgroundColor: bgColor,
        height: `${height}px`,
        width: '100%'
      }}>

      {/* The text rides the bar's middle line, so a font with tall metrics can never leave the
          glyphs hanging low with no room under a descender (an @ is the worst of them) */}
      <div
        ref={containerRef}
        className="overflow-hidden whitespace-nowrap"
        style={{
          flex: '1 1 auto',
          minWidth: 0,
          display: 'flex',
          alignItems: 'center',
          // Two pixels kept clear under the text, so a descender is never up against the bar's
          // bottom edge where a rounded edge or a scaled sheet can shave it
          paddingBottom: '2px'
        }}>

        <div
          ref={textRef}
          className="inline-block"
          style={{
            transform: `translateX(${positionRef.current}px)`,
            color: textColor,
            whiteSpace: 'pre',
            fontSize: `${fontSize}px`,
            fontFamily: fontFamily,
            fontWeight: tickerSettings?.bold ? 'bold' : 'normal',
            // The line box is only as tall as the font itself and the flex row centres it on
            // the bar's middle, so no font's tall ascent can push an @ out through the bottom
            lineHeight: 1
          }}>

          {message}
        </div>
      </div>
    </div>);

});

export default ScrollingTicker;
