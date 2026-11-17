import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import PlayerAvatar from '../components/ui/PlayerAvatar';
import RatingBadge from '../components/ui/RatingBadge';
import { Trophy, Search, Flame, Zap, Clock, Shield } from 'lucide-react';

export default function LeaderboardPage() {
  const [leaderboard, setLeaderboard] = useState([]);
  const [timeControlFilter, setTimeControlFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchLeaderboard() {
      setLoading(true);
      try {
        const res = await api.getLeaderboard(timeControlFilter);
        if (res.leaderboard) setLeaderboard(res.leaderboard);
      } catch (err) {
        console.warn('Leaderboard error:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchLeaderboard();
  }, [timeControlFilter]);

  const filtered = leaderboard.filter((u) =>
    u.username.toLowerCase().includes(searchTerm.toLowerCase().trim())
  );

  return (
    <div className="flex flex-col gap-8 max-w-5xl mx-auto pb-12 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-verse-gold text-xs font-mono font-bold uppercase tracking-wider">
            <Trophy className="w-4 h-4" />
            <span>Grandmaster Standings</span>
          </div>
          <h1 className="text-3xl font-black text-verse-ivory">CHESSVERSE Leaderboard</h1>
          <p className="text-xs text-verse-slate">
            The global rankings calculated with authoritative FIDE-aligned Elo.
          </p>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-verse-slate absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search leaderboard..."
            className="w-full bg-verse-card border border-verse-border rounded-xl pl-10 pr-4 py-2 text-xs text-verse-ivory placeholder-verse-slate/50 focus:outline-none focus:border-verse-emerald"
          />
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {[
          { id: 'all', label: 'All Arenas', icon: Shield },
          { id: 'rapid', label: 'Rapid 10+0', icon: Clock },
          { id: 'blitz', label: 'Blitz 3+0', icon: Flame },
          { id: 'bullet', label: 'Bullet 1+0', icon: Zap }
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setTimeControlFilter(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all border ${
                timeControlFilter === tab.id
                  ? 'bg-verse-emerald/20 border-verse-emerald text-verse-emerald shadow-emerald-glow'
                  : 'bg-verse-card border-verse-border text-verse-slate hover:text-verse-ivory'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Leaderboard Table */}
      <div className="p-4 sm:p-6 rounded-3xl bg-verse-card border border-verse-border shadow-glass overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-verse-border text-[11px] font-mono font-bold uppercase text-verse-slate tracking-wider">
              <th className="py-3 px-3 w-16">Rank</th>
              <th className="py-3 px-3">Player</th>
              <th className="py-3 px-3">Rating</th>
              <th className="py-3 px-3 hidden sm:table-cell">W / L / D</th>
              <th className="py-3 px-3 hidden md:table-cell">Win Rate</th>
              <th className="py-3 px-3 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-verse-border/50 text-xs">
            {filtered.map((player) => {
              const isFirst = player.rank === 1;
              const isSecond = player.rank === 2;
              const isThird = player.rank === 3;

              const total = player.gamesPlayed || 0;
              const winPct = total > 0 ? Math.round(((player.wins || 0) / total) * 100) : 0;

              return (
                <tr
                  key={player.id || player._id}
                  className="hover:bg-verse-surface/50 transition-colors"
                >
                  <td className="py-3.5 px-3 font-mono font-black">
                    {isFirst ? (
                      <span className="w-7 h-7 rounded-xl bg-verse-gold/20 text-verse-gold border border-verse-gold/40 flex items-center justify-center text-xs shadow-gold-glow">
                        1
                      </span>
                    ) : isSecond ? (
                      <span className="w-7 h-7 rounded-xl bg-slate-400/20 text-slate-300 border border-slate-400/40 flex items-center justify-center text-xs">
                        2
                      </span>
                    ) : isThird ? (
                      <span className="w-7 h-7 rounded-xl bg-amber-700/20 text-amber-500 border border-amber-700/40 flex items-center justify-center text-xs">
                        3
                      </span>
                    ) : (
                      <span className="text-verse-slate pl-2">#{player.rank}</span>
                    )}
                  </td>

                  <td className="py-3.5 px-3">
                    <Link
                      to={`/profile/${player.id || player._id}`}
                      className="flex items-center gap-3 group"
                    >
                      <PlayerAvatar
                        avatar={player.avatar}
                        size="md"
                        isOnline={player.status === 'online'}
                      />
                      <div>
                        <span className="font-bold text-verse-ivory group-hover:text-verse-emerald transition-colors block">
                          {player.username}
                        </span>
                        <span className="text-[10px] text-verse-slate font-mono">{player.title || 'Contender'}</span>
                      </div>
                    </Link>
                  </td>

                  <td className="py-3.5 px-3 font-mono font-black text-verse-ivory text-sm">
                    {player.rating}
                  </td>

                  <td className="py-3.5 px-3 font-mono text-[11px] text-verse-slate hidden sm:table-cell">
                    <span className="text-verse-emerald font-bold">{player.wins || 0}</span> /{' '}
                    <span className="text-rose-400">{player.losses || 0}</span> /{' '}
                    <span className="text-verse-gold">{player.draws || 0}</span>
                  </td>

                  <td className="py-3.5 px-3 font-mono text-xs text-verse-emerald font-semibold hidden md:table-cell">
                    {winPct}%
                  </td>

                  <td className="py-3.5 px-3 text-right">
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-mono uppercase px-2 py-0.5 rounded-full border ${
                        player.status === 'online'
                          ? 'bg-verse-emerald/15 text-verse-emerald border-verse-emerald/30'
                          : 'bg-verse-surface text-verse-slate border-verse-border'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          player.status === 'online' ? 'bg-verse-emerald animate-pulse' : 'bg-verse-slate'
                        }`}
                      />
                      <span>{player.status === 'online' ? 'Online' : 'Offline'}</span>
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
