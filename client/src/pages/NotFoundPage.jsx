import React from 'react';
import { Link } from 'react-router-dom';
import { Swords, ArrowLeft } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="py-20 flex flex-col items-center text-center animate-fade-in">
      <div className="w-20 h-20 rounded-3xl bg-verse-card border border-verse-border flex items-center justify-center text-4xl mb-6 shadow-glass">
        ♟
      </div>
      <span className="font-mono text-sm font-bold text-verse-emerald uppercase tracking-widest mb-1">
        Error 404 • Square Not On Board
      </span>
      <h1 className="text-3xl sm:text-4xl font-black text-verse-ivory mb-3">
        Illegal Move: Square Off The Grid
      </h1>
      <p className="text-xs text-verse-slate max-w-sm mb-8">
        The coordinates you attempted to navigate to do not exist on the sixty-four squares of this arena.
      </p>

      <Link
        to="/dashboard"
        className="px-6 py-3 rounded-2xl bg-verse-emerald hover:bg-verse-emeraldDark text-verse-navy font-bold text-xs uppercase tracking-wider transition-all shadow-emerald-glow flex items-center gap-2"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Return to Dashboard</span>
      </Link>
    </div>
  );
}
