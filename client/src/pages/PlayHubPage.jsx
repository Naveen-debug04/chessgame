import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../services/api';
import { useToast } from '../components/ui/ToastProvider';
import PlayerAvatar from '../components/ui/PlayerAvatar';
import RatingBadge from '../components/ui/RatingBadge';
import {
  Zap,
  Flame,
  Clock,
  Infinity as InfinityIcon,
  Bot,
  DoorOpen,
  Swords,
  Play,
  Users,
  RefreshCw,
  Loader2,
  ChevronRight
} from 'lucide-react';

const TIME_CONTROLS = [
  { id: 'bullet_1', label: '1 min', sub: 'Bullet', name: 'Bullet 1+0', type: 'bullet', initialSeconds: 60, incrementSeconds: 0, icon: Zap },
  { id: 'blitz_3', label: '3 min', sub: 'Blitz', name: 'Blitz 3+0', type: 'blitz', initialSeconds: 180, incrementSeconds: 0, icon: Flame },
  { id: 'blitz_5_3', label: '5 min', sub: 'Blitz', name: 'Blitz 5+3', type: 'blitz', initialSeconds: 300, incrementSeconds: 3, icon: Flame },
  { id: 'rapid_10', label: '10 min', sub: 'Rapid', name: 'Rapid 10+0', type: 'rapid', initialSeconds: 600, incrementSeconds: 0, icon: Clock, popular: true },
  { id: 'rapid_15_10', label: '15 min', sub: 'Rapid', name: 'Rapid 15+10', type: 'rapid', initialSeconds: 900, incrementSeconds: 10, icon: Clock },
  { id: 'untimed', label: 'Casual', sub: 'Untimed', name: 'Untimed Casual', type: 'untimed', initialSeconds: 0, incrementSeconds: 0, icon: InfinityIcon },
];

export default function PlayHubPage() {
  const navigate = useNavigate();
  const { success, error: toastError } = useToast();

  const [selectedTc, setSelectedTc] = useState(TIME_CONTROLS[3]); // Rapid 10+0
  const [startingMatch, setStartingMatch] = useState(false);
  const [startingBot, setStartingBot] = useState(false);
  const [challengingId, setChallengingId] = useState(null);

  const [onlinePlayers, setOnlinePlayers] = useState([]);
  const [loadingPlayers, setLoadingPlayers] = useState(true);

  const fetchOnlinePlayers = async () => {
    setLoadingPlayers(true);
    try {
      const res = await api.getOnlinePlayers();
      if (res.success && Array.isArray(res.players)) {
        setOnlinePlayers(res.players);
      }
    } catch (err) {
      console.warn('Could not load online players:', err.message);
    } finally {
      setLoadingPlayers(false);
    }
  };

  useEffect(() => {
    fetchOnlinePlayers();
    const timer = setInterval(fetchOnlinePlayers, 25000);
    return () => clearInterval(timer);
  }, []);

  // Quick Play Online (Matchmaking)
  const handlePlayOnline = async () => {
    setStartingMatch(true);
    try {
      // Direct fast challenge to an available online player or matchmaking
      const candidate = onlinePlayers.length > 0
        ? onlinePlayers[Math.floor(Math.random() * Math.min(4, onlinePlayers.length))]
        : null;

      const res = await api.challengePlayer({
        opponentId: candidate?.id,
        opponentUsername: candidate?.username,
        opponentRating: candidate?.rating,
        opponentAvatar: candidate?.avatar,
        opponentTitle: candidate?.title,
        timeControl: selectedTc
      });

      if (res.success && res.gameId) {
        success(`Opponent found: ${res.opponent?.username || 'Challenger'}`);
        navigate(`/game/${res.gameId}`, {
          state: {
            playerColor: res.color,
            opponent: res.opponent,
            timeControl: res.timeControl
          }
        });
      } else {
        navigate('/matchmaking', { state: { timeControl: selectedTc } });
      }
    } catch {
      navigate('/matchmaking', { state: { timeControl: selectedTc } });
    } finally {
      setStartingMatch(false);
    }
  };

  // Play vs Computer Bot
  const handlePlayBot = async () => {
    setStartingBot(true);
    try {
      const res = await api.createBotMatch({ difficulty: 'Grandmaster', timeControl: selectedTc });
      if (res.success && res.gameId) {
        navigate(`/game/${res.gameId}`, { state: { playerColor: 'white' } });
      }
    } catch {
      toastError('Could not start bot match.');
    } finally {
      setStartingBot(false);
    }
  };

  // Direct challenge against a specific online player
  const handleChallenge = async (player) => {
    setChallengingId(player.id);
    try {
      const res = await api.challengePlayer({
        opponentId: player.id,
        opponentUsername: player.username,
        opponentRating: player.rating,
        opponentAvatar: player.avatar,
        opponentTitle: player.title,
        timeControl: selectedTc
      });

      if (res.success && res.gameId) {
        success(`Match ready against ${player.username}`);
        navigate(`/game/${res.gameId}`, {
          state: {
            playerColor: res.color,
            opponent: res.opponent,
            timeControl: res.timeControl
          }
        });
      }
    } catch (err) {
      toastError(err.message || 'Could not start match.');
    } finally {
      setChallengingId(null);
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto pb-12 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold text-verse-ivory">Play Chess</h1>
        <p className="text-sm text-verse-slate">
          Choose a time format, start an online match, or challenge active players.
        </p>
      </div>

      {/* Main Play Card: Clean, High-Contrast & Simple */}
      <div className="bg-verse-card border border-verse-border rounded-xl p-5 sm:p-6 flex flex-col gap-5 shadow-card">
        {/* Format Selector Pills */}
        <div>
          <span className="text-xs font-semibold text-verse-slate uppercase tracking-wider block mb-2.5">
            Select Time Format
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
            {TIME_CONTROLS.map((tc) => {
              const isSelected = selectedTc.id === tc.id;
              const Icon = tc.icon;
              return (
                <button
                  key={tc.id}
                  onClick={() => setSelectedTc(tc)}
                  className={`p-3 rounded-lg border text-left transition-all flex flex-col justify-between h-20 ${
                    isSelected
                      ? 'bg-verse-surface border-verse-emerald text-verse-ivory'
                      : 'bg-verse-charcoal border-verse-border text-verse-slate hover:text-verse-ivory hover:border-verse-borderHover'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <Icon className={`w-4 h-4 ${isSelected ? 'text-verse-emerald' : 'text-verse-slate'}`} />
                    {tc.popular && (
                      <span className="text-[10px] font-medium text-verse-emerald bg-verse-emerald/10 px-1.5 py-0.5 rounded">
                        Popular
                      </span>
                    )}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-verse-ivory leading-tight">{tc.label}</div>
                    <div className="text-[11px] text-verse-slate">{tc.sub}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Primary Action Row */}
        <div className="flex flex-col sm:flex-row items-center gap-3 pt-2 border-t border-verse-border">
          <button
            onClick={handlePlayOnline}
            disabled={startingMatch}
            className="w-full sm:flex-1 py-3 px-4 rounded-lg bg-verse-emerald hover:bg-verse-emeraldDark text-verse-navy font-bold text-sm transition-colors flex items-center justify-center gap-2"
          >
            {startingMatch ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Swords className="w-4 h-4" />
            )}
            <span>Play Online ({selectedTc.name})</span>
          </button>

          <button
            onClick={handlePlayBot}
            disabled={startingBot}
            className="w-full sm:w-auto py-3 px-4 rounded-lg bg-verse-surface hover:bg-verse-surface/80 border border-verse-border text-verse-ivory font-semibold text-sm transition-colors flex items-center justify-center gap-2"
          >
            <Bot className="w-4 h-4 text-verse-slate" />
            <span>Play vs Computer</span>
          </button>

          <Link
            to="/rooms"
            className="w-full sm:w-auto py-3 px-4 rounded-lg bg-verse-surface hover:bg-verse-surface/80 border border-verse-border text-verse-ivory font-semibold text-sm transition-colors flex items-center justify-center gap-2 text-center"
          >
            <DoorOpen className="w-4 h-4 text-verse-slate" />
            <span>Play a Friend</span>
          </Link>
        </div>
      </div>

      {/* Active Online Players (Clean List/Table) */}
      <div className="bg-verse-card border border-verse-border rounded-xl p-5 sm:p-6 flex flex-col gap-4 shadow-card">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-verse-ivory">Online Players</h2>
            <span className="text-xs font-mono font-medium text-verse-emerald bg-verse-emerald/10 px-2 py-0.5 rounded-full flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-verse-emerald" />
              {onlinePlayers.length} Active
            </span>
          </div>

          <button
            onClick={fetchOnlinePlayers}
            className="p-1.5 rounded-lg text-verse-slate hover:text-verse-ivory hover:bg-verse-surface transition-colors"
            title="Refresh list"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingPlayers ? 'animate-spin text-verse-emerald' : ''}`} />
          </button>
        </div>

        {/* Players List */}
        <div className="divide-y divide-verse-border/60">
          {onlinePlayers.slice(0, 8).map((player) => {
            const isChallenging = challengingId === player.id;
            return (
              <div
                key={player.id || player.username}
                className="py-3 flex items-center justify-between gap-3 first:pt-0 last:pb-0"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <PlayerAvatar avatar={player.avatar} size="sm" isOnline={true} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      {player.title && (
                        <span className="text-[10px] font-bold text-amber-400 bg-amber-400/10 px-1 py-0.2 rounded border border-amber-400/20">
                          {player.title}
                        </span>
                      )}
                      <span className="text-sm font-semibold text-verse-ivory truncate">
                        {player.username}
                      </span>
                    </div>
                    <span className="text-xs text-verse-slate">
                      Rating: <strong className="text-verse-ivory font-mono">{player.rating || 1200}</strong> • {player.wins || 0}W
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => handleChallenge(player)}
                  disabled={isChallenging}
                  className="px-3 py-1.5 rounded-lg bg-verse-surface hover:bg-verse-emerald hover:text-verse-navy border border-verse-border hover:border-transparent text-verse-ivory font-semibold text-xs transition-colors flex items-center gap-1 shrink-0"
                >
                  {isChallenging ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <>
                      <span>Challenge</span>
                      <ChevronRight className="w-3 h-3" />
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Secondary Modes: Clean Dual Card */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Link
          to="/rooms"
          className="p-4 rounded-xl bg-verse-card border border-verse-border hover:border-verse-borderHover transition-all flex items-center gap-3.5 shadow-card group"
        >
          <div className="w-10 h-10 rounded-lg bg-verse-surface border border-verse-border flex items-center justify-center text-verse-slate group-hover:text-verse-emerald transition-colors">
            <DoorOpen className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-verse-ivory group-hover:text-verse-emerald transition-colors">
              Custom Private Room
            </div>
            <div className="text-xs text-verse-slate">
              Create a custom match with a 6-letter room code.
            </div>
          </div>
        </Link>

        <Link
          to="/leaderboard"
          className="p-4 rounded-xl bg-verse-card border border-verse-border hover:border-verse-borderHover transition-all flex items-center gap-3.5 shadow-card group"
        >
          <div className="w-10 h-10 rounded-lg bg-verse-surface border border-verse-border flex items-center justify-center text-verse-slate group-hover:text-verse-emerald transition-colors">
            <Play className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-verse-ivory group-hover:text-verse-emerald transition-colors">
              Global Leaderboard
            </div>
            <div className="text-xs text-verse-slate">
              View top ranked grandmasters and player standings.
            </div>
          </div>
        </Link>
      </div>
    </div>
  );
}
