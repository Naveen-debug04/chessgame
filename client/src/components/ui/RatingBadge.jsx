import React from 'react';

export default function RatingBadge({ rating = 1200, title, size = 'sm' }) {
  return (
    <div className="inline-flex items-center gap-1 font-mono select-none">
      {title && (
        <span className="px-1 py-0.2 rounded bg-amber-400/15 text-amber-300 border border-amber-400/30 text-[10px] font-bold tracking-tight">
          {title}
        </span>
      )}
      <span className="text-xs text-verse-slate font-medium">
        ({rating})
      </span>
    </div>
  );
}
