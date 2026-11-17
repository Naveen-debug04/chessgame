import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Trophy, RotateCcw, Sparkles, X } from 'lucide-react';
import soundService from '../../services/sound';

export default function GameResultModal({
  isOpen,
  result,
  terminationReason,
  ratingChanges,
  playerColor,
  onRematch,
  onAnalyze,
  onClose
}) {
  if (!isOpen) return null;

  const isWhiteWin = result === 'white';
  const isBlackWin = result === 'black';
  const isDraw = result === 'draw';

  const userWon = (isWhiteWin && playerColor === 'white') || (isBlackWin && playerColor === 'black');
  const userLost = (isWhiteWin && playerColor === 'black') || (isBlackWin && playerColor === 'white');

  useEffect(() => {
    if (userWon) {
      soundService.playVictory();
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 }
      });
    } else if (userLost) {
      soundService.playDefeat();
    }
  }, [userWon, userLost]);

  const ratingDiff = playerColor === 'white'
    ? ratingChanges?.white?.diff
    : playerColor === 'black'
    ? ratingChanges?.black?.diff
    : null;

  const getReasonText = (reason) => {
    switch (reason) {
      case 'checkmate': return 'By Checkmate';
      case 'resignation': return 'By Resignation';
      case 'timeout': return 'By Timeout (Flag Fall)';
      case 'stalemate': return 'By Stalemate';
      case 'threefold_repetition': return 'By Threefold Repetition';
      case 'insufficient_material': return 'By Insufficient Material';
      case 'draw_agreement': return 'By Mutual Agreement';
      default: return '';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 animate-fade-in">
      <div className="bg-verse-card border border-verse-border rounded-3xl p-6 sm:p-8 max-w-sm w-full text-center relative shadow-glass overflow-hidden">
        {/* Glow backdrop */}
        <div className={`absolute -top-24 left-1/2 -translate-x-1/2 w-48 h-48 rounded-full blur-3xl opacity-30 pointer-events-none ${
          userWon ? 'bg-verse-emerald' : userLost ? 'bg-rose-500' : 'bg-verse-gold'
        }`} />

        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-verse-slate hover:text-verse-ivory transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex justify-center mb-4">
          <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-3xl shadow-lg border ${
            userWon
              ? 'bg-verse-emerald/20 border-verse-emerald text-verse-emerald'
              : userLost
              ? 'bg-rose-500/20 border-rose-500 text-rose-400'
              : 'bg-verse-gold/20 border-verse-gold text-verse-gold'
          }`}>
            {userWon ? <Trophy className="w-8 h-8" /> : userLost ? '⚔️' : '🤝'}
          </div>
        </div>

        <h2 className="text-xl sm:text-2xl font-black text-verse-ivory uppercase tracking-wide">
          {userWon ? 'Victory!' : userLost ? 'Defeat' : isDraw ? 'Draw' : `${result.toUpperCase()} Won`}
        </h2>

        <p className="text-xs font-medium text-verse-slate mt-1">
          {getReasonText(terminationReason)}
        </p>

        {ratingDiff !== null && ratingDiff !== undefined && (
          <div className="my-5 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-verse-surface border border-verse-border">
            <span className="text-xs text-verse-slate">Elo Rating:</span>
            <span className={`text-xs font-mono font-bold ${ratingDiff >= 0 ? 'text-verse-emerald' : 'text-rose-400'}`}>
              {ratingDiff >= 0 ? `+${ratingDiff}` : ratingDiff}
            </span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5 mt-4">
          <button
            onClick={onRematch}
            className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-verse-emerald hover:bg-verse-emeraldDark text-verse-navy font-bold text-xs uppercase tracking-wider transition-all shadow-emerald-glow"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Rematch</span>
          </button>
          <button
            onClick={onAnalyze}
            className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-verse-surface hover:bg-verse-card border border-verse-border hover:border-verse-emerald/30 text-verse-ivory font-semibold text-xs transition-all"
          >
            <Sparkles className="w-3.5 h-3.5 text-verse-emerald" />
            <span>Analyze</span>
          </button>
        </div>
      </div>
    </div>
  );
}
