import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../components/ui/ToastProvider';
import PlayerAvatar from '../components/ui/PlayerAvatar';
import soundService from '../services/sound';
import { Settings, Volume2, VolumeX, Palette, Sun, Moon, Check, Save } from 'lucide-react';

export default function SettingsPage() {
  const { user, updateProfile } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { success, error: toastError } = useToast();

  const [avatar, setAvatar] = useState(user?.avatar || 'avatar-1');
  const [bio, setBio] = useState(user?.bio || '');
  const [title, setTitle] = useState(user?.title || 'Contender');
  const [boardTheme, setBoardTheme] = useState(user?.preferences?.boardTheme || 'emerald');
  const [soundEnabled, setSoundEnabled] = useState(user?.preferences?.soundEnabled ?? true);
  const [saving, setSaving] = useState(false);

  const avatars = ['avatar-1', 'avatar-2', 'avatar-3', 'avatar-4', 'avatar-5', 'avatar-6'];

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      soundService.enabled = soundEnabled;
      await updateProfile({
        avatar,
        bio,
        title,
        preferences: {
          boardTheme,
          soundEnabled,
          theme
        }
      });
      success('Settings saved successfully!');
    } catch (err) {
      toastError(err.message || 'Failed to update preferences.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-8 max-w-3xl mx-auto pb-12 animate-fade-in">
      <div className="flex flex-col gap-2">
        <div className="inline-flex items-center gap-2 text-verse-emerald text-xs font-mono font-bold uppercase tracking-wider">
          <Settings className="w-4 h-4" />
          <span>Preferences & Profile</span>
        </div>
        <h1 className="text-3xl font-black text-verse-ivory">Account Settings</h1>
        <p className="text-xs text-verse-slate">
          Customize your arena persona, board appearance, and audio feedback.
        </p>
      </div>

      <form onSubmit={handleSave} className="flex flex-col gap-6">
        {/* Profile Details Card */}
        <div className="p-6 sm:p-8 rounded-3xl bg-verse-card border border-verse-border shadow-glass flex flex-col gap-5">
          <h2 className="text-base font-bold text-verse-ivory">Player Identity</h2>

          {/* Avatar picker */}
          <div>
            <label className="block text-xs font-semibold text-verse-slate mb-3">
              Active Avatar Icon
            </label>
            <div className="flex flex-wrap items-center gap-3">
              {avatars.map((av) => (
                <button
                  type="button"
                  key={av}
                  onClick={() => setAvatar(av)}
                  className={`p-1 rounded-2xl transition-all ${
                    avatar === av
                      ? 'ring-2 ring-verse-emerald scale-110 shadow-emerald-glow'
                      : 'opacity-50 hover:opacity-100 hover:scale-105'
                  }`}
                >
                  <PlayerAvatar avatar={av} size="lg" />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-verse-slate mb-1.5">
              Player Bio / Quote
            </label>
            <input
              type="text"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={120}
              placeholder="e.g. Always looking for tactical sacrifices."
              className="w-full bg-verse-surface border border-verse-border rounded-xl px-4 py-2.5 text-xs text-verse-ivory focus:outline-none focus:border-verse-emerald"
            />
          </div>
        </div>

        {/* Board & Interface Appearance */}
        <div className="p-6 sm:p-8 rounded-3xl bg-verse-card border border-verse-border shadow-glass flex flex-col gap-5">
          <h2 className="text-base font-bold text-verse-ivory">Arena Styling</h2>

          <div>
            <label className="block text-xs font-semibold text-verse-slate mb-3">
              Chessboard Color Palette
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: 'emerald', name: 'Emerald Verse', dark: '#1A5341', light: '#E2E8F0' },
                { id: 'midnight', name: 'Midnight Navy', dark: '#212B47', light: '#CAD5E2' },
                { id: 'classic', name: 'Classic Wood', dark: '#8E6746', light: '#EADBB6' }
              ].map((b) => (
                <button
                  type="button"
                  key={b.id}
                  onClick={() => setBoardTheme(b.id)}
                  className={`p-4 rounded-2xl border text-left transition-all flex items-center justify-between ${
                    boardTheme === b.id
                      ? 'bg-verse-surface border-verse-emerald text-verse-emerald shadow-emerald-glow'
                      : 'bg-verse-surface/60 border-verse-border text-verse-ivory hover:border-verse-slate/50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg overflow-hidden border border-white/20 flex flex-wrap">
                      <div className="w-4 h-4" style={{ backgroundColor: b.light }} />
                      <div className="w-4 h-4" style={{ backgroundColor: b.dark }} />
                      <div className="w-4 h-4" style={{ backgroundColor: b.dark }} />
                      <div className="w-4 h-4" style={{ backgroundColor: b.light }} />
                    </div>
                    <span className="text-xs font-semibold">{b.name}</span>
                  </div>
                  {boardTheme === b.id && <Check className="w-4 h-4 text-verse-emerald" />}
                </button>
              ))}
            </div>
          </div>

          {/* Sound & Dark Mode toggles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-verse-border/60">
            <div className="flex items-center justify-between p-4 rounded-2xl bg-verse-surface border border-verse-border">
              <div className="flex items-center gap-3">
                {soundEnabled ? <Volume2 className="w-5 h-5 text-verse-emerald" /> : <VolumeX className="w-5 h-5 text-verse-slate" />}
                <div>
                  <span className="text-xs font-bold text-verse-ivory block">Sound Effects</span>
                  <span className="text-[10px] text-verse-slate">Move, capture, and check audio</span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={soundEnabled}
                onChange={(e) => setSoundEnabled(e.target.checked)}
                className="w-4 h-4 accent-verse-emerald rounded cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between p-4 rounded-2xl bg-verse-surface border border-verse-border">
              <div className="flex items-center gap-3">
                {theme === 'dark' ? <Moon className="w-5 h-5 text-indigo-400" /> : <Sun className="w-5 h-5 text-amber-400" />}
                <div>
                  <span className="text-xs font-bold text-verse-ivory block">Theme Mode</span>
                  <span className="text-[10px] text-verse-slate">{theme === 'dark' ? 'Futuristic Dark' : 'Clean Light'}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={toggleTheme}
                className="text-xs font-mono font-semibold px-2.5 py-1 rounded-lg bg-verse-card border border-verse-border text-verse-ivory hover:text-verse-emerald"
              >
                Switch
              </button>
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="py-3.5 px-6 rounded-2xl bg-verse-emerald hover:bg-verse-emeraldDark text-verse-navy font-bold text-xs uppercase tracking-wider transition-all shadow-emerald-glow flex items-center justify-center gap-2 self-end disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save Preferences'}</span>
        </button>
      </form>
    </div>
  );
}
