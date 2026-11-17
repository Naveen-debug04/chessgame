import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useToast } from '../components/ui/ToastProvider';
import PlayerAvatar from '../components/ui/PlayerAvatar';
import RatingBadge from '../components/ui/RatingBadge';
import { Users2, Search, UserPlus, Swords, Check, MessageSquare } from 'lucide-react';

export default function FriendsPage() {
  const navigate = useNavigate();
  const { success, error: toastError } = useToast();

  const [friends, setFriends] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadFriends();
  }, []);

  const loadFriends = async () => {
    try {
      const res = await api.getFriends();
      if (res.friends) setFriends(res.friends);
    } catch (err) {
      console.warn('Failed to load friends:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearching(true);
    try {
      const res = await api.searchUsers(searchQuery);
      setSearchResults(res.users || []);
    } catch (err) {
      toastError('Search failed');
    } finally {
      setSearching(false);
    }
  };

  const handleSendRequest = async (targetUserId) => {
    try {
      await api.sendFriendRequest(targetUserId);
      success('Friend request sent!');
      loadFriends();
    } catch (err) {
      toastError(err.message || 'Could not send friend request.');
    }
  };

  const handleChallenge = async (friend) => {
    try {
      const res = await api.createPrivateRoom({
        colorPreference: 'random',
        timeControl: { name: 'Rapid 10+0', type: 'rapid', initialSeconds: 600, incrementSeconds: 0 }
      });
      if (res.success && res.roomCode) {
        success(`Challenge arena created! Code: ${res.roomCode}`);
        navigate(`/game/${res.roomCode}`);
      }
    } catch (err) {
      toastError('Failed to initialize challenge.');
    }
  };

  return (
    <div className="flex flex-col gap-8 max-w-4xl mx-auto pb-12 animate-fade-in">
      <div className="flex flex-col gap-2">
        <div className="inline-flex items-center gap-2 text-verse-emerald text-xs font-mono font-bold uppercase tracking-wider">
          <Users2 className="w-4 h-4" />
          <span>Social Arena</span>
        </div>
        <h1 className="text-3xl font-black text-verse-ivory">Friends & Competitors</h1>
        <p className="text-xs text-verse-slate">
          Connect with rivals, track active status, and issue direct challenges.
        </p>
      </div>

      {/* Search Bar to Discover Players */}
      <div className="p-6 rounded-3xl bg-verse-card border border-verse-border shadow-md">
        <h2 className="text-sm font-bold text-verse-ivory mb-3">Find Players</h2>
        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-verse-slate absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by username..."
              className="w-full bg-verse-surface border border-verse-border rounded-xl pl-10 pr-4 py-2.5 text-xs text-verse-ivory placeholder-verse-slate/50 focus:outline-none focus:border-verse-emerald"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="px-5 py-2.5 rounded-xl bg-verse-emerald hover:bg-verse-emeraldDark text-verse-navy font-bold text-xs uppercase tracking-wider transition-all disabled:opacity-50"
          >
            {searching ? 'Searching...' : 'Search'}
          </button>
        </form>

        {/* Search Results */}
        {searchResults.length > 0 && (
          <div className="mt-4 pt-4 border-t border-verse-border/60 flex flex-col gap-2">
            <p className="text-[11px] font-mono text-verse-slate uppercase">Search Results</p>
            {searchResults.map((u) => (
              <div
                key={u.id || u._id}
                className="flex items-center justify-between p-3 rounded-2xl bg-verse-surface border border-verse-border"
              >
                <div className="flex items-center gap-3">
                  <PlayerAvatar avatar={u.avatar} size="md" isOnline={u.status === 'online'} />
                  <div>
                    <span className="text-xs font-bold text-verse-ivory block">{u.username}</span>
                    <RatingBadge rating={u.rating} title={u.title} />
                  </div>
                </div>
                <button
                  onClick={() => handleSendRequest(u.id || u._id)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-verse-card hover:bg-verse-emerald/20 border border-verse-border hover:border-verse-emerald/40 text-xs font-semibold text-verse-ivory hover:text-verse-emerald transition-all"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Add Friend</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Friends List */}
      <div className="p-6 rounded-3xl bg-verse-card border border-verse-border shadow-md flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-verse-ivory">
            My Friends ({friends.length})
          </h2>
          <span className="text-[11px] font-mono text-verse-slate">
            {friends.filter((f) => f.status === 'online').length} Online Now
          </span>
        </div>

        {friends.length === 0 ? (
          <div className="py-12 text-center text-xs text-verse-slate">
            <Users2 className="w-8 h-8 text-verse-slate/40 mx-auto mb-2" />
            <p>Your friends list is currently empty.</p>
            <p className="text-[11px] text-verse-slate/70 mt-1">
              Search for players above or invite them to a private room.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {friends.map((friend) => (
              <div
                key={friend.id || friend._id}
                className="p-4 rounded-2xl bg-verse-surface border border-verse-border hover:border-verse-emerald/30 transition-all flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <PlayerAvatar
                    avatar={friend.avatar}
                    size="md"
                    isOnline={friend.status === 'online'}
                  />
                  <div>
                    <span className="text-xs font-bold text-verse-ivory block leading-tight">
                      {friend.username}
                    </span>
                    <RatingBadge rating={friend.rating} title={friend.title} />
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleChallenge(friend)}
                    className="p-2 rounded-xl bg-verse-emerald/15 hover:bg-verse-emerald text-verse-emerald hover:text-verse-navy transition-all border border-verse-emerald/30"
                    title="Challenge to match"
                  >
                    <Swords className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
