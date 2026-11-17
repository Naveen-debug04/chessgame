import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import PlayerAvatar from '../components/ui/PlayerAvatar';
import RatingBadge from '../components/ui/RatingBadge';
import {
  Swords,
  Users2,
  Trophy,
  History,
  TrendingUp,
  Award,
  Zap,
  ArrowRight,
  Flame,
  Lightbulb
} from 'lucide-react';

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [history, setHistory] = useState([]);
  const [friends, setFriends] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboardData() {
      try {
        const [histRes, friendsRes] = await Promise.all([
          api.getHistory(5).catch(() => ({ games: [] })),
          api.getFriends().catch(() => ({ friends: [] }))
        ]);
        if (histRes.games) setHistory(histRes.games);
        if (friendsRes.friends) setFriends(friendsRes.friends);
      } catch (err) {
        console.warn('Dashboard data fetch error:', err);
      } finally {
        setLoading(false);
      }
    }
    loadDashboardData();
  }, []);

  const totalGames = (user?.gamesPlayed || 0);
  const winRate = totalGames > 0 ? Math.round(((user?.wins || 0) / totalGames) * 100) : 0;

  return (
    <div className="flex flex-col gap-8 pb-12">
      {/* 1. Header Banner */}
      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-verse-card via-verse-surface to-verse-navy border border-verse-border flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden shadow-xl">
        <div className="flex items-center gap-4">
          <PlayerAvatar avatar={user?.avatar} size="xl" isOnline={true} />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-verse-ivory">
                Welcome back, {user?.username}
              </h1>
              <span className="text-verse-emerald text-sm">✦</span>
            </div>
            <p className="text-xs text-verse-slate mt-0.5">{user?.bio || 'Ready for the next contest.'}</p>
            <div className="mt-2.5 flex items-center gap-2">
              <RatingBadge rating={user?.rating || 1200} title={user?.title} />
              <span className="text-[11px] font-mono text-verse-slate">
                Win Rate: <strong className="text-verse-emerald">{winRate}%</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Primary Action Buttons */}
        <div className="flex items-center gap-3 w-full md:w-auto">
          <Link
            to="/play"
            className="flex-1 md:flex-none px-5 py-3 rounded-2xl bg-verse-emerald hover:bg-verse-emeraldDark text-verse-navy font-bold text-xs uppercase tracking-wider transition-all shadow-emerald-glow flex items-center justify-center gap-2"
          >
            <Swords className="w-4 h-4" />
            <span>Play Now</span>
          </Link>
          <Link
            to="/rooms"
            className="flex-1 md:flex-none px-5 py-3 rounded-2xl bg-verse-surface hover:bg-verse-card border border-verse-border text-verse-ivory font-semibold text-xs transition-all flex items-center justify-center gap-2"
          >
            <Users2 className="w-4 h-4 text-verse-emerald" />
            <span>Play with Friend</span>
          </Link>
        </div>
      </div>

      {/* 2. Key Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-verse-card border border-verse-border flex flex-col gap-1">
          <span className="text-xs text-verse-slate font-medium">Rapid Rating</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black font-mono text-verse-ivory">{user?.rapidRating || user?.rating || 1200}</span>
            <span className="text-xs font-mono font-bold text-verse-emerald flex items-center">
              <TrendingUp className="w-3 h-3 mr-0.5" /> +16
            </span>
          </div>
          <span className="text-[10px] text-verse-slate/70">Peak: {user?.rating || 1200}</span>
        </div>

        <div className="p-5 rounded-2xl bg-verse-card border border-verse-border flex flex-col gap-1">
          <span className="text-xs text-verse-slate font-medium">Win / Loss / Draw</span>
          <div className="text-2xl font-black font-mono text-verse-ivory flex items-center gap-1.5">
            <span className="text-verse-emerald">{user?.wins || 0}</span>
            <span className="text-verse-slate text-sm font-normal">/</span>
            <span className="text-rose-400">{user?.losses || 0}</span>
            <span className="text-verse-slate text-sm font-normal">/</span>
            <span className="text-verse-gold">{user?.draws || 0}</span>
          </div>
          <span className="text-[10px] text-verse-slate/70">{totalGames} Total Matches</span>
        </div>

        <div className="p-5 rounded-2xl bg-verse-card border border-verse-border flex flex-col gap-1">
          <span className="text-xs text-verse-slate font-medium">Blitz Rating</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black font-mono text-verse-ivory">{user?.blitzRating || user?.rating || 1200}</span>
            <span className="text-xs font-mono text-verse-slate">3+0 / 5+3</span>
          </div>
          <span className="text-[10px] text-verse-slate/70">Standard Fast Arena</span>
        </div>

        <div className="p-5 rounded-2xl bg-verse-card border border-verse-border flex flex-col gap-1">
          <span className="text-xs text-verse-slate font-medium">Bullet Rating</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black font-mono text-verse-ivory">{user?.bulletRating || user?.rating || 1200}</span>
            <span className="text-xs font-mono text-verse-emerald flex items-center gap-0.5">
              <Zap className="w-3 h-3" /> 1+0
            </span>
          </div>
          <span className="text-[10px] text-verse-slate/70">Hyper Blitz</span>
        </div>
      </div>

      {/* 3. Main Split Section: Recent Games + Daily Puzzle & Social */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Recent Matches */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-verse-ivory flex items-center gap-2">
              <History className="w-4 h-4 text-verse-emerald" />
              <span>Recent Arena Matches</span>
            </h2>
            <Link to="/history" className="text-xs text-verse-emerald hover:underline">
              View All History
            </Link>
          </div>

          <div className="flex flex-col gap-2.5">
            {history.length === 0 ? (
              <div className="p-8 rounded-2xl bg-verse-card border border-verse-border text-center text-verse-slate text-xs">
                <p>No recent matches found.</p>
                <Link to="/play" className="mt-2 inline-block text-verse-emerald font-semibold hover:underline">
                  Start your first match now →
                </Link>
              </div>
            ) : (
              history.map((game, i) => {
                const currentUserId = user?.id || user?._id;
                const isWhite = game.whitePlayer?.id === currentUserId;
                const myColor = isWhite ? 'white' : 'black';
                const opponent = isWhite ? game.blackPlayer : game.whitePlayer;

                const won = game.result === myColor;
                const lost = (game.result === 'white' && !isWhite) || (game.result === 'black' && isWhite);

                return (
                  <div
                    key={game.id || game._id || i}
                    onClick={() => navigate(`/analysis/${game.id || game._id}`)}
                    className="p-3.5 rounded-2xl bg-verse-card border border-verse-border hover:border-verse-emerald/40 transition-all flex items-center justify-between cursor-pointer group"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs ${
                        won ? 'bg-verse-emerald/20 text-verse-emerald' : lost ? 'bg-rose-500/20 text-rose-400' : 'bg-verse-gold/20 text-verse-gold'
                      }`}>
                        {won ? 'W' : lost ? 'L' : 'D'}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-verse-ivory group-hover:text-verse-emerald transition-colors">
                            vs {opponent?.username || 'Opponent'}
                          </span>
                          <span className="text-[10px] text-verse-slate font-mono">({isWhite ? 'White' : 'Black'})</span>
                        </div>
                        <span className="text-[10px] text-verse-slate">
                          {game.timeControl?.name || 'Rapid'} • {game.moves?.length || 0} moves
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-[11px] font-mono text-verse-slate hidden sm:inline">
                        {game.terminationReason || 'Completed'}
                      </span>
                      <ArrowRight className="w-4 h-4 text-verse-slate group-hover:text-verse-emerald transition-transform group-hover:translate-x-1" />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Daily Puzzle + Online Friends */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          {/* Daily Puzzle Card */}
          <div className="p-5 rounded-3xl bg-verse-card border border-verse-border flex flex-col gap-3 relative overflow-hidden">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-verse-gold text-xs font-bold">
                <Lightbulb className="w-4 h-4" />
                <span>Daily Tactical Puzzle</span>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-verse-gold/15 text-verse-gold border border-verse-gold/30">
                +15 Rating
              </span>
            </div>

            <p className="text-xs text-verse-ivory font-semibold">
              Mate in 2 • White to move
            </p>
            <p className="text-[11px] text-verse-slate">
              Sacrifice the heavy piece to exploit the back-rank vulnerability.
            </p>

            <Link
              to="/analysis"
              className="mt-1 w-full py-2.5 rounded-xl bg-verse-surface hover:bg-verse-emerald/20 border border-verse-border hover:border-verse-emerald/40 text-verse-ivory hover:text-verse-emerald text-xs font-bold text-center transition-all"
            >
              Solve Daily Puzzle
            </Link>
          </div>

          {/* Online Friends Snippet */}
          <div className="p-5 rounded-3xl bg-verse-card border border-verse-border flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-mono uppercase font-bold text-verse-slate">
                Friends Arena ({friends.length})
              </h3>
              <Link to="/friends" className="text-[11px] text-verse-emerald hover:underline">
                Manage
              </Link>
            </div>

            {friends.length === 0 ? (
              <p className="text-xs text-verse-slate italic text-center py-4">
                No friends added yet. Challenge other players!
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {friends.slice(0, 4).map((f) => (
                  <div key={f.id || f._id} className="flex items-center justify-between p-2 rounded-xl bg-verse-surface/60">
                    <div className="flex items-center gap-2.5">
                      <PlayerAvatar avatar={f.avatar} size="sm" isOnline={f.status === 'online'} />
                      <span className="text-xs font-medium text-verse-ivory">{f.username}</span>
                    </div>
                    <Link
                      to="/rooms"
                      className="text-[10px] font-semibold text-verse-emerald hover:underline"
                    >
                      Challenge
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
