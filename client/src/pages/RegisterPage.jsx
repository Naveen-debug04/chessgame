import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ui/ToastProvider';
import PlayerAvatar from '../components/ui/PlayerAvatar';
import { Lock, Phone, User, ArrowRight } from 'lucide-react';

export default function RegisterPage() {
  const { register } = useAuth();
  const { success, error: toastError } = useToast();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState('avatar-1');
  const [loading, setLoading] = useState(false);

  const avatars = ['avatar-1', 'avatar-2', 'avatar-3', 'avatar-4', 'avatar-5', 'avatar-6'];

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (username.length < 3) {
      toastError('Username must be at least 3 characters.');
      return;
    }

    const digitsOnly = phone.replace(/\D/g, '');
    if (digitsOnly.length < 7) {
      toastError('Please enter a valid phone number (at least 7 digits).');
      return;
    }

    if (password.length < 6) {
      toastError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      await register({
        username,
        phone,
        password,
        avatar: selectedAvatar
      });
      success('Account created! Welcome to ChessVerse.');
      navigate('/play');
    } catch (err) {
      toastError(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-10 animate-fade-in">
      <div className="p-6 sm:p-8 rounded-xl bg-verse-card border border-verse-border shadow-card">
        <div className="text-center mb-6">
          <div className="w-10 h-10 rounded-lg bg-verse-emerald/15 border border-verse-emerald/30 text-verse-emerald flex items-center justify-center text-xl mx-auto mb-2.5 font-bold">
            ♞
          </div>
          <h2 className="text-xl font-bold text-verse-ivory">Create an Account</h2>
          <p className="text-xs text-verse-slate mt-0.5">Join the ChessVerse player community</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {/* Avatar Selector */}
          <div>
            <label className="block text-xs font-semibold text-verse-slate mb-2 text-center">
              Choose Avatar
            </label>
            <div className="flex items-center justify-center gap-2">
              {avatars.map((av) => (
                <button
                  type="button"
                  key={av}
                  onClick={() => setSelectedAvatar(av)}
                  className={`p-0.5 rounded-xl transition-all ${
                    selectedAvatar === av
                      ? 'ring-2 ring-verse-emerald scale-105'
                      : 'opacity-50 hover:opacity-100'
                  }`}
                >
                  <PlayerAvatar avatar={av} size="md" />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-verse-slate mb-1">
              Username
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-verse-slate absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Choose a player username"
                maxLength={20}
                className="w-full bg-verse-surface border border-verse-border rounded-lg pl-9 pr-3.5 py-2 text-xs text-verse-ivory placeholder-verse-slate/50 focus:outline-none focus:border-verse-emerald"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-verse-slate mb-1">
              Phone Number
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-verse-slate absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 9876543210"
                className="w-full bg-verse-surface border border-verse-border rounded-lg pl-9 pr-3.5 py-2 text-xs text-verse-ivory placeholder-verse-slate/50 focus:outline-none focus:border-verse-emerald"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-verse-slate mb-1">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-verse-slate absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full bg-verse-surface border border-verse-border rounded-lg pl-9 pr-3.5 py-2 text-xs text-verse-ivory placeholder-verse-slate/50 focus:outline-none focus:border-verse-emerald"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-verse-emerald hover:bg-verse-emeraldDark text-verse-navy font-bold text-xs uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5 mt-2 disabled:opacity-50"
          >
            {loading ? <span>Creating account...</span> : (
              <>
                <span>Complete Registration</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <p className="text-center text-xs text-verse-slate mt-5">
          Already have an account?{' '}
          <Link to="/login" className="text-verse-emerald font-semibold hover:underline">
            Login here
          </Link>
        </p>
      </div>
    </div>
  );
}
