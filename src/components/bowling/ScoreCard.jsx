import React, { useMemo } from 'react';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Trash2 } from 'lucide-react';
import FrameInput from './FrameInput';

export function getCurrentFrame(frames) {
  // Find the current frame (first incomplete frame)
  for (let i = 0; i < 10; i++) {
    const frame = frames[i] || [];
    const isTenthFrame = i === 9;
    
    if (isTenthFrame) {
      // 10th frame needs special handling
      const roll1 = frame[0];
      const roll2 = frame[1];
      const roll3 = frame[2];
      
      if (roll1 === undefined || roll1 === '') return i;
      if (roll2 === undefined || roll2 === '') return i;
      
      // Check if 3rd ball is needed
      const isStrike = roll1 === 'X' || roll1 === 10;
      const isSpare = roll2 === '/' || (parseInt(roll1) || 0) + (parseInt(roll2) || 0) === 10;
      
      if (isStrike || isSpare) {
        if (roll3 === undefined || roll3 === '') return i;
      }
      return i; // In 10th frame
    } else {
      // Regular frame
      const roll1 = frame[0];
      const roll2 = frame[1];
      const roll3 = frame[2];
      
      if (roll1 === undefined || roll1 === '') return i;
      if (roll1 === 'X' || roll1 === 10) continue; // Strike, move to next
      if (roll2 === undefined || roll2 === '') return i;
      if (roll2 === '/' || (parseInt(roll1) || 0) + (parseInt(roll2) || 0) >= 10) continue; // Spare
      if (roll3 === undefined || roll3 === '') return i;
    }
  }
  return 9; // All frames complete
}

export function getVisibleFrames(currentFrame) {
  // Show 5 frames with current frame on the right
  if (currentFrame <= 3) {
    return [0, 1, 2, 3, 4];
  } else {
    return [currentFrame - 4, currentFrame - 3, currentFrame - 2, currentFrame - 1, currentFrame];
  }
}

function getPendingDisplay(frames, frameIndex, frameScores) {
  const frame = frames[frameIndex] || [];
  const roll1 = frame[0];
  const roll2 = frame[1];
  
  // Check if this frame is a strike waiting for bonus
  if ((roll1 === 'X' || roll1 === 10) && frameScores[frameIndex] === null) {
    return 'X';
  }
  
  // Check if this frame is a spare waiting for bonus
  const isSpare = roll2 === '/' || 
    (roll1 !== undefined && roll2 !== undefined && 
     (parseInt(roll1) || 0) + (parseInt(roll2) || 0) === 10 &&
     roll1 !== 'X' && roll1 !== 10);
  
  if (isSpare && frameScores[frameIndex] === null) {
    return '/';
  }
  
  return frameScores[frameIndex] !== null ? frameScores[frameIndex] : '';
}

const FRAME_WIDTH = 72;
const NAME_COLUMN_WIDTH = 288;

export { FRAME_WIDTH, NAME_COLUMN_WIDTH };

export default function ScoreCard({ 
  player, 
  playerIndex,
  onNameChange,
  onRollChange,
  onRemovePlayer,
  canRemove,
  settings,
  frameScores,
  totalScore,
  visibleFrames
}) {
  const textAlign = settings.nameAlignment || 'left';
  
  return (
    <div className="flex items-center gap-2">
      <div 
        className="overflow-hidden transition-all duration-300"
        style={{
          backgroundColor: settings.backgroundColor,
          border: `${settings.borderWidth}px solid ${settings.borderColor}`,
          fontFamily: settings.fontFamily,
          fontSize: `${settings.fontSize}px`,
          color: settings.textColor
        }}
      >
        <div className="flex">
          {/* Player Name Section - Left Side */}
          <div 
            className="flex items-center px-3 py-2 border-r"
            style={{ 
              borderColor: settings.borderColor,
              width: `${NAME_COLUMN_WIDTH}px`,
              minWidth: `${NAME_COLUMN_WIDTH}px`,
              justifyContent: textAlign === 'left' ? 'flex-start' : textAlign === 'right' ? 'flex-end' : 'center'
            }}
          >
            <Input
              value={player.name}
              onChange={(e) => onNameChange(playerIndex, e.target.value)}
              placeholder={`Player ${playerIndex + 1}`}
              className="border-none shadow-none focus-visible:ring-0 p-0 h-auto"
              style={{
                backgroundColor: 'transparent',
                color: settings.textColor,
                fontFamily: settings.fontFamily,
                fontSize: `${settings.playerNameSize || settings.fontSize}px`,
                fontWeight: settings.playerNameBold ? 'bold' : 'normal',
                textAlign: textAlign,
                width: '100%'
              }}
            />
          </div>

          {/* Score Grid - Right Side */}
          <div className="overflow-x-auto">
            <div className="flex min-w-fit">
              {visibleFrames.map((frameIndex, idx) => (
                <div 
                  key={frameIndex}
                  className="flex flex-col"
                  style={{ 
                    borderLeft: idx > 0 ? `${settings.borderWidth}px solid ${settings.borderColor}` : 'none',
                    width: `${FRAME_WIDTH}px`
                  }}
                >
                  {/* Roll Inputs - Top, no gap */}
                  <FrameInput
                    frameIndex={frameIndex}
                    rolls={player.frames[frameIndex] || []}
                    onRollChange={onRollChange}
                    settings={settings}
                    isComplete={false}
                  />
                  
                  {/* Frame Score - Takes remaining space */}
                  <div 
                    className="flex-1 flex items-center justify-center px-2 py-1"
                    style={{
                      fontSize: `${settings.frameScoreSize || settings.fontSize}px`,
                      fontWeight: settings.frameScoreBold ? 'bold' : 'normal',
                      minHeight: '28px'
                    }}
                  >
                    {getPendingDisplay(player.frames, frameIndex, frameScores)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      
      {/* Remove Player Button - Outside Border */}
      {canRemove && (
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onRemovePlayer(playerIndex)}
          className="h-8 w-8 text-red-500 hover:text-red-700 hover:bg-red-50"
        >
          <Trash2 className="w-4 h-4" />
        </Button>
      )}
    </div>
  );
}
