import React, { useRef, useEffect } from 'react';
import { Copy, Check, Download } from 'lucide-react';

export default function MoveHistory({ moves = [], pgn = '' }) {
  const containerRef = useRef(null);
  const [copied, setCopied] = React.useState(false);

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [moves]);

  const copyPgn = () => {
    if (!pgn) return;
    navigator.clipboard.writeText(pgn);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const movePairs = [];
  for (let i = 0; i < moves.length; i += 2) {
    movePairs.push({
      num: Math.floor(i / 2) + 1,
      white: moves[i],
      black: moves[i + 1] || null
    });
  }

  return (
    <div className="flex flex-col h-full bg-verse-card rounded-2xl border border-verse-border overflow-hidden">
      <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-verse-border bg-verse-surface/50">
        <span className="text-xs font-mono font-bold tracking-wider uppercase text-verse-slate">
          Move History ({moves.length})
        </span>
        <button
          onClick={copyPgn}
          className="p-1 rounded-lg hover:bg-verse-surface text-verse-slate hover:text-verse-emerald transition-colors"
          title="Copy PGN"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-verse-emerald" /> : <Copy className="w-3.5 h-3.5" />}
        </button>
      </div>

      <div ref={containerRef} className="flex-1 overflow-y-auto p-2 space-y-1 font-mono text-xs">
        {movePairs.length === 0 ? (
          <div className="h-full flex items-center justify-center text-verse-slate/60 text-xs italic">
            Waiting for opening move...
          </div>
        ) : (
          movePairs.map((pair, idx) => (
            <div
              key={idx}
              className="grid grid-cols-7 py-1 px-2 rounded-lg hover:bg-verse-surface/50 transition-colors"
            >
              <span className="col-span-1 text-verse-slate/70 font-semibold">{pair.num}.</span>
              <span className="col-span-3 text-verse-ivory font-medium">{pair.white?.san}</span>
              <span className="col-span-3 text-verse-ivory/80">{pair.black ? pair.black.san : ''}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
