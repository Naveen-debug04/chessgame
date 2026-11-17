import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ui/ToastProvider';
import PlayerAvatar from '../components/ui/PlayerAvatar';
import RatingBadge from '../components/ui/RatingBadge';
import { Swords, X, Loader2, CheckCircle2, Bot } from 'lucide-react';
import soundService from '../services/sound';

export default function MatchmakingPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { socket, isConnected } = useSocket();
  const { user } = useAuth();
  const { success } = useToast();

  const timeControl = location.state?.timeControl || {
    name: 'Rapid 10+0',
    type: 'rapid',
    initialSeconds: 600,
    incrementSeconds: 0
  };

  const [status, setStatus] = useState('searching'); // searching, matched, cancelled
  const [searchTime, setSearchTime] = useState(0);
  const [matchedData, setMatchedData] = useState(null);

  useEffect(() => {
    if (!socket || !isConnected) return;

    // Join matchmaking queue
    socket.emit('matchmaking:join', { timeControl });

    const timer = setInterval(() => {
      setSearchTime((t) => t + 1);
    }, 1000);

    const handleMatched = (data) => {
      setStatus('matched');
      setMatchedData(data);
      soundService.playVictory();
      success('Opponent Found! Connecting to Arena...');

      setTimeout(() => {
        navigate(`/game/${data.gameId}`, {
          state: {
            playerColor: data.color,
            opponent: data.opponent,
            timeControl: data.timeControl
          }
        });
      }, 1000);
    };

    const handleCancelled = () => {
      setStatus('cancelled');
    };

    socket.on('matchmaking:matched', handleMatched);
    socket.on('matchmaking:cancelled', handleCancelled);

    return () => {
      clearInterval(timer);
      socket.off('matchmaking:matched', handleMatched);
      socket.off('matchmaking:cancelled', handleCancelled);
    };
  }, [socket, isConnected, timeControl, navigate, success]);

  const handleCancel = () => {
    if (socket) {
      socket.emit('matchmaking:cancel');
    }
    navigate('/play');
  };

  const formatSeconds = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="max-w-md mx-auto py-12 animate-fade-in text-center">
      <div className="p-6 sm:p-8 rounded-xl bg-verse-card border border-verse-border shadow-card">
        {status === 'searching' && (
          <div className="flex flex-col items-center">
            {/* Clean loading indicator */}
            <div className="w-14 h-14 rounded-full bg-verse-surface border border-verse-border flex items-center justify-center mb-4 text-verse-emerald">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>

            <h2 className="text-xl font-bold text-verse-ivory">
              Finding an Opponent...
            </h2>
            <p className="text-xs text-verse-slate mt-0.5">
              Format: <strong className="text-verse-emerald">{timeControl.name}</strong>
            </p>

            <div className="my-5 p-3.5 rounded-lg bg-verse-surface border border-verse-border w-full flex items-center justify-between">
              <div className="flex items-center gap-3">
                <PlayerAvatar avatar={user?.avatar} size="sm" isOnline={true} />
                <div className="text-left">
                  <span className="text-xs font-semibold text-verse-ivory block">{user?.username}</span>
                  <RatingBadge rating={user?.rating || 1200} size="sm" />
                </div>
              </div>
              <div className="font-mono text-sm font-bold text-verse-emerald">
                {formatSeconds(searchTime)}
              </div>
            </div>

            <div className="flex flex-col gap-2 w-full">
              <button
                onClick={async () => {
                  try {
                    const res = await api.createBotMatch({ difficulty: 'Grandmaster', timeControl });
                    if (res.success && res.gameId) {
                      navigate(`/game/${res.gameId}`, { state: { playerColor: 'white' } });
                    }
                  } catch (e) {
                    navigate('/play');
                  }
                }}
                className="w-full py-2.5 rounded-lg bg-verse-surface hover:bg-verse-surface/80 border border-verse-border text-verse-ivory font-semibold text-xs transition-colors flex items-center justify-center gap-2"
              >
                <Bot className="w-4 h-4 text-verse-slate" />
                <span>Play vs Bot Instead (Instant)</span>
              </button>

              <button
                onClick={handleCancel}
                className="w-full py-2.5 rounded-lg bg-transparent hover:bg-rose-950/20 text-rose-400 font-medium text-xs transition-colors flex items-center justify-center gap-1.5"
              >
                <X className="w-4 h-4" />
                <span>Cancel Search</span>
              </button>
            </div>
          </div>
        )}

        {status === 'matched' && (
          <div className="flex flex-col items-center animate-scale-in">
            <div className="w-14 h-14 rounded-full bg-verse-emerald/15 border border-verse-emerald/30 flex items-center justify-center text-verse-emerald mb-4">
              <CheckCircle2 className="w-7 h-7" />
            </div>

            <h2 className="text-xl font-bold text-verse-ivory">Opponent Matched!</h2>
            <p className="text-xs text-verse-slate mt-0.5">
              Playing as <strong className="text-verse-emerald uppercase">{matchedData?.color}</strong>
            </p>

            {matchedData?.opponent && (
              <div className="my-5 p-3.5 rounded-lg bg-verse-surface border border-verse-border w-full flex items-center justify-center gap-3">
                <PlayerAvatar avatar={matchedData.opponent.avatar} size="md" isOnline={true} />
                <div className="text-left">
                  <span className="text-sm font-semibold text-verse-ivory block">{matchedData.opponent.username}</span>
                  <RatingBadge rating={matchedData.opponent.rating} />
                </div>
              </div>
            )}

            <div className="flex items-center gap-2 text-verse-emerald text-xs font-medium">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Entering Arena...</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
