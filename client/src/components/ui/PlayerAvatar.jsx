import React from 'react';

const AVATAR_COLORS = {
  'avatar-1': 'from-emerald-500 to-teal-700 text-white',
  'avatar-2': 'from-indigo-600 to-purple-800 text-white',
  'avatar-3': 'from-amber-400 to-yellow-600 text-stone-900',
  'avatar-4': 'from-rose-500 to-pink-700 text-white',
  'avatar-5': 'from-cyan-400 to-blue-600 text-white',
  'avatar-6': 'from-emerald-400 to-emerald-600 text-stone-900'
};

const AVATAR_ICONS = {
  'avatar-1': '♞', // Knight
  'avatar-2': '♛', // Queen
  'avatar-3': '♜', // Rook
  'avatar-4': '♝', // Bishop
  'avatar-5': '♟', // Pawn
  'avatar-6': '♚'  // King
};

export default function PlayerAvatar({ avatar = 'avatar-1', username = 'Player', size = 'md', isOnline, className = '' }) {
  const sizeClasses = {
    sm: 'w-7 h-7 text-xs',
    md: 'w-9 h-9 text-base',
    lg: 'w-12 h-12 text-xl',
    xl: 'w-16 h-16 text-2xl',
    '2xl': 'w-20 h-20 text-3xl'
  };

  const bgGrad = AVATAR_COLORS[avatar] || AVATAR_COLORS['avatar-1'];
  const icon = AVATAR_ICONS[avatar] || '♞';

  return (
    <div className={`relative inline-flex items-center justify-center shrink-0 ${className}`}>
      <div
        className={`${sizeClasses[size] || sizeClasses.md} rounded-xl bg-gradient-to-tr ${bgGrad} flex items-center justify-center font-bold shadow-md select-none border border-white/20`}
        title={username}
      >
        <span>{icon}</span>
      </div>

      {isOnline !== undefined && (
        <span
          className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-verse-navy ${
            isOnline ? 'bg-verse-emerald animate-pulse' : 'bg-verse-slate/60'
          }`}
          title={isOnline ? 'Online' : 'Offline'}
        />
      )}
    </div>
  );
}
