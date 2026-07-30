import React from 'react';
import { Sprout, Map as MapIcon, Trophy, Settings, BarChart3, Bell, Target, Share2, MoreHorizontal } from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import HabitSwitcher from './HabitSwitcher';
import SettingsDropdown from './SettingsDropdown';
import UserMenu from './navbar/UserMenu';
import { GameState } from '../types';
import { useModal } from '../contexts/ModalContext';

export interface AppNavbarProps {
  showSettings: boolean;
  onToggleSettings: () => void;
  onCloseSettings: () => void;
  syncStatus: 'idle' | 'syncing' | 'synced' | 'error';
  user: { uid: string; photoURL?: string | null; displayName?: string | null; email?: string | null } | null;
  isFirebaseEnabled: boolean;
  signInWithGoogle: () => void;
  signOut: () => void;
  signInLoading: boolean;
  userImageError: Record<string, boolean>;
  setUserImageError: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  showMoreMenu: boolean;
  onCloseMoreMenu: () => void;
  setShowMoreMenu: React.Dispatch<React.SetStateAction<boolean>>;
  onGoToWorld: () => void;
  gameState: GameState;
  onSwitchHabit: (id: string) => void;
}

/**
 * The five secondary actions share one neutral shape so the toolbar reads as a
 * single set; colour is reserved for the primary "world" action and for state.
 */
const ACTIONS = [
  { key: 'reminder', icon: Bell, label: '提醒設定' },
  { key: 'goals', icon: Target, label: '目標設定' },
  { key: 'stats', icon: BarChart3, label: '統計圖表' },
  { key: 'share', icon: Share2, label: '分享卡片' },
  { key: 'achievements', icon: Trophy, label: '成就' },
] as const;

/**
 * Top navigation: logo, auth, theme, action buttons, more menu (mobile), world button, settings, dropdown, habit switcher.
 */
export default function AppNavbar({
  showSettings,
  onToggleSettings,
  onCloseSettings,
  syncStatus,
  user,
  isFirebaseEnabled,
  signInWithGoogle,
  signOut,
  signInLoading,
  userImageError,
  setUserImageError,
  showMoreMenu,
  onCloseMoreMenu,
  setShowMoreMenu,
  onGoToWorld,
  gameState,
  onSwitchHabit,
}: AppNavbarProps) {
  const modal = useModal();

  const openers: Record<(typeof ACTIONS)[number]['key'], () => void> = {
    reminder: modal.openReminder,
    goals: modal.openGoals,
    stats: modal.openStatsChart,
    share: modal.openShareCard,
    achievements: modal.openAchievements,
  };

  return (
    <header className="max-w-7xl mx-auto mb-5 lg:mb-6">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5 shrink-0 group">
          <span
            className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shrink-0
                       bg-gradient-to-br from-primary-light to-primary-dark
                       shadow-md ring-1 ring-inset ring-white/25
                       transition-transform duration-300 group-hover:-rotate-6"
            aria-hidden="true"
          >
            <Sprout size={22} fill="currentColor" />
          </span>
          <span className="font-heading text-2xl font-bold text-ink dark:text-white tracking-tight">
            GrowDay
          </span>
        </div>

        <div className="flex items-center gap-2 relative z-40 min-w-0">
          <div className="hidden sm:block shrink-0">
            <UserMenu
              user={user}
              syncStatus={syncStatus}
              isFirebaseEnabled={isFirebaseEnabled}
              signInWithGoogle={signInWithGoogle}
              signOut={signOut}
              signInLoading={signInLoading}
              userImageError={userImageError}
              setUserImageError={setUserImageError}
            />
          </div>

          <div className="hidden md:block shrink-0">
            <ThemeToggle />
          </div>

          {/* Secondary actions — one unified group */}
          <div className="hidden lg:flex items-center gap-0.5 p-1 rounded-3xl gd-glass shrink-0">
            {ACTIONS.map(({ key, icon: Icon, label }) => (
              <button
                key={key}
                onClick={openers[key]}
                className="gd-icon-btn"
                title={label}
                aria-label={label}
              >
                <Icon size={19} />
              </button>
            ))}
          </div>

          <div className="relative lg:hidden shrink-0">
            <button
              onClick={() => setShowMoreMenu((prev) => !prev)}
              className="gd-icon-btn-solid"
              title="更多功能"
              aria-label="更多功能"
              aria-expanded={showMoreMenu}
            >
              <MoreHorizontal size={20} />
            </button>
            {showMoreMenu && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  aria-hidden
                  onClick={onCloseMoreMenu}
                />
                <div className="absolute right-0 top-full mt-2 p-2 w-56 bg-white dark:bg-slate-800 rounded-3xl shadow-xl border border-slate-200/70 dark:border-white/5 z-40 animate-in fade-in slide-in-from-top-2">
                  <div className="sm:hidden px-2 pt-1 pb-2 mb-1 border-b border-slate-100 dark:border-white/5">
                    <UserMenu
                      user={user}
                      syncStatus={syncStatus}
                      isFirebaseEnabled={isFirebaseEnabled}
                      signInWithGoogle={signInWithGoogle}
                      signOut={signOut}
                      signInLoading={signInLoading}
                      userImageError={userImageError}
                      setUserImageError={setUserImageError}
                    />
                  </div>
                  <div className="md:hidden px-2 pb-2 mb-1 border-b border-slate-100 dark:border-white/5">
                    <ThemeToggle />
                  </div>
                  {ACTIONS.map(({ key, icon: Icon, label }) => (
                    <button
                      key={key}
                      onClick={() => {
                        openers[key]();
                        onCloseMoreMenu();
                      }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 text-left text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5 rounded-2xl transition-colors duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
                      aria-label={label}
                    >
                      <Icon size={18} className="text-slate-400 dark:text-slate-500 shrink-0" />
                      {label}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          <button
            onClick={onGoToWorld}
            className="gd-btn-primary px-3.5 py-2.5 md:px-4 shrink-0 text-sm"
            aria-label="前往世界"
          >
            <MapIcon size={18} />
            <span className="hidden md:inline">前往世界</span>
          </button>

          <button
            onClick={onToggleSettings}
            className="gd-icon-btn-solid shrink-0"
            title="設定"
            aria-label="設定"
            aria-expanded={showSettings}
          >
            <Settings size={20} />
          </button>

          <SettingsDropdown isOpen={showSettings} onClose={onCloseSettings} />
        </div>
      </div>

      <HabitSwitcher
        gameState={gameState}
        onSwitch={onSwitchHabit}
        onAdd={modal.openAddModal}
        onOpenCompendium={modal.openCompendium}
      />
    </header>
  );
}
