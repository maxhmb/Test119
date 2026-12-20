import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ScrollingTicker from './ScrollingTicker';
import getSlideVariants from './slideVariants';

// The scrolling ticker, with an optional message that takes over its own space - a stat or
// an introduction lands right on top of the ticker and hands the space back when it ends
export default function TickerBar({ text, tickerSettings, overlay, scale = 1 }) {
  // The bar keeps the height it was given whatever rides it, so a message never stretches the
  // ticker. The message then takes the largest type that still sits inside that height - the
  // pixel under the type is the clear pixel the descenders need
  const height = Math.max(4, tickerSettings.height || 16);
  const fontSize = Math.max(3, Math.min(tickerSettings.fontSize || 11, height - 1));
  const barsettings = { ...tickerSettings, height, fontSize };
  // As big as the bar allows, never bigger than the message was asked to be
  const overlaySize = overlay?.fontSize ? Math.min(overlay.fontSize, Math.max(4, height - 1)) : overlay?.fontSize;
  const variants = getSlideVariants(overlay?.direction);
  const alignment = overlay?.alignment || 'center';
  const justify = alignment === 'left' ? 'flex-start' : alignment === 'right' ? 'flex-end' : 'center';
  // A faded overlay leaves the ticker showing through its two ends instead of covering it whole
  const fadeWidth = overlay?.fadeWidth || 40;
  const overlayBackground = overlay?.fadeEdges
    ? `linear-gradient(to right, transparent 0px, ${overlay.backgroundColor} ${fadeWidth}px, ${overlay.backgroundColor} calc(100% - ${fadeWidth}px), transparent 100%)`
    : overlay?.backgroundColor;

  return (
    <div className="relative overflow-hidden" style={{ height: `${height}px` }}>
      <ScrollingTicker text={text} tickerSettings={barsettings} scale={scale} />

      <AnimatePresence>
        {overlay && overlay.message && (
          <motion.div
            key={overlay.key}
            initial={variants.initial}
            animate={variants.animate}
            exit={variants.exit}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="absolute inset-0 flex items-center px-3"
            style={{
              background: overlayBackground,
              color: overlay.textColor,
              fontFamily: overlay.fontFamily,
              fontSize: `${overlaySize}px`,
              // The same clear pixel under the type the scrolling text gets, so a descender is
              // never up against the bar's bottom edge
              paddingBottom: '1px',
              justifyContent: justify
            }}
          >
            <span
              className="font-bold"
              style={{
                width: '100%',
                textAlign: alignment,
                // Centred on the ticker's own middle whatever the font's metrics say
                lineHeight: 1,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}
            >
              {overlay.message}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
