import React from 'react';
import { Input } from "@/components/ui/input";
import { GripVertical } from 'lucide-react';

// Team name, W-L and team handicap entry - sits where the teams change and replaces the
// per-bowler HDCP. The name gets the room, the numbers sit at the right end.
export default function TeamHandicapBar({
  teamName,
  onTeamNameChange,
  wl = '',
  onWlChange,
  value,
  onChange,
  settings,
  nameColumnWidth,
  frameWidth,
  visibleFrames,
  borderWidth,
  teamIndex = 0,
  showFrameNumbers = false,
  onNavigate,
  dragHandleProps
}) {
  const framesWidth = visibleFrames.length * frameWidth;

  // Arrow keys walk the three boxes here, then back up into the team's bowlers
  const handleKeyDown = (field) => (e) => onNavigate?.(e, { field, teamIndex });

  return (
    <div
      className="relative flex items-center w-full"
      style={{
        minWidth: `${nameColumnWidth + framesWidth}px`,
        borderTop: `${borderWidth + 2}px solid #334155`,
        borderLeft: '2px solid #94a3b8',
        borderRight: '2px solid #94a3b8',
        backgroundColor: '#475569',
        fontFamily: settings.fontFamily,
        height: '24px'
      }}
    >
      {dragHandleProps && (
        <div
          {...dragHandleProps}
          title="Drag to move this team"
          className="absolute left-0 top-0 h-full flex items-center px-0.5 text-slate-300 hover:text-white cursor-grab active:cursor-grabbing"
        >
          <GripVertical className="w-3 h-3" />
        </div>
      )}
      {/* The name column takes every pixel the frames don't need, exactly like a bowler's row.
          The W-L and HDCP boxes sit at its right end, so the name keeps the room the whole
          column has instead of being squeezed by the two numbers beside it */}
      <div
        className="flex items-center overflow-hidden"
        style={{ flex: 1, minWidth: `${nameColumnWidth}px`, paddingLeft: '16px' }}
      >
        <div data-cell-id={`t-${teamIndex}-name`} className="min-w-0" style={{ flex: 1 }}>
          <Input
            value={teamName}
            onChange={(e) => onTeamNameChange?.(e.target.value)}
            onKeyDown={handleKeyDown('teamName')}
            placeholder="Team Name"
            className="h-5 px-1 border-none shadow-none focus-visible:ring-0 bg-transparent placeholder:text-slate-300"
            style={{ fontSize: '11px', fontWeight: 'bold', color: '#ffffff' }}
          />
        </div>
        <div data-cell-id={`t-${teamIndex}-wl`} className="shrink-0" style={{ width: 34 }}>
          <Input
            value={wl}
            onChange={(e) => onWlChange?.(e.target.value)}
            onKeyDown={handleKeyDown('teamWl')}
            placeholder="W-L"
            className="h-5 px-1 border-none shadow-none focus-visible:ring-0 bg-transparent placeholder:text-slate-300"
            style={{ fontSize: '11px', color: '#ffffff' }}
          />
        </div>
        <div data-cell-id={`t-${teamIndex}-hdcp`} className="shrink-0" style={{ width: 44 }}>
          <Input
            value={value}
            onChange={(e) => onChange(e.target.value.replace(/\D/g, ''))}
            onKeyDown={handleKeyDown('teamHdcp')}
            placeholder="HDCP"
            inputMode="numeric"
            className="h-5 px-1 text-right border-none shadow-none focus-visible:ring-0 bg-transparent placeholder:text-slate-300"
            style={{ fontSize: '11px', fontWeight: 'bold', color: '#ffffff' }}
          />
        </div>
      </div>
      {/* In team play the frame numbers ride on this strip instead of a header row of their
          own, so the numbers sit right above the boxes they belong to and save a whole row */}
      <div className="flex shrink-0" style={{ width: `${framesWidth}px` }}>
        {showFrameNumbers && visibleFrames.map((frameIndex, idx) => (
          <div
            key={frameIndex}
            className="flex items-center justify-center"
            style={{
              borderLeft: idx > 0 ? '1px solid #64748b' : 'none',
              width: `${frameWidth}px`,
              flexShrink: 0,
              fontSize: '10px',
              fontWeight: 'bold',
              color: '#ffffff'
            }}
          >
            {frameIndex + 1}
          </div>
        ))}
      </div>
    </div>
  );
}
