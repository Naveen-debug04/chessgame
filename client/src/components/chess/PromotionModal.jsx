import React from 'react';

export default function PromotionModal({ isOpen, color = 'w', onSelect }) {
  if (!isOpen) return null;

  const pieces = [
    { type: 'q', name: 'Queen', icon: color === 'w' ? '♕' : '♛' },
    { type: 'r', name: 'Rook', icon: color === 'w' ? '♖' : '♜' },
    { type: 'b', name: 'Bishop', icon: color === 'w' ? '♗' : '♝' },
    { type: 'n', name: 'Knight', icon: color === 'w' ? '♘' : '♞' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm animate-fade-in">
      <div className="bg-verse-card border border-verse-emerald/40 rounded-3xl p-6 shadow-glass max-w-xs w-full text-center">
        <h3 className="text-base font-bold text-verse-ivory mb-1">Pawn Promotion</h3>
        <p className="text-xs text-verse-slate mb-5">Choose your desired piece</p>

        <div className="grid grid-cols-4 gap-2">
          {pieces.map((p) => (
            <button
              key={p.type}
              onClick={() => onSelect(p.type)}
              className="flex flex-col items-center justify-center p-3 rounded-2xl bg-verse-surface hover:bg-verse-emerald/20 border border-verse-border hover:border-verse-emerald transition-all group hover:scale-105 active:scale-95"
            >
              <span className="text-3xl select-none group-hover:scale-110 transition-transform">
                {p.icon}
              </span>
              <span className="text-[10px] font-semibold text-verse-slate group-hover:text-verse-emerald mt-1">
                {p.name}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
