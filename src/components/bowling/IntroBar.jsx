import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import getSlideVariants from './slideVariants';

const WIPE_MS = 600;
const BAR_HEIGHT = 44;

// A long thin introduction strip. It arrives and leaves on the same slight-angled wipe the
// end of a game uses, or on any of the slide directions the stat popups offer, and it
// always keeps its own slot, so nothing around it ever moves.
export default function IntroBar({ message, token, isVisible = false, duration = 6000, onComplete, customization = {} }) {
  const {
    backgroundColor = '#0f172a',
    textColor = '#ffffff',
    fontSize = 16,
    fontFamily = 'Inter, sans-serif',
    coverColor = '#e2e8f0',
    alignment = 'center',
    direction = 'wipe'
  } = customization;

  const isWipe = direction === 'wipe';
  const justify = alignment === 'left' ? 'flex-start' : alignment === 'right' ? 'flex-end' : 'center';

  const completeRef = useRef(onComplete);
  useEffect(() => {
    completeRef.current = onComplete;
  }, [onComplete]);

  // The wipe carries its own two steps - a slide is handled by the motion element
  const [text, setText] = useState('');
  const [phase, setPhase] = useState('idle');

  // How long the introduction holds before it goes away again
  useEffect(() => {
    if (!isVisible || !(duration > 0)) return undefined;
    const timer = setTimeout(() => completeRef.current?.(), duration);
    return () => clearTimeout(timer);
  }, [isVisible, duration, message, token]);

  useEffect(() => {
    if (!isWipe) return undefined;
    if (isVisible && message) {
      setText(message);
      setPhase('reveal');
      return undefined;
    }
    setPhase('erase');
    const timer = setTimeout(() => {
      setText('');
      setPhase('idle');
    }, WIPE_MS);
    return () => clearTimeout(timer);
  }, [isVisible, message, isWipe, token]);

  const barStyle = {
    backgroundColor,
    color: textColor,
    fontFamily,
    fontSize: `${fontSize}px`,
    justifyContent: justify
  };

  const textStyle = {
    width: '100%',
    textAlign: alignment,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis'
  };

  // Fully covering when idle, clear of the bar once it has been revealed
  const offset = phase === 'reveal' ? 108 : 0;
  const variants = getSlideVariants(direction);

  return (
    <div className="relative overflow-hidden" style={{ height: `${BAR_HEIGHT}px` }}>
      {isWipe ? (
        <>
          <div className="absolute inset-0 flex items-center px-4" style={barStyle}>
            <span className="font-bold" style={textStyle}>{text}</span>
          </div>

          {/* The wipe itself - a solid panel at a slight angle, never a transparency */}
          <div
            className="absolute pointer-events-none"
            style={{
              top: '-15%',
              height: '130%',
              left: '-6%',
              width: '112%',
              backgroundColor: coverColor,
              transform: `translateX(${offset}%) skewX(-8deg)`,
              transition: `transform ${WIPE_MS}ms linear`
            }}
          />
        </>
      ) : (
        <AnimatePresence>
          {isVisible && message && (
            <motion.div
              key={token}
              initial={variants.initial}
              animate={variants.animate}
              exit={variants.exit}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="absolute inset-0 flex items-center px-4"
              style={barStyle}
            >
              <span className="font-bold" style={textStyle}>{message}</span>
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </div>
  );
}
