import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ui/ToastProvider';
import { Lock, User, ArrowRight } from 'lucide-react';

export default function LoginPage() {
  const { login, quickLoginAs } = useAuth();
  const { success, error: toastError } = useToast();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!identifier || !password) {
      toastError('Please fill in all fields.');
      return;
    }

    setLoading(true);
    try {
      await login(identifier, password);
      success('Logged in successfully!');
      navigate('/play');
    } catch (err) {
      toastError(err.message || 'Login failed. Check your phone/username and password.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = async (accountName) => {
    setLoading(true);
    try {
      await quickLoginAs(accountName);
      success(`Logged in as ${accountName}!`);
      navigate('/play');
    } catch (err) {
      toastError('Failed to log in as demo account');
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
          <h2 className="text-xl font-bold text-verse-ivory">Log in to ChessVerse</h2>
          <p className="text-xs text-verse-slate mt-0.5">Enter your phone number or username to continue</p>
        </div>

        {/* Demo Fast Login Buttons */}
        <div className="mb-5 p-3 rounded-lg bg-verse-surface border border-verse-border">
          <p className="text-[11px] font-medium text-verse-slate mb-2">
            Quick demo accounts (1-click login):
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleQuickDemo('AetherKnight')}
              className="px-2.5 py-1.5 rounded-lg bg-verse-charcoal hover:bg-verse-surface border border-verse-border text-xs font-semibold text-verse-ivory transition-colors text-left"
            >
              <span className="block truncate">AetherKnight</span>
              <span className="text-[10px] text-verse-emerald font-mono">2340 Elo</span>
            </button>
            <button
              type="button"
              onClick={() => handleQuickDemo('ValkyrieGambit')}
              className="px-2.5 py-1.5 rounded-lg bg-verse-charcoal hover:bg-verse-surface border border-verse-border text-xs font-semibold text-verse-ivory transition-colors text-left"
            >
              <span className="block truncate">ValkyrieGambit</span>
              <span className="text-[10px] text-verse-emerald font-mono">2185 Elo</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-verse-slate mb-1">
              Phone Number or Username
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-verse-slate absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="e.g. 9876543210 or username"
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
                placeholder="••••••••"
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
            {loading ? <span>Logging in...</span> : (
              <>
                <span>Log In</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <p className="text-center text-xs text-verse-slate mt-5">
          Don't have an account yet?{' '}
          <Link to="/register" className="text-verse-emerald font-semibold hover:underline">
            Register here
          </Link>
        </p>
      </div>
    </div>
  );
}
