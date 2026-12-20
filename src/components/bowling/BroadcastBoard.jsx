import React, { useMemo } from 'react';
import BroadcastView from './BroadcastView';
import BroadcastStage from './BroadcastStage';
import TickerBar from './TickerBar';
import WinProbabilityStrip from './WinProbabilityStrip';
import StatsPopup from './StatsPopup';
import IntroBar from './IntroBar';
import { getBarZones } from './barLayout';
import { getWinProbabilityMatches } from './winProbabilityMatches';
import useGameCompleteAnimation from './useGameCompleteAnimation';
import { getVisibleFrames, withFrameScores, isGameComplete } from './broadcastData';

const ALL_FRAMES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

const EMPTY_SLOTS = {
  left: { message: '', statId: null, visible: false, token: 0 },
  right: { message: '', statId: null, visible: false, token: 0 }
};

// The broadcast itself: the scorebug with whatever strips the user has hung around it, plus the
// stat and introduction bars. The desktop preview and the live overlay both draw this from the
// same props, so the streamer sees exactly what goes out.
export default function BroadcastBoard({
  games = [],
  matchFormat = '1v1',
  settings,
  eventName = '',
  tickerText = '',
  teamNames = [],
  teamWls = [],
  teamHandicaps = [],
  upGameIndexes = [],
  statSlots = EMPTY_SLOTS,
  introMessage = '',
  introToken = 0,
  showIntro = false,
  visibleFrameStart = 0,
  onFlipLaneStart = null,
  onHideStat = () => {},
  onHideIntro = () => {},
  // Head to head the whole broadcast is drawn twice the size - the live overlay passes its own
  scale = null,
  className = ''
}) {
  const gamesWithScores = useMemo(() => withFrameScores(games), [games]);

  const visibleFrameCount = settings.visibleFrameCount || 5;
  const visibleFrames = useMemo(
    () => getVisibleFrames(visibleFrameStart, visibleFrameCount),
    [visibleFrameStart, visibleFrameCount]
  );

  const gameComplete = useMemo(
    () => isGameComplete(gamesWithScores, upGameIndexes, matchFormat),
    [gamesWithScores, upGameIndexes, matchFormat]
  );

  const { phase: revealPhase, showAllFrames } = useGameCompleteAnimation({
    complete: gameComplete,
    animation: settings.gameCompleteAnimation || 'none',
    canReveal: visibleFrameCount < 10,
    delay: settings.gameCompleteDelay || 0
  });

  const broadcastFrames = showAllFrames ? ALL_FRAMES : visibleFrames;

  // Each side's chance to win, read across the thin band that sits above the ticker
  const winProbabilityMatches = useMemo(
    () => (settings.showWinProbability
      ? getWinProbabilityMatches({ games: gamesWithScores, matchFormat, teamNames, teamHandicaps })
      : []),
    [gamesWithScores, matchFormat, teamNames, teamHandicaps, settings.showWinProbability]
  );

  // Head to head the whole broadcast is drawn twice the size - the popups that sit under it
  // step up with it, so they never read at half size beside a doubled scoreboard
  const stageScale = scale ?? (matchFormat === '1v1' ? 2 : 1);
  const popupFontSize = settings.playerNameSize || 13;

  const statStyle = {
    backgroundColor: settings.statPopupBackgroundColor || '#1e293b',
    textColor: settings.statPopupTextColor || '#ffffff',
    // The popup always reads at the bowler name size, so the broadcast stays in step
    fontSize: popupFontSize * stageScale,
    fontFamily: settings.statPopupFontFamily || settings.fontFamily,
    direction: settings.statPopupDirection || 'right',
    alignment: settings.statPopupAlignment || 'center'
  };

  const introStyle = {
    backgroundColor: settings.statPopupBackgroundColor || '#1e293b',
    textColor: settings.statPopupTextColor || '#ffffff',
    fontSize: (popupFontSize + 2) * stageScale,
    fontFamily: settings.statPopupFontFamily || settings.fontFamily,
    coverColor: settings.pageBackgroundColor || '#e2e8f0',
    alignment: settings.introAlignment || 'center',
    direction: settings.introDirection || 'wipe'
  };

  // A stat or an introduction can take over the ticker's own space instead of a bar
  const tickerOverlay = (() => {
    // Only one bar can ride the ticker, so it carries whichever side is speaking
    const onTicker = ['left', 'right'].find((side) => statSlots[side]?.visible && statSlots[side]?.message);
    if (settings.statOnTicker && onTicker) {
      // The ticker scales with the broadcast, so the popup riding it keeps the plain size
      return {
        key: `stat-${onTicker}-${statSlots[onTicker].token}`,
        message: statSlots[onTicker].message,
        ...statStyle,
        fontSize: popupFontSize
      };
    }
    if (settings.introOnTicker && showIntro && introMessage) {
      return {
        key: `intro-${introToken}`,
        message: introMessage,
        ...introStyle,
        fontSize: popupFontSize + 2,
        // A wipe needs a cover colour the ticker has not got, so it slides instead
        direction: introStyle.direction === 'wipe' ? 'right' : introStyle.direction
      };
    }
    return null;
  })();

  // The ticker is drawn at the broadcast's own size - the stage scales it with the scoreboard,
  // so a locked ticker always keeps step with the board above it
  const renderTicker = (scaleValue = 1) => (
    <TickerBar
      text={tickerText}
      tickerSettings={{
        backgroundColor: settings.tickerBackgroundColor,
        textColor: settings.tickerTextColor,
        fontSize: settings.tickerFontSize || (matchFormat === '1v1' ? 8 : 11),
        height: settings.tickerHeight || (matchFormat === '1v1' ? 10 : 16),
        speed: settings.tickerSpeed,
        bold: settings.tickerBold,
        fontFamily: settings.fontFamily
      }}
      overlay={tickerOverlay}
      scale={scaleValue}
    />
  );

  // Which strips the user has dragged above the board and which below it
  const barZones = getBarZones(settings);
  const tickerInFlowAbove = !settings.lockTickerToBottom && barZones.above.includes('ticker');
  const tickerInFlowBelow = !settings.lockTickerToBottom && barZones.below.includes('ticker');

  const renderBar = (id, side) => {
    if (id === 'winProbability') {
      if (!winProbabilityMatches.length) return null;
      // The band always takes the scoreboard's own width, so it lines up with the names above
      // it and stops at the last frame (or the TOTAL box when that is showing)
      return (
        <WinProbabilityStrip
          matches={winProbabilityMatches}
          settings={settings}
          position={side}
          // The stage doubles the broadcast head to head, so the bar steps back to keep its size
          sizeScale={1 / stageScale}
          // Eight bowlers sharing one band leave no room for tenths
          forceWhole={matchFormat === '1v1v1v1v1v1v1v1'}
        />
      );
    }
    // The stage draws the ticker at the broadcast's own scale, so the scroll is told about it
    if (id === 'ticker') return renderTicker(stageScale);
    return null;
  };

  // A strip of bars riding the board. One background sits behind the whole stack, so no seam
  // can show between the band and the ticker when the page is zoomed in or out
  const renderBarStack = (ids, side) => {
    const bars = ids.filter((id) => id !== 'frames' && (id !== 'ticker' || settings.lockTickerToBottom));
    if (!bars.length) return null;
    return (
      <div style={{ backgroundColor: settings.tickerBackgroundColor || '#1e293b' }}>
        {bars.map((id) => (
          <div key={id}>{renderBar(id, side)}</div>
        ))}
      </div>
    );
  };

  const stageHeader = renderBarStack(barZones.above, 'above');
  const stageFooter = renderBarStack(barZones.below, 'below');

  // One bar, full width - whichever side is speaking fills it, so a stat about a bowler on
  // either side of the board reads in the same place
  const speakingSide = statSlots.left?.visible ? 'left' : statSlots.right?.visible ? 'right' : 'left';
  const statPopupElement = (
    <div className="flex items-stretch">
      <div style={{ flex: 1, minWidth: 0 }}>
        <StatsPopup
          message={statSlots[speakingSide]?.message || ''}
          isVisible={Boolean(statSlots[speakingSide]?.visible)}
          duration={(settings.statPopupDuration || 5) * 1000}
          onComplete={() => onHideStat(speakingSide)}
          customization={statStyle}
        />
      </div>
    </div>
  );

  const introBarElement = (
    <IntroBar
      message={introMessage}
      token={introToken}
      isVisible={showIntro}
      duration={(settings.statPopupDuration || 5) * 1000}
      onComplete={onHideIntro}
      customization={introStyle}
    />
  );

  return (
    <div className={className}>
      {/* An unlocked ticker moved above the board keeps its place in the flow */}
      {tickerInFlowAbove && <div className="mb-1">{renderTicker()}</div>}

      {/* The locked bars ride inside the stage so they wipe with it */}
      <div className="mb-1">
        <BroadcastStage
          scale={stageScale}
          phase={revealPhase}
          coverColor={settings.pageBackgroundColor || '#e2e8f0'}
          header={stageHeader}
          footer={stageFooter}
          overlay={settings.lockPopupToBottom && !settings.statOnTicker ? statPopupElement : null}
        >
          <BroadcastView
            games={gamesWithScores}
            matchFormat={matchFormat}
            settings={settings}
            visibleFrames={broadcastFrames}
            eventName={eventName}
            framesTop={barZones.above.includes('frames')}
            teamNames={teamNames}
            teamWls={teamWls}
            teamHandicaps={teamHandicaps}
            upGameIndexes={upGameIndexes}
            onFlipLaneStart={onFlipLaneStart}
          />
        </BroadcastStage>
      </div>

      {/* Ticker in the flow when it is not locked - a gap keeps it clear of the scoreboard */}
      {tickerInFlowBelow && <div className="mt-2 mb-1">{renderTicker()}</div>}

      {/* A locked popup already hangs off the bottom of the stage, and one riding the ticker
          has no bar of its own */}
      {!settings.lockPopupToBottom && !settings.statOnTicker && <div className="mb-1">{statPopupElement}</div>}

      {/* A slot of its own for the introductions, so playing one never moves the board */}
      {!settings.introOnTicker && <div className="mb-1">{introBarElement}</div>}
    </div>
  );
}
