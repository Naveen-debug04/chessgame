import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Swords,
  Users2,
  Trophy,
  History,
  Sparkles,
  Settings,
  DoorOpen
} from 'lucide-react';

const navItems = [
  { to: '/play', label: 'Play', icon: Swords },
  { to: '/rooms', label: 'Custom Rooms', icon: DoorOpen },
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
  { to: '/history', label: 'Match History', icon: History },
  { to: '/analysis', label: 'Analysis', icon: Sparkles },
  { to: '/friends', label: 'Friends', icon: Users2 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function AppSidebar({ isOpen, onClose }) {
  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed lg:sticky top-14 left-0 h-[calc(100vh-3.5rem)] z-40 w-56 bg-verse-charcoal border-r border-verse-border flex flex-col justify-between p-3 transition-transform duration-200 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex flex-col gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-verse-surface text-verse-emerald font-semibold'
                      : 'text-verse-slate hover:text-verse-ivory hover:bg-verse-surface/60'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </div>

        {/* Clean footer info */}
        <div className="px-3 py-2 border-t border-verse-border/60 text-[11px] text-verse-slate flex items-center justify-between">
          <span>ChessVerse v2.4</span>
          <span className="w-2 h-2 rounded-full bg-verse-emerald" title="Server Connected" />
        </div>
      </aside>
    </>
  );
}
