import React from 'react';
import { Clock } from 'lucide-react';

export default function ChessClock({ timeLeftMs = 600000, isActive = false, playerColor = 'white' }) {
  const totalSeconds = Math.max(0, Math.floor(timeLeftMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const tenths = Math.floor((timeLeftMs % 1000) / 100);

  const isLowTime = totalSeconds < 30;
  const isCritical = totalSeconds < 10;

  const formattedTime =
    isCritical
      ? `${minutes}:${seconds < 10 ? '0' : ''}${seconds}.${tenths}`
      : `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;

  return (
    <div
      className={`flex items-center gap-2 px-3 py-1.5 rounded-lg font-mono select-none transition-colors border ${
        isActive
          ? isCritical
            ? 'bg-rose-950/40 border-rose-500 text-rose-400 font-bold'
            : isLowTime
            ? 'bg-amber-950/40 border-amber-500 text-amber-400 font-bold'
            : 'bg-verse-emerald/15 border-verse-emerald text-verse-emerald font-bold'
          : 'bg-verse-surface border-verse-border text-verse-slate font-medium'
      }`}
    >
      <Clock className="w-3.5 h-3.5" />
      <span className="text-sm md:text-base font-bold tracking-tight">
        {formattedTime}
      </span>
    </div>
  );
}
