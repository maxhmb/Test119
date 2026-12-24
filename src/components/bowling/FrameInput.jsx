import React from 'react';
import { Input } from "@/components/ui/input";
import { isRollDisabled } from './rollInput';
import { frameBoxCount } from './gameRules';

export default function FrameInput({ 
  frameIndex, 
  rolls, 
  onRollChange, 
  settings,
  isComplete 
}) {
  const handleRollInput = (rollIndex, value) => {
    // Allow empty, X (strike), / (spare), or numbers 0-10
    const upperValue = value.toUpperCase();
    
    if (upperValue === '' || upperValue === 'X' || upperValue === '/' || 
        (parseInt(upperValue) >= 0 && parseInt(upperValue) <= 10)) {
      onRollChange(frameIndex, rollIndex, upperValue);
    }
  };

  const boxCount = frameBoxCount(frameIndex);

  const getRollDisplay = (rollIndex) => {
    const roll = rolls[rollIndex];
    if (roll === undefined || roll === '') return '';
    if (roll === 'X') return 'X';
    if (roll === '/') return '/';
    if (roll === 0) return '-';
    return roll;
  };

  return (
    <div 
      className="flex flex-col"
      style={{ width: '100%' }}
    >
      {/* Roll inputs row - ten-pin draws two boxes a frame, duckpin three */}
      <div className="flex">
        {Array.from({ length: boxCount }, (_, rollIndex) => {
          const disabled = isRollDisabled(rolls, frameIndex, rollIndex);
          
          return (
            <div
              key={rollIndex}
              className="flex-1 flex items-center justify-center"
              style={{
                borderRight: rollIndex < boxCount - 1 ? `${settings.borderWidth}px solid ${settings.borderColor}` : 'none',
                height: '24px',
                backgroundColor: disabled ? 'rgba(0,0,0,0.05)' : 'transparent',
              }}
            >
              <Input
                value={getRollDisplay(rollIndex)}
                onChange={(e) => handleRollInput(rollIndex, e.target.value)}
                disabled={disabled}
                className="w-full h-full text-center p-0 font-bold transition-all rounded-none border-none"
                style={{
                  backgroundColor: 'transparent',
                  color: settings.textColor,
                  fontFamily: settings.fontFamily,
                  fontSize: `${Math.max(10, settings.fontSize - 2)}px`,
                }}
                maxLength={2}
              />
            </div>
          );
        })}
      </div>
      {/* Horizontal line below rolls */}
      <div 
        style={{ 
          height: `${settings.borderWidth}px`, 
          backgroundColor: settings.borderColor,
          width: '100%'
        }} 
      />
    </div>
  );
}
