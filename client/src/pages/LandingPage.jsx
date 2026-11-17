import React from 'react';
import { Link } from 'react-router-dom';
import {
  Swords,
  Users2,
  Trophy,
  Zap,
  Sparkles,
  Shield,
  Clock,
  ArrowRight,
  CheckCircle2,
  Lock,
  ChevronRight
} from 'lucide-react';
import PlayerAvatar from '../components/ui/PlayerAvatar';
import RatingBadge from '../components/ui/RatingBadge';

export default function LandingPage() {
  const demoLeaderboard = [
    { rank: 1, username: 'AetherKnight', rating: 2340, title: 'GM', avatar: 'avatar-1' },
    { rank: 2, username: 'ValkyrieGambit', rating: 2185, title: 'IM', avatar: 'avatar-2' },
    { rank: 3, username: 'ShadowBishop', rating: 1940, title: 'CM', avatar: 'avatar-3' },
    { rank: 4, username: 'ZenithRook', rating: 1820, title: 'M', avatar: 'avatar-4' },
  ];

  return (
    <div className="flex flex-col gap-20 py-6 md:py-12">
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden rounded-3xl p-8 md:p-14 bg-gradient-to-br from-verse-card via-verse-surface to-verse-navy border border-verse-border shadow-2xl">
        {/* Glow orb */}
        <div className="absolute -top-32 -right-32 w-96 h-96 bg-verse-emerald/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -left-32 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 flex flex-col gap-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-verse-emerald/10 border border-verse-emerald/30 text-verse-emerald text-xs font-mono font-semibold w-fit">
              <span className="w-2 h-2 rounded-full bg-verse-emerald animate-ping" />
              <span>CHESSVERSE REAL-TIME ARENA</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-verse-ivory tracking-tight leading-[1.1]">
              Every move tells <br />
              <span className="bg-gradient-to-r from-verse-emerald via-teal-300 to-verse-ivory bg-clip-text text-transparent">
                a story.
              </span>
            </h1>

            <p className="text-verse-slate text-base sm:text-lg max-w-xl leading-relaxed">
              Step onto the sixty-four squares in a next-generation chess arena. Real-time competitive matchmaking, private duel rooms, server-authoritative clock synchronization, and deep post-game analysis.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to="/play"
                className="px-6 py-3.5 rounded-2xl bg-verse-emerald hover:bg-verse-emeraldDark text-verse-navy font-bold text-sm uppercase tracking-wider transition-all shadow-emerald-glow flex items-center gap-2 hover:scale-[1.02] active:scale-[0.98]"
              >
                <Swords className="w-4 h-4" />
                <span>Play Online</span>
              </Link>
              <Link
                to="/rooms"
                className="px-6 py-3.5 rounded-2xl bg-verse-surface hover:bg-verse-card border border-verse-border hover:border-verse-emerald/40 text-verse-ivory font-semibold text-sm transition-all flex items-center gap-2"
              >
                <Users2 className="w-4 h-4 text-verse-emerald" />
                <span>Play with a Friend</span>
              </Link>
            </div>

            {/* Quick trust metrics */}
            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-verse-border/60">
              <div>
                <p className="text-xl sm:text-2xl font-black font-mono text-verse-ivory">0.05s</p>
                <p className="text-[11px] text-verse-slate">Socket Sync Latency</p>
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-black font-mono text-verse-emerald">100%</p>
                <p className="text-[11px] text-verse-slate">Authoritative Moves</p>
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-black font-mono text-verse-ivory">FIDE</p>
                <p className="text-[11px] text-verse-slate">Elo Rating Calculation</p>
              </div>
            </div>
          </div>

          {/* Interactive Hero Chessboard Visual & Live Match Preview */}
          <div className="lg:col-span-5 relative">
            <div className="p-4 sm:p-5 rounded-3xl bg-verse-card/90 border border-verse-border shadow-glass backdrop-blur-xl">
              <div className="flex items-center justify-between pb-3 border-b border-verse-border/60 mb-3">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-verse-emerald animate-pulse" />
                  <span className="text-xs font-mono font-bold text-verse-ivory">FEATURED LIVE MATCH</span>
                </div>
                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-verse-surface text-verse-slate border border-verse-border">
                  Live Preview (Demo)
                </span>
              </div>

              {/* Opponent Card */}
              <div className="flex items-center justify-between p-2 rounded-xl bg-verse-surface/60 mb-2">
                <div className="flex items-center gap-2.5">
                  <PlayerAvatar avatar="avatar-2" size="sm" isOnline={true} />
                  <div>
                    <span className="text-xs font-bold text-verse-ivory block">ValkyrieGambit</span>
                    <RatingBadge rating={2185} title="IM" size="sm" />
                  </div>
                </div>
                <div className="font-mono text-xs font-bold px-2 py-1 rounded-lg bg-verse-card border border-verse-border text-verse-slate">
                  02:44
                </div>
              </div>

              {/* Board Miniature representation */}
              <div className="relative aspect-square rounded-2xl overflow-hidden border border-verse-border shadow-inner grid grid-cols-8 grid-rows-8 text-[11px] font-serif select-none">
                {Array.from({ length: 64 }).map((_, i) => {
                  const row = Math.floor(i / 8);
                  const col = i % 8;
                  const isDark = (row + col) % 2 === 1;

                  // Sample position pieces: Italian Game
                  let piece = '';
                  if (i === 4) piece = '♚';
                  if (i === 60) piece = '♔';
                  if (i === 28) piece = '♟';
                  if (i === 36) piece = '♙';
                  if (i === 45) piece = '♘';
                  if (i === 34) piece = '♗';
                  if (i === 18) piece = '♞';

                  return (
                    <div
                      key={i}
                      className={`flex items-center justify-center font-bold ${
                        isDark ? 'bg-[#1A5341] text-verse-ivory' : 'bg-[#E2E8F0] text-verse-navy'
                      } ${i === 36 || i === 28 ? 'ring-2 ring-verse-emerald/50 inset-0' : ''}`}
                    >
                      {piece}
                    </div>
                  );
                })}
              </div>

              {/* Player Card */}
              <div className="flex items-center justify-between p-2 rounded-xl bg-verse-surface/60 mt-2">
                <div className="flex items-center gap-2.5">
                  <PlayerAvatar avatar="avatar-1" size="sm" isOnline={true} />
                  <div>
                    <span className="text-xs font-bold text-verse-ivory block">AetherKnight</span>
                    <RatingBadge rating={2340} title="GM" size="sm" />
                  </div>
                </div>
                <div className="font-mono text-xs font-bold px-2 py-1 rounded-lg bg-verse-emerald/20 border border-verse-emerald text-verse-emerald">
                  03:12
                </div>
              </div>

              <div className="mt-3 text-center">
                <Link
                  to="/play"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-verse-emerald hover:underline"
                >
                  <span>Launch this arena now</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Platform Feature Pillars */}
      <section className="flex flex-col gap-8">
        <div className="text-center max-w-2xl mx-auto flex flex-col gap-2">
          <p className="text-xs font-mono font-bold text-verse-emerald uppercase tracking-widest">
            A New Standard For The Royal Game
          </p>
          <h2 className="text-3xl font-extrabold text-verse-ivory">
            Engineered for Competitive Grandmasters & Enthusiasts
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="p-6 rounded-3xl bg-verse-card border border-verse-border hover:border-verse-emerald/40 transition-all flex flex-col gap-3 group">
            <div className="w-12 h-12 rounded-2xl bg-verse-emerald/15 border border-verse-emerald/30 text-verse-emerald flex items-center justify-center group-hover:scale-110 transition-transform">
              <Zap className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-verse-ivory">Real-Time Multiplayer</h3>
            <p className="text-xs text-verse-slate leading-relaxed">
              Instant matchmaking with rating brackets across Bullet, Blitz, Rapid, and Untimed formats. Reconnect recovery ensures you never lose a game to a temporary signal drop.
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-verse-card border border-verse-border hover:border-verse-emerald/40 transition-all flex flex-col gap-3 group">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Lock className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-verse-ivory">Private Duel Rooms</h3>
            <p className="text-xs text-verse-slate leading-relaxed">
              Create instant custom private rooms with shareable 6-character room codes. Configure custom color preferences, time controls, and invite friends or spectators.
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-verse-card border border-verse-border hover:border-verse-emerald/40 transition-all flex flex-col gap-3 group">
            <div className="w-12 h-12 rounded-2xl bg-verse-gold/15 border border-verse-gold/30 text-verse-gold flex items-center justify-center group-hover:scale-110 transition-transform">
              <Shield className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-verse-ivory">Authoritative Validation</h3>
            <p className="text-xs text-verse-slate leading-relaxed">
              Every single move is validated on the backend engine. En passant, castling, promotion, checkmate, stalemate, and threefold repetition are strictly enforced.
            </p>
          </div>
        </div>
      </section>

      {/* 3. Leaderboard Teaser Section */}
      <section className="p-8 rounded-3xl bg-verse-card border border-verse-border flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold text-verse-ivory">CHESSVERSE Champions Leaderboard</h3>
            <p className="text-xs text-verse-slate">Top ranked tacticians in the arena</p>
          </div>
          <Link
            to="/leaderboard"
            className="text-xs font-semibold text-verse-emerald hover:underline flex items-center gap-1"
          >
            <span>View Full Leaderboard</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {demoLeaderboard.map((player) => (
            <div
              key={player.rank}
              className="p-4 rounded-2xl bg-verse-surface border border-verse-border flex items-center gap-3.5 hover:border-verse-emerald/30 transition-all"
            >
              <span className="font-mono text-lg font-black text-verse-slate w-6">
                #{player.rank}
              </span>
              <PlayerAvatar avatar={player.avatar} size="md" isOnline={true} />
              <div className="flex flex-col">
                <span className="text-xs font-bold text-verse-ivory">{player.username}</span>
                <RatingBadge rating={player.rating} title={player.title} />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Footer */}
      <footer className="pt-10 border-t border-verse-border/60 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-verse-slate font-mono">
        <div className="flex items-center gap-2">
          <span className="font-bold text-verse-ivory">CHESSVERSE</span>
          <span>•</span>
          <span>Every move tells a story.</span>
        </div>
        <div className="flex items-center gap-4">
          <Link to="/play" className="hover:text-verse-emerald transition-colors">Play</Link>
          <Link to="/rooms" className="hover:text-verse-emerald transition-colors">Rooms</Link>
          <Link to="/leaderboard" className="hover:text-verse-emerald transition-colors">Leaderboard</Link>
          <Link to="/settings" className="hover:text-verse-emerald transition-colors">Settings</Link>
        </div>
      </footer>
    </div>
  );
}
