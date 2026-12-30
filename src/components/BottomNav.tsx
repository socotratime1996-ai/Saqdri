import React from 'react';
import { Award, Compass, Home, Map, Settings, User } from 'lucide-react';
import type { GameScreen } from '../types/game';

interface BottomNavProps {
  screen: GameScreen;
  onNavigate: (screen: GameScreen) => void;
}

const ITEMS: Array<{ id: GameScreen; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'menu', label: 'الرئيسية', icon: Home },
  { id: 'worlds', label: 'الصعوبة', icon: Compass },
  { id: 'map', label: 'المستويات', icon: Map },
  { id: 'achievements', label: 'الإنجازات', icon: Award },
  { id: 'profile', label: 'حسابي', icon: User },
];

export const BottomNav: React.FC<BottomNavProps> = ({ screen, onNavigate }) => {
  return (
    <nav
      aria-label="التنقل الرئيسي"
      className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-[var(--bg-surface)]/95 backdrop-blur-md border-t border-[var(--border-subtle)] pb-safe"
    >
      <div className="grid grid-cols-5 items-center h-15">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const active = screen === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`flex flex-col items-center justify-center min-h-[44px] gap-0.5 transition cursor-pointer ${
                active
                  ? 'text-[var(--accent-crimson)] font-bold'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

interface DesktopHeaderProps {
  screen: GameScreen;
  onNavigate: (screen: GameScreen) => void;
  coins: number;
  stars: number;
  streak: number;
}

export const DesktopHeader: React.FC<DesktopHeaderProps> = ({
  screen,
  onNavigate,
  coins,
  stars,
}) => {
  return (
    <header className="sticky top-0 z-30 w-full bg-[var(--bg-surface)]/90 backdrop-blur-md border-b border-[var(--border-subtle)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-6">
        {/* Zone 1: Single wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('menu')}
          className="font-display text-xl font-extrabold text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer"
        >
          ساقطري
        </button>

        {/* Zone 2: Clean single-line text nav links (Desktop) */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[var(--text-secondary)]">
          {[
            { id: 'menu' as GameScreen, label: 'الرئيسية' },
            { id: 'worlds' as GameScreen, label: 'درجات الصعوبة' },
            { id: 'map' as GameScreen, label: 'المسار الموحّد' },
            { id: 'daily' as GameScreen, label: 'التحدي اليومي' },
            { id: 'achievements' as GameScreen, label: 'الإنجازات' },
          ].map((link) => {
            const active = screen === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => onNavigate(link.id)}
                className={`py-1 whitespace-nowrap shrink-0 transition cursor-pointer ${
                  active
                    ? 'text-[var(--text-primary)] font-bold border-b-2 border-[var(--accent-crimson)]'
                    : 'hover:text-[var(--text-primary)]'
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Quiet numeric stats & settings button */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[var(--text-primary)] tabular-nums whitespace-nowrap shrink-0 min-h-[40px] px-2 cursor-pointer"
            aria-label="العملات والنجوم"
          >
            <span className="font-mono-num text-[var(--accent-crimson)] font-semibold">{stars}★</span>
            <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
            <span className="font-mono-num">{coins} عملة</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            aria-label="الإعدادات"
            className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center transition cursor-pointer ${
              screen === 'settings'
                ? 'bg-[var(--accent-forest)] text-white'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]'
            }`}
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  );
};
