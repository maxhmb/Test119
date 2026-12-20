import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Copy, Check, ExternalLink, QrCode, Radio } from 'lucide-react';
import { getPublicOrigin } from '@/lib/liveSession';

// The streamer's own permanent address, and the code a second phone scans to score. Neither
// one changes from game to game, so the browser source in Streamlabs is set up once. Both point
// at the published app, so a phone that scans the code never meets a login screen.
export default function LiveBroadcastPanel({ liveKey, publishedAt = null }) {
  const [copied, setCopied] = useState('');

  const origin = getPublicOrigin();
  const broadcastUrl = liveKey ? `${origin}/broadcast/${liveKey}` : '';
  const scoreUrl = liveKey ? `${origin}/score/${liveKey}` : '';
  const qrSrc = scoreUrl
    ? `https://api.qrserver.com/v1/create-qr-code/?size=360x360&margin=8&data=${encodeURIComponent(scoreUrl)}`
    : '';

  const copy = async (value, which) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(which);
      setTimeout(() => setCopied(''), 2000);
    } catch {
      setCopied('');
    }
  };

  return (
    <div className="space-y-4 pt-2">
      <div>
        <h2 className="text-base font-bold text-slate-800">Mobile Live Broadcast</h2>
        <p className="mt-1 text-xs text-slate-500">
          Broadcast a game from two phones. This phone keeps the scoreboard, the second phone
          scores, and the overlay goes out live.
        </p>
      </div>

      <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
        <div className="flex items-center gap-1.5">
          <Radio className="w-3.5 h-3.5 text-slate-500" />
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Broadcast URL</p>
        </div>
        <p className="mt-1 text-[11px] text-slate-500">
          Permanent. Add it once as a Browser Source in Streamlabs Mobile (16:9) and it keeps
          showing every game you start.
        </p>
        <div className="mt-2 flex items-center gap-1.5">
          <input
            readOnly
            value={broadcastUrl}
            onFocus={(event) => event.target.select()}
            className="min-w-0 flex-1 rounded-md border border-slate-200 bg-white px-2 py-1.5 text-[11px] text-slate-700"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 px-2"
            onClick={() => copy(broadcastUrl, 'url')}
            disabled={!broadcastUrl}
          >
            {copied === 'url' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 px-2"
            onClick={() => window.open(broadcastUrl, '_blank')}
            disabled={!broadcastUrl}
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-3">
        <div className="flex items-center gap-1.5">
          <QrCode className="w-3.5 h-3.5 text-slate-500" />
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Scorekeeper</p>
        </div>
        <p className="mt-1 text-[11px] text-slate-500">
          Scan this with the second phone to open the scoring screen for this game.
        </p>
        {qrSrc ? (
          <div className="mt-2 flex flex-col items-center gap-2">
            <img
              src={qrSrc}
              alt="Scorekeeper QR code"
              width={168}
              height={168}
              className="rounded-md border border-slate-200 bg-white p-1"
            />
            <p className="break-all text-center text-[10px] text-slate-400">{scoreUrl}</p>
          </div>
        ) : (
          <p className="mt-2 text-[11px] text-slate-400">Preparing your link…</p>
        )}
      </div>

      <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
        <div className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
          <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
            {publishedAt ? 'Live' : 'Going live…'}
          </p>
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-emerald-900/70">
          The broadcast follows this board on its own — every score, name, handicap, match change
          and colour shows up the moment you make it. There is nothing to send.
        </p>
        {publishedAt && (
          <p className="mt-1 text-[10px] text-emerald-900/50">
            Live since {publishedAt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
          </p>
        )}
      </div>
    </div>
  );
}
