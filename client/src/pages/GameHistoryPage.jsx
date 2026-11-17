import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { History, Sparkles, ArrowRight, Download, Calendar, Swords } from 'lucide-react';
import PlayerAvatar from '../components/ui/PlayerAvatar';

export default function GameHistoryPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadHistory() {
      try {
        const res = await api.getHistory(30);
        if (res.games) setGames(res.games);
      } catch (err) {
        console.warn('History fetch error:', err);
      } finally {
        setLoading(false);
      }
    }
    loadHistory();
  }, []);

  const downloadPgn = (game) => {
    const element = document.createElement('a');
    const file = new Blob([game.pgn || ''], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = `chessverse_${game.id || game._id}.pgn`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div className="flex flex-col gap-8 max-w-5xl mx-auto pb-12 animate-fade-in">
      <div className="flex flex-col gap-2">
        <div className="inline-flex items-center gap-2 text-verse-emerald text-xs font-mono font-bold uppercase tracking-wider">
          <History className="w-4 h-4" />
          <span>Match Archive</span>
        </div>
        <h1 className="text-3xl font-black text-verse-ivory">Game History</h1>
        <p className="text-xs text-verse-slate">
          Every completed match recorded with full move trees and PGN accuracy.
        </p>
      </div>

      <div className="flex flex-col gap-3">
        {games.length === 0 ? (
          <div className="p-12 rounded-3xl bg-verse-card border border-verse-border text-center text-xs text-verse-slate">
            <Swords className="w-8 h-8 text-verse-slate/40 mx-auto mb-2" />
            <p>No completed games found in your account.</p>
            <button
              onClick={() => navigate('/play')}
              className="mt-3 px-4 py-2 rounded-xl bg-verse-emerald text-verse-navy font-bold text-xs uppercase hover:bg-verse-emeraldDark"
            >
              Play your first match
            </button>
          </div>
        ) : (
          games.map((g) => {
            const currentUserId = user?.id || user?._id;
            const isWhite = g.whitePlayer?.id === currentUserId;
            const myColor = isWhite ? 'white' : 'black';
            const opponent = isWhite ? g.blackPlayer : g.whitePlayer;

            const isWin = g.result === myColor;
            const isLoss = (g.result === 'white' && !isWhite) || (g.result === 'black' && isWhite);
            const isDraw = g.result === 'draw';

            const gameDate = new Date(g.completedAt || g.createdAt).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric'
            });

            return (
              <div
                key={g.id || g._id}
                className="p-4 sm:p-5 rounded-2xl bg-verse-card border border-verse-border hover:border-verse-emerald/40 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 group"
              >
                <div className="flex items-center gap-4">
                  {/* Result Indicator Badge */}
                  <div
                    className={`w-10 h-10 rounded-2xl flex items-center justify-center font-black text-sm select-none border ${
                      isWin
                        ? 'bg-verse-emerald/20 border-verse-emerald text-verse-emerald shadow-emerald-glow'
                        : isLoss
                        ? 'bg-rose-500/20 border-rose-500 text-rose-400'
                        : 'bg-verse-gold/20 border-verse-gold text-verse-gold'
                    }`}
                  >
                    {isWin ? 'W' : isLoss ? 'L' : 'D'}
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-verse-ivory">
                        vs {opponent?.username || 'Opponent'}
                      </span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-verse-surface border border-verse-border text-verse-slate">
                        {isWhite ? 'White' : 'Black'}
                      </span>
                      <span className="text-xs font-mono text-verse-slate">
                        ({opponent?.rating || 1200})
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-[11px] text-verse-slate mt-0.5 font-mono">
                      <span>{g.timeControl?.name || 'Rapid'}</span>
                      <span>•</span>
                      <span>{g.moves?.length || 0} moves</span>
                      <span>•</span>
                      <span>{g.terminationReason || 'Completed'}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end border-t sm:border-t-0 pt-3 sm:pt-0 border-verse-border/60">
                  <span className="text-[11px] font-mono text-verse-slate flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{gameDate}</span>
                  </span>

                  <div className="flex items-center gap-2">
                    {g.pgn && (
                      <button
                        onClick={() => downloadPgn(g)}
                        className="p-2 rounded-xl bg-verse-surface hover:bg-verse-card border border-verse-border text-verse-slate hover:text-verse-emerald transition-colors"
                        title="Download PGN"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      onClick={() => navigate(`/analysis/${g.id || g._id}`)}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-verse-surface hover:bg-verse-emerald/20 border border-verse-border hover:border-verse-emerald/40 text-xs font-bold text-verse-ivory hover:text-verse-emerald transition-all"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-verse-emerald" />
                      <span>Review</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
