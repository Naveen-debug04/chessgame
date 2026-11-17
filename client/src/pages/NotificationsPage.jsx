import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useToast } from '../components/ui/ToastProvider';
import { Bell, CheckCheck, Swords, UserPlus, Trophy, Info } from 'lucide-react';

export default function NotificationsPage() {
  const { success, error: toastError } = useToast();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async () => {
    try {
      const res = await api.getNotifications();
      if (res.notifications) setNotifications(res.notifications);
    } catch (err) {
      console.warn('Notifications fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      success('All notifications marked as read.');
    } catch (err) {
      toastError('Failed to mark notifications.');
    }
  };

  const handleMarkRead = async (id) => {
    try {
      await api.markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id || n._id === id ? { ...n, read: true } : n))
      );
    } catch (err) {
      // ignore
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case 'game_invite': return <Swords className="w-4 h-4 text-verse-emerald" />;
      case 'friend_request': return <UserPlus className="w-4 h-4 text-indigo-400" />;
      case 'achievement': return <Trophy className="w-4 h-4 text-verse-gold" />;
      default: return <Info className="w-4 h-4 text-verse-slate" />;
    }
  };

  return (
    <div className="flex flex-col gap-8 max-w-3xl mx-auto pb-12 animate-fade-in">
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-1">
          <div className="inline-flex items-center gap-2 text-verse-emerald text-xs font-mono font-bold uppercase tracking-wider">
            <Bell className="w-4 h-4" />
            <span>Alert Center</span>
          </div>
          <h1 className="text-3xl font-black text-verse-ivory">Notifications</h1>
        </div>

        {notifications.length > 0 && (
          <button
            onClick={handleMarkAllRead}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-verse-card hover:bg-verse-surface border border-verse-border text-xs font-semibold text-verse-slate hover:text-verse-ivory transition-colors"
          >
            <CheckCheck className="w-3.5 h-3.5 text-verse-emerald" />
            <span>Mark All Read</span>
          </button>
        )}
      </div>

      <div className="flex flex-col gap-2.5">
        {notifications.length === 0 ? (
          <div className="p-12 rounded-3xl bg-verse-card border border-verse-border text-center text-xs text-verse-slate">
            <Bell className="w-8 h-8 text-verse-slate/30 mx-auto mb-2" />
            <p>You have no notifications right now.</p>
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id || n._id}
              onClick={() => handleMarkRead(n.id || n._id)}
              className={`p-4 rounded-2xl border transition-all flex items-start justify-between gap-3 cursor-pointer ${
                n.read
                  ? 'bg-verse-card/60 border-verse-border/60 text-verse-slate'
                  : 'bg-verse-card border-verse-emerald/30 shadow-sm'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-verse-surface border border-verse-border flex items-center justify-center shrink-0 mt-0.5">
                  {getIcon(n.type)}
                </div>
                <div>
                  <h3 className={`text-xs font-bold ${n.read ? 'text-verse-slate' : 'text-verse-ivory'}`}>
                    {n.title}
                  </h3>
                  <p className="text-[11px] text-verse-slate mt-0.5">{n.message}</p>
                  <span className="text-[10px] font-mono text-verse-slate/60 mt-1 block">
                    {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>

              {!n.read && (
                <span className="w-2 h-2 rounded-full bg-verse-emerald shrink-0 mt-2 animate-pulse" />
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
