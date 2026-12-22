import React from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Layers,
  Menu,
  Moon,
  Plus,
  Settings,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { BRAND, calculateLevelProgress } from '@life-edit/shared';
import { useLifeEditStore } from '../../stores/useLifeEditStore';
import { useCloudSync } from '../../hooks/useCloudSync';
import { isSoundMuted, playPaperClick, setSoundMuted } from '../../lib/uiSounds';
import { MorningStartModal } from '../daily/MorningStartModal';
import { CantStartLauncher } from '../daily/CantStartLauncher';
import { TopRightCompanion } from '../daily/TopRightCompanion';
import { NAV_ITEMS } from './navConfig';
import { ModeSwitcher } from './ModeSwitcher';
import { QuickCaptureModal } from './QuickCaptureModal';
import { ToastStack } from './ToastStack';
import { CelebrationBurst } from '../gamification/CelebrationBurst';
import { cn } from '../../lib/utils';

export function AppShell() {
  useCloudSync();
  const [muted, setMuted] = React.useState(() => isSoundMuted());
  const toggleSound = () => {
    const next = !muted;
    setMuted(next);
    setSoundMuted(next);
    if (!next) playPaperClick();
  };

  // Subtle tactile click sound on UI button/tab clicks (never doubles up on task checkmarks)
  React.useEffect(() => {
    const onGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const interactive = target.closest('button, a, [role="tab"], [role="menuitem"]');
      if (!interactive) return;
      if (interactive.getAttribute('aria-label')?.toLowerCase().includes('complete')) return;
      if (interactive.getAttribute('aria-label')?.toLowerCase().includes('tick')) return;
      if (interactive.getAttribute('data-sound') === 'custom') return;
      playPaperClick();
    };
    document.addEventListener('click', onGlobalClick, { capture: true });
    return () => document.removeEventListener('click', onGlobalClick, { capture: true });
  }, []);
  const theme = useLifeEditStore((s) => s.theme);
  const toggleTheme = useLifeEditStore((s) => s.toggleTheme);
  const collapsed = useLifeEditStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useLifeEditStore((s) => s.toggleSidebar);
  const setQuickCaptureOpen = useLifeEditStore((s) => s.setQuickCaptureOpen);
  const mobileMoreOpen = useLifeEditStore((s) => s.mobileMoreOpen);
  const setMobileMoreOpen = useLifeEditStore((s) => s.setMobileMoreOpen);
  const xpEvents = useLifeEditStore((s) => s.xpEvents);
  const appMode = useLifeEditStore((s) => s.appMode);
  const location = useLocation();

  const coreItems = NAV_ITEMS.filter((i) => i.group === 'core');
  const lifeAreaItems = NAV_ITEMS.filter((i) => i.group === 'life_areas');
  const isInLifeArea = lifeAreaItems.some((i) => location.pathname.startsWith(i.to));

  const [areasOpen, setAreasOpen] = React.useState<boolean>(() => {
    try {
      return localStorage.getItem('life-edit-areas-open') === 'true' || isInLifeArea;
    } catch {
      return isInLifeArea;
    }
  });

  React.useEffect(() => {
    if (isInLifeArea) {
      setAreasOpen(true);
    }
  }, [isInLifeArea]);

  const toggleAreas = () => {
    setAreasOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('life-edit-areas-open', String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const totalXp = React.useMemo(
    () => xpEvents.reduce((sum, evt) => sum + evt.amount, 0),
    [xpEvents],
  );
  const level = calculateLevelProgress(totalXp);

  React.useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  React.useEffect(() => {
    setMobileMoreOpen(false);
  }, [location.pathname, setMobileMoreOpen]);

  const primaryMobileItems = NAV_ITEMS.filter((i) => i.mobilePrimary);
  const mobileCoreExtras = coreItems.filter((i) => !i.mobilePrimary);
  const settingsItem = NAV_ITEMS.find((i) => i.group === 'system');

  return (
    <div className="min-h-dvh md:h-dvh w-full max-w-full overflow-x-hidden md:overflow-hidden flex">
      {/* Desktop Sidebar — calm 8 core tabs + collapsible Life Areas drawer */}
      <aside
        className={cn(
          'hidden md:flex flex-col shrink-0 h-dvh border-r-2 border-[var(--border-subtle)] bg-[var(--bg-sidebar)] transition-all duration-200 z-30 overflow-hidden',
          collapsed ? 'w-[76px]' : 'w-[244px]',
        )}
      >
        <div className="flex items-center justify-between px-4 h-14 border-b-2 border-[var(--border-subtle)] shrink-0">
          <NavLink to="/" className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-9 h-9 rounded-xl bg-[var(--cream-bg)] text-[var(--ink)] border-2 border-[var(--ink)] shadow-[var(--shadow-xs)] flex items-center justify-center shrink-0 hover-wiggle">
              <Sparkles className="w-4.5 h-4.5" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <p className="text-sm font-extrabold tracking-tight text-[var(--text-primary)] leading-none">
                  {BRAND.name}
                </p>
                <p className="text-[10px] font-medium text-[var(--text-muted)] mt-1 truncate">
                  {BRAND.philosophy}
                </p>
              </div>
            )}
          </NavLink>
          <button
            onClick={toggleSidebar}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Quick Capture */}
        <div className="p-3 shrink-0">
          <button
            onClick={() => setQuickCaptureOpen(true)}
            className={cn(
              'nb-btn w-full flex items-center gap-2 rounded-xl bg-[var(--primary)] text-[var(--primary-contrast)] font-bold text-xs cursor-pointer',
              collapsed ? 'h-10 justify-center px-0' : 'h-10 px-3.5 justify-between',
            )}
            aria-label="Quick capture"
          >
            <span className="inline-flex items-center gap-2">
              <Plus className="w-4 h-4" />
              {!collapsed && <span>Quick Capture</span>}
            </span>
            {!collapsed && (
              <kbd className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded-md font-medium">
                ⌘K
              </kbd>
            )}
          </button>
        </div>

        {/* Nav Links — 8 spacious daily tabs + collapsible Life Areas */}
        <nav className="flex-1 px-2.5 py-1 space-y-1 overflow-hidden flex flex-col" aria-label="Main navigation">
          <div className="space-y-1">
            {coreItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  title={collapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-2.5 rounded-xl px-3 py-1.5 text-[13px] font-semibold transition-all border-2',
                      `tab-tint-${item.tone}`,
                      collapsed && 'justify-center px-0',
                      isActive
                        ? 'tab-active border-[var(--ink)] shadow-[var(--shadow-xs)] font-extrabold -translate-x-0.5'
                        : 'border-transparent hover:border-[var(--ink)]/50',
                    )
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </NavLink>
              );
            })}
          </div>

          {/* Collapsible Life Areas Drawer */}
          <div className="pt-2 mt-1 border-t border-[var(--border-subtle)]">
            {!collapsed ? (
              <button
                onClick={toggleAreas}
                className="w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-[11px] font-extrabold uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] transition cursor-pointer"
                aria-expanded={areasOpen}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5" />
                  Life Areas ({lifeAreaItems.length})
                </span>
                <ChevronDown
                  className={cn(
                    'w-3.5 h-3.5 transition-transform duration-200',
                    areasOpen && 'rotate-180',
                  )}
                />
              </button>
            ) : (
              <button
                onClick={toggleSidebar}
                className="w-full flex items-center justify-center py-1.5 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
                title="Expand Life Areas"
              >
                <Layers className="w-4 h-4" />
              </button>
            )}

            {areasOpen && !collapsed && (
              <div className="mt-1 grid grid-cols-2 gap-1">
                {lifeAreaItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      title={item.label}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-1.5 rounded-xl px-2 py-1.5 text-[11px] font-bold transition-all border-2 min-w-0',
                          `tab-tint-${item.tone}`,
                          isActive
                            ? 'tab-active border-[var(--ink)] shadow-[var(--shadow-xs)] font-extrabold'
                            : 'border-transparent hover:border-[var(--ink)]/50',
                        )
                      }
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{item.shortLabel}</span>
                    </NavLink>
                  );
                })}
              </div>
            )}
          </div>
        </nav>

        {/* Bottom XP, Theme & Settings */}
        <div className="p-2.5 border-t-2 border-[var(--border-subtle)] space-y-1.5 shrink-0">
          {!collapsed && (
            <div className="rounded-xl p-2.5 tone-lavender border-2">
              <div className="flex items-center justify-between text-[11px] mb-1">
                <span className="font-extrabold text-[var(--text-primary)]">
                  Lv.{level.level} · {level.title}
                </span>
                <span className="text-[10px] font-bold text-[var(--primary)] tabular-nums">
                  {totalXp} XP
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-[var(--bg-surface)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--primary)] transition-all duration-300"
                  style={{ width: `${level.progressPct}%` }}
                />
              </div>
            </div>
          )}

          <div className={cn('flex items-center gap-1.5', collapsed && 'flex-col')}>
            <button
              onClick={toggleTheme}
              className={cn(
                'flex-1 flex items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] transition cursor-pointer',
                collapsed && 'w-full justify-center px-0',
              )}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              {!collapsed && <span>{theme === 'light' ? 'Dark' : 'Light'}</span>}
            </button>
            <NavLink
              to="/settings"
              className={({ isActive }) =>
                cn(
                  'w-9 h-9 rounded-xl flex items-center justify-center border transition shrink-0',
                  isActive
                    ? 'bg-[var(--cream-bg)] border-[var(--ink)] text-[var(--text-primary)]'
                    : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]',
                )
              }
              title="Settings"
              aria-label="Settings"
            >
              <Settings className="w-4 h-4" />
            </NavLink>
          </div>
        </div>
      </aside>

      {/* Main Content Area — ONLY this right section scrolls */}
      <div className="flex-1 min-w-0 max-w-full md:h-dvh overflow-x-hidden md:overflow-y-auto soft-scrollbar flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 px-4 sm:px-6 h-14 border-b-2 border-[var(--border-subtle)] bg-[var(--bg-canvas)] shrink-0">
          <div className="flex items-center gap-2 md:hidden shrink-0">
            <div className="w-8 h-8 rounded-xl bg-[var(--primary)] text-white flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <span className="text-sm font-extrabold text-[var(--text-primary)]">
              {BRAND.name}
            </span>
          </div>

          <div className="hidden md:flex items-center gap-3 min-w-0 flex-1">
            <ModeSwitcher />
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Persistent Virtual Growth Companion — always visible in top-right corner */}
            <TopRightCompanion />
            <button
              onClick={toggleSound}
              className="w-9 h-9 rounded-xl flex items-center justify-center border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--primary)] transition cursor-pointer"
              title={muted ? 'Unmute subtle UI sounds' : 'Mute subtle UI sounds'}
              aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
              data-sound="custom"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <NavLink
              to="/settings"
              className="w-9 h-9 rounded-xl flex items-center justify-center border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--primary)] transition"
              title="Real OS notification settings"
              aria-label="Notification settings"
            >
              <Bell className="w-4 h-4" />
            </NavLink>
            <button
              onClick={toggleTheme}
              className="md:hidden w-9 h-9 rounded-xl flex items-center justify-center border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] cursor-pointer"
              aria-label="Toggle theme"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
            <button
              onClick={() => setQuickCaptureOpen(true)}
              className="md:hidden inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-[var(--primary)] text-white text-xs font-semibold cursor-pointer"
              aria-label="Quick capture"
            >
              <Plus className="w-4 h-4" />
              Capture
            </button>
          </div>
        </header>

        {/* Mobile Mode Bar */}
        {location.pathname === '/' && (
          <div className="md:hidden px-4 pt-3">
            <ModeSwitcher compact />
          </div>
        )}

        {/* Active mode subtle banner */}
        {appMode !== 'standard' && (
          <div className="px-4 sm:px-6 lg:px-8 pt-4 max-w-7xl w-full mx-auto">
            <div className="rounded-2xl border px-4 py-2 text-xs font-semibold flex items-center justify-between gap-2 tone-lavender">
              <span>
                Active mode:{' '}
                <strong className="capitalize">{appMode.replace('_', ' ')}</strong> — UI adapted
                for your energy today.
              </span>
              <button
                onClick={() => useLifeEditStore.getState().setAppMode('standard')}
                className="underline cursor-pointer shrink-0"
              >
                Return to Standard
              </button>
            </div>
          </div>
        )}

        {/* Route Content */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-6 pb-28 md:pb-10 min-w-0">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
        aria-label="Mobile navigation"
      >
        <div className="grid grid-cols-5 h-16">
          {primaryMobileItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  cn(
                    'flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors',
                    isActive ? 'text-[var(--primary)]' : 'text-[var(--text-muted)]',
                  )
                }
              >
                <Icon className="w-5 h-5" />
                <span>{item.shortLabel}</span>
              </NavLink>
            );
          })}
          <button
            onClick={() => setMobileMoreOpen(true)}
            className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-[var(--text-muted)] cursor-pointer"
            aria-label="More sections"
          >
            <Menu className="w-5 h-5" />
            <span>More</span>
          </button>
        </div>
      </nav>

      {/* Mobile "More" Drawer — cleanly grouped */}
      {mobileMoreOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-end"
          onClick={() => setMobileMoreOpen(false)}
        >
          <div
            className="w-full max-h-[82dvh] overflow-y-auto rounded-t-3xl bg-[var(--bg-elevated)] border-t border-[var(--border-subtle)] p-5 pb-8 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[var(--text-primary)]">All spaces</h2>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Level {level.level} · {totalXp} XP
                </p>
              </div>
              <button
                onClick={() => setMobileMoreOpen(false)}
                className="w-8 h-8 rounded-xl flex items-center justify-center bg-[var(--bg-surface-muted)] cursor-pointer"
                aria-label="Close menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                Daily
              </p>
              <div className="grid grid-cols-2 gap-2">
                {mobileCoreExtras.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-2 rounded-2xl border-2 p-3 text-xs font-bold transition',
                          `tab-tint-${item.tone}`,
                          isActive
                            ? 'tab-active border-[var(--ink)] shadow-[var(--shadow-xs)]'
                            : 'border-transparent',
                        )
                      }
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.shortLabel}</span>
                    </NavLink>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                Life Areas
              </p>
              <div className="grid grid-cols-2 gap-2">
                {lifeAreaItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-2 rounded-2xl border-2 p-3 text-xs font-bold transition',
                          `tab-tint-${item.tone}`,
                          isActive
                            ? 'tab-active border-[var(--ink)] shadow-[var(--shadow-xs)]'
                            : 'border-transparent',
                        )
                      }
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.shortLabel}</span>
                    </NavLink>
                  );
                })}
              </div>
            </div>

            {settingsItem && (
              <NavLink
                to={settingsItem.to}
                className="flex items-center justify-center gap-2 rounded-2xl border-2 border-[var(--ink)] bg-[var(--cream-bg)] p-3 text-xs font-extrabold"
              >
                <Settings className="w-4 h-4" />
                <span>Settings</span>
              </NavLink>
            )}
          </div>
        </div>
      )}

      <QuickCaptureModal />
      <MorningStartModal />
      <CantStartLauncher />
      <ToastStack />
      <CelebrationBurst />
    </div>
  );
}
