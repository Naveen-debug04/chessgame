import React, { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useSocket } from '../../context/SocketContext';
import PlayerAvatar from '../ui/PlayerAvatar';
import RatingBadge from '../ui/RatingBadge';
import {
  Sun,
  Moon,
  Bell,
  Swords,
  LogOut,
  User,
  Settings,
  Menu,
  X,
  DoorOpen,
  Trophy,
  History,
  ChevronDown
} from 'lucide-react';

export default function TopNavbar({ onToggleSidebar, isSidebarOpen }) {
  const { user, isAuthenticated, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { isConnected } = useSocket();
  const navigate = useNavigate();

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navLinks = [
    { to: '/play', label: 'Play' },
    { to: '/rooms', label: 'Rooms' },
    { to: '/leaderboard', label: 'Leaderboard' },
    { to: '/history', label: 'History' },
  ];

  return (
    <header className="sticky top-0 z-40 h-14 w-full bg-verse-charcoal border-b border-verse-border px-4 lg:px-6 flex items-center justify-between">
      {/* Left: Mobile Toggle & Brand */}
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          className="lg:hidden p-1.5 rounded-lg text-verse-slate hover:text-verse-ivory hover:bg-verse-surface transition-colors"
          aria-label="Toggle navigation"
        >
          {isSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>

        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-8 h-8 rounded-lg bg-verse-emerald/15 border border-verse-emerald/30 flex items-center justify-center text-verse-emerald font-bold text-lg">
            ♞
          </div>
          <span className="font-bold text-base tracking-tight text-verse-ivory">
            Chess<span className="text-verse-emerald">Verse</span>
          </span>
          <span className="hidden sm:inline-flex items-center gap-1.5 ml-1 text-[11px] font-mono text-verse-slate">
            <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-verse-emerald' : 'bg-amber-500'}`} />
            {isConnected ? 'Online' : 'Reconnecting'}
          </span>
        </Link>
      </div>

      {/* Center: Clean Nav Links (Desktop) */}
      <nav className="hidden md:flex items-center gap-1">
        {navLinks.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                isActive
                  ? 'bg-verse-surface text-verse-ivory font-semibold'
                  : 'text-verse-slate hover:text-verse-ivory hover:bg-verse-surface/50'
              }`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      {/* Right: Controls & Account */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Play Now Quick Button */}
        <Link
          to="/play"
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-verse-emerald hover:bg-verse-emeraldDark text-verse-navy font-semibold text-xs transition-colors"
        >
          <Swords className="w-3.5 h-3.5" />
          <span>Play</span>
        </Link>

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="p-1.5 rounded-lg text-verse-slate hover:text-verse-ivory hover:bg-verse-surface transition-colors"
          title={isDark ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
        >
          {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-verse-slate" />}
        </button>

        {/* User Account / Auth Actions */}
        {isAuthenticated && user ? (
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex items-center gap-2 p-1 rounded-lg hover:bg-verse-surface transition-colors"
            >
              <PlayerAvatar avatar={user.avatar} size="sm" isOnline={true} />
              <span className="hidden sm:inline-block text-xs font-medium text-verse-ivory">
                {user.username}
              </span>
              <RatingBadge rating={user.rating || 1200} size="sm" />
              <ChevronDown className="w-3.5 h-3.5 text-verse-slate hidden sm:block" />
            </button>

            {dropdownOpen && (
              <div className="absolute right-0 mt-2 w-48 rounded-xl bg-verse-card border border-verse-border shadow-dropdown p-1.5 z-50 animate-scale-in">
                <div className="px-3 py-2 border-b border-verse-border mb-1">
                  <p className="text-xs font-bold text-verse-ivory truncate">{user.username}</p>
                  <p className="text-[11px] text-verse-slate">{user.phone || 'Player'}</p>
                </div>
                <Link
                  to={`/profile/${user.id || user._id}`}
                  onClick={() => setDropdownOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-verse-slate hover:text-verse-ivory hover:bg-verse-surface transition-colors"
                >
                  <User className="w-3.5 h-3.5" />
                  <span>Profile</span>
                </Link>
                <Link
                  to="/settings"
                  onClick={() => setDropdownOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-verse-slate hover:text-verse-ivory hover:bg-verse-surface transition-colors"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>Settings</span>
                </Link>
                <button
                  onClick={() => {
                    setDropdownOpen(false);
                    logout();
                    navigate('/');
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-rose-400 hover:bg-rose-500/10 transition-colors mt-0.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Log Out</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-1.5">
            <Link
              to="/login"
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-verse-ivory hover:bg-verse-surface transition-colors"
            >
              Log in
            </Link>
            <Link
              to="/register"
              className="px-3 py-1.5 rounded-lg bg-verse-emerald hover:bg-verse-emeraldDark text-verse-navy font-semibold text-xs transition-colors"
            >
              Sign up
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
