import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useToast } from '../components/ui/ToastProvider';
import { DoorOpen, Plus, KeyRound, ArrowRight, Copy, Check, ShieldCheck } from 'lucide-react';

export default function PrivateRoomsPage() {
  const navigate = useNavigate();
  const { success, error: toastError } = useToast();

  const [colorPref, setColorPref] = useState('random');
  const [timeControl, setTimeControl] = useState('rapid_10');
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [createdRoom, setCreatedRoom] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [loading, setLoading] = useState(false);

  const timeControlOptions = {
    bullet_1: { name: 'Bullet 1+0', type: 'bullet', initialSeconds: 60, incrementSeconds: 0 },
    blitz_3: { name: 'Blitz 3+0', type: 'blitz', initialSeconds: 180, incrementSeconds: 0 },
    blitz_5: { name: 'Blitz 5+3', type: 'blitz', initialSeconds: 300, incrementSeconds: 3 },
    rapid_10: { name: 'Rapid 10+0', type: 'rapid', initialSeconds: 600, incrementSeconds: 0 },
    untimed: { name: 'Untimed Casual', type: 'untimed', initialSeconds: 0, incrementSeconds: 0 }
  };

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const selectedTc = timeControlOptions[timeControl];
      const res = await api.createPrivateRoom({
        colorPreference: colorPref,
        timeControl: selectedTc
      });

      if (res.success && res.gameId) {
        setCreatedRoom(res);
        success(`Private room created: ${res.roomCode}`);
      }
    } catch (err) {
      toastError(err.message || 'Failed to create room.');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinByCode = (e) => {
    e.preventDefault();
    const code = roomCodeInput.trim().toUpperCase();
    if (!code) {
      toastError('Please enter a room code');
      return;
    }
    navigate(`/game/${code}`);
  };

  const copyInviteLink = () => {
    if (!createdRoom) return;
    const link = `${window.location.origin}/game/${createdRoom.roomCode}`;
    navigator.clipboard.writeText(link);
    setCopiedLink(true);
    success('Invitation link copied!');
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto pb-12 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold text-verse-ivory">Private Chess Rooms</h1>
        <p className="text-sm text-verse-slate">
          Create a private room to challenge friends or join with a room code.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Create Room Card */}
        <div className="p-5 sm:p-6 rounded-xl bg-verse-card border border-verse-border shadow-card flex flex-col justify-between">
          <div>
            <div className="w-9 h-9 rounded-lg bg-verse-emerald/15 border border-verse-emerald/30 text-verse-emerald flex items-center justify-center mb-3">
              <Plus className="w-5 h-5" />
            </div>
            <h2 className="text-base font-bold text-verse-ivory mb-0.5">Create a Room</h2>
            <p className="text-xs text-verse-slate mb-5">Choose side and time format</p>

            <form onSubmit={handleCreateRoom} className="space-y-4">
              {/* Color preference */}
              <div>
                <label className="block text-xs font-semibold text-verse-slate mb-1.5">
                  Your Side
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {['white', 'random', 'black'].map((color) => (
                    <button
                      type="button"
                      key={color}
                      onClick={() => setColorPref(color)}
                      className={`py-2 rounded-lg text-xs font-semibold capitalize transition-colors border ${
                        colorPref === color
                          ? 'bg-verse-surface border-verse-emerald text-verse-emerald'
                          : 'bg-verse-charcoal border-verse-border text-verse-slate hover:text-verse-ivory'
                      }`}
                    >
                      {color}
                    </button>
                  ))}
                </div>
              </div>

              {/* Time Control */}
              <div>
                <label className="block text-xs font-semibold text-verse-slate mb-1.5">
                  Time Format
                </label>
                <select
                  value={timeControl}
                  onChange={(e) => setTimeControl(e.target.value)}
                  className="w-full bg-verse-surface border border-verse-border rounded-lg px-3 py-2 text-xs text-verse-ivory focus:outline-none focus:border-verse-emerald"
                >
                  <option value="rapid_10">Rapid 10+0 (Strategic)</option>
                  <option value="blitz_5">Blitz 5+3 (Standard Blitz)</option>
                  <option value="blitz_3">Blitz 3+0 (Fast)</option>
                  <option value="bullet_1">Bullet 1+0 (Hyper)</option>
                  <option value="untimed">Untimed Casual (Practice)</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-lg bg-verse-emerald hover:bg-verse-emeraldDark text-verse-navy font-bold text-xs uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5 mt-2 disabled:opacity-50"
              >
                <span>{loading ? 'Creating...' : 'Create Private Room'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>

          {/* Newly created room preview */}
          {createdRoom && (
            <div className="mt-5 p-3.5 rounded-lg bg-verse-surface border border-verse-emerald/40 animate-scale-in">
              <span className="text-[10px] uppercase font-mono text-verse-emerald font-bold block mb-1">
                Room Created!
              </span>
              <div className="flex items-center justify-between mb-3">
                <span className="font-mono text-xl font-bold text-verse-ivory tracking-widest">
                  {createdRoom.roomCode}
                </span>
                <button
                  onClick={copyInviteLink}
                  className="px-2.5 py-1.5 rounded-lg bg-verse-card border border-verse-border hover:border-verse-emerald/40 text-xs font-medium text-verse-ivory flex items-center gap-1 transition-colors"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5 text-verse-emerald" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedLink ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <button
                onClick={() => navigate(`/game/${createdRoom.roomCode}`)}
                className="w-full py-2 rounded-lg bg-verse-emerald text-verse-navy font-bold text-xs uppercase tracking-wider hover:bg-verse-emeraldDark transition-colors"
              >
                Enter Room
              </button>
            </div>
          )}
        </div>

        {/* Join Room Card */}
        <div className="p-5 sm:p-6 rounded-xl bg-verse-card border border-verse-border shadow-card flex flex-col justify-between">
          <div>
            <div className="w-9 h-9 rounded-lg bg-verse-surface border border-verse-border text-verse-slate flex items-center justify-center mb-3">
              <KeyRound className="w-5 h-5 text-verse-emerald" />
            </div>
            <h2 className="text-base font-bold text-verse-ivory mb-0.5">Join with Code</h2>
            <p className="text-xs text-verse-slate mb-5">Enter room code shared by your friend</p>

            <form onSubmit={handleJoinByCode} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-verse-slate mb-1.5">
                  Room Code
                </label>
                <input
                  type="text"
                  value={roomCodeInput}
                  onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                  placeholder="e.g. 7K4X9A"
                  maxLength={10}
                  className="w-full bg-verse-surface border border-verse-border rounded-lg px-3 py-2.5 text-center text-lg font-mono font-bold tracking-widest text-verse-ivory uppercase placeholder-verse-slate/30 focus:outline-none focus:border-verse-emerald"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-verse-surface hover:bg-verse-emerald hover:text-verse-navy border border-verse-border hover:border-transparent text-verse-ivory font-bold text-xs uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5"
              >
                <span>Join Game</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>

          <div className="mt-6 p-3 rounded-lg bg-verse-surface/60 border border-verse-border/60 text-xs text-verse-slate leading-relaxed">
            <span className="font-semibold text-verse-ivory block mb-0.5">Instant Spectator Mode</span>
            If both player seats are occupied, you will enter as a live spectator.
          </div>
        </div>
      </div>
    </div>
  );
}
