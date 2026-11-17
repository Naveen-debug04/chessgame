import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import PlayerAvatar from '../components/ui/PlayerAvatar';
import RatingBadge from '../components/ui/RatingBadge';
import { Trophy, Swords, Calendar, Award, Shield, Flame, Zap, Clock } from 'lucide-react';

export default function ProfilePage() {
  const { id } = useParams();
  const { user: currentUser } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadProfile() {
      setLoading(true);
      try {
        const targetId = id || currentUser?.id || currentUser?._id;
        if (!targetId) return;

        const res = await api.getUserProfile(targetId);
        if (res.user) setProfile(res.user);
      } catch (err) {
        console.warn('Failed to load user profile:', err);
      } finally {
        setLoading(false);
      }
    }
    loadProfile();
  }, [id, currentUser]);

  if (loading) {
    return (
      <div className="py-20 text-center text-xs text-verse-slate">
        Loading profile data...
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="py-20 text-center text-xs text-verse-slate">
        Player profile not found.
      </div>
    );
  }

  const isMe = (currentUser?.id || currentUser?._id) === (profile.id || profile._id);
  const totalGames = profile.gamesPlayed || 0;
  const winRate = totalGames > 0 ? Math.round(((profile.wins || 0) / totalGames) * 100) : 0;

  return (
    <div className="flex flex-col gap-8 max-w-4xl mx-auto pb-12 animate-fade-in">
      {/* Profile Header Card */}
      <div className="p-8 rounded-3xl bg-verse-card border border-verse-border shadow-glass relative overflow-hidden flex flex-col md:flex-row items-center md:items-start justify-between gap-6">
        <div className="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
          <PlayerAvatar avatar={profile.avatar} size="2xl" isOnline={profile.status === 'online'} />
          <div>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1">
              <h1 className="text-2xl font-black text-verse-ivory">{profile.username}</h1>
              <RatingBadge rating={profile.rating} title={profile.title} />
            </div>
            <p className="text-xs text-verse-slate max-w-md">{profile.bio || 'CHESSVERSE arena participant.'}</p>
            <div className="flex items-center justify-center sm:justify-start gap-3 mt-3 text-[11px] font-mono text-verse-slate">
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                Joined {new Date(profile.createdAt || Date.now()).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
              </span>
              <span>•</span>
              <span className="text-verse-emerald">{profile.status === 'online' ? 'Online' : 'Offline'}</span>
            </div>
          </div>
        </div>

        {!isMe && (
          <button
            onClick={() => navigate('/rooms')}
            className="px-5 py-2.5 rounded-2xl bg-verse-emerald hover:bg-verse-emeraldDark text-verse-navy font-bold text-xs uppercase tracking-wider transition-all shadow-emerald-glow flex items-center gap-2"
          >
            <Swords className="w-4 h-4" />
            <span>Challenge</span>
          </button>
        )}
      </div>

      {/* Ratings by Format */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-verse-card border border-verse-border flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-verse-slate font-medium">Rapid 10+0</span>
            <p className="text-2xl font-black font-mono text-verse-ivory">{profile.rapidRating || profile.rating || 1200}</p>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-verse-card border border-verse-border flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-verse-emerald/20 text-verse-emerald flex items-center justify-center">
            <Flame className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-verse-slate font-medium">Blitz 3+0</span>
            <p className="text-2xl font-black font-mono text-verse-ivory">{profile.blitzRating || profile.rating || 1200}</p>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-verse-card border border-verse-border flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
            <Zap className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-verse-slate font-medium">Bullet 1+0</span>
            <p className="text-2xl font-black font-mono text-verse-ivory">{profile.bulletRating || profile.rating || 1200}</p>
          </div>
        </div>
      </div>

      {/* Record & Win Rate */}
      <div className="p-6 rounded-3xl bg-verse-card border border-verse-border shadow-md">
        <h3 className="text-sm font-bold text-verse-ivory mb-4">Performance Statistics</h3>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
          <div className="p-4 rounded-2xl bg-verse-surface border border-verse-border">
            <span className="text-xs text-verse-slate">Matches</span>
            <p className="text-2xl font-black font-mono text-verse-ivory mt-1">{totalGames}</p>
          </div>
          <div className="p-4 rounded-2xl bg-verse-surface border border-verse-border">
            <span className="text-xs text-verse-slate">Wins</span>
            <p className="text-2xl font-black font-mono text-verse-emerald mt-1">{profile.wins || 0}</p>
          </div>
          <div className="p-4 rounded-2xl bg-verse-surface border border-verse-border">
            <span className="text-xs text-verse-slate">Losses</span>
            <p className="text-2xl font-black font-mono text-rose-400 mt-1">{profile.losses || 0}</p>
          </div>
          <div className="p-4 rounded-2xl bg-verse-surface border border-verse-border">
            <span className="text-xs text-verse-slate">Draws</span>
            <p className="text-2xl font-black font-mono text-verse-gold mt-1">{profile.draws || 0}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
