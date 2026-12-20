import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import getAnimationVariants from './slideVariants';

export default function StatsPopup({ message, isVisible, duration = 5000, onComplete, customization = {} }) {
  const {
    backgroundColor = '#1e293b',
    textColor = '#ffffff',
    fontSize = 14,
    fontFamily = 'Inter, sans-serif',
    direction = 'right',
    alignment = 'center'
  } = customization;

  const background = backgroundColor;

  // The callback changes on every parent render, so it is kept in a ref - otherwise the
  // timer would be restarted forever and the stat would never go away
  const completeRef = useRef(onComplete);
  useEffect(() => {
    completeRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    if (!isVisible || !(duration > 0)) return;
    const timer = setTimeout(() => completeRef.current?.(), duration);
    return () => clearTimeout(timer);
  }, [isVisible, duration, message]);

  const variants = getAnimationVariants(direction);

  // Measure text width for dynamic sizing
  const getTextAlign = () => {
    if (alignment === 'left') return 'flex-start';
    if (alignment === 'right') return 'flex-end';
    return 'center';
  };

  const getContainerClass = () => {
    if (alignment === 'center') return 'w-full';
    return 'w-auto max-w-full';
  };

  return (
    // Sits flush against the top of its slot, so the bar touches whatever it is locked under.
    // The slot keeps a steady height, so showing a stat never shifts the page.
    <div
      className="w-full flex items-start overflow-hidden"
      style={{ minHeight: '36px', justifyContent: getTextAlign() }}>
      <AnimatePresence>
        {isVisible && message && (
          <motion.div
            initial={variants.initial}
            animate={variants.animate}
            exit={variants.exit}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className={getContainerClass()}
            style={{
              display: 'flex',
              justifyContent: getTextAlign()
            }}
          >
            <div 
              className="flex items-center"
              style={{
                background,
                color: textColor,
                fontFamily,
                fontSize: `${fontSize}px`,
                padding: '4px 16px',
                justifyContent: alignment === 'left' ? 'flex-start' : alignment === 'right' ? 'flex-end' : 'center',
                minWidth: alignment === 'center' ? '100%' : 'auto'
              }}
            >
              <p className="font-bold">{message}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
