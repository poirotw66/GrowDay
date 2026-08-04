import React from 'react';
import { Sprout, Map as MapIcon, Trophy, Settings, BarChart3, Bell, Target, Share2, MoreHorizontal } from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import SettingsDropdown from './SettingsDropdown';
import UserMenu from './navbar/UserMenu';
import { GameState } from '../types';
import { useModal } from '../contexts/ModalContext';
import { getTodayString } from '../utils/dateUtils';
import { getPetEmoji } from '../utils/petData';
import { getStageConfig } from '../utils/gameLogic';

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
}: AppNavbarProps) {
  const modal = useModal();

  const habits = Object.values(gameState.habits);
  const today = getTodayString();
  const doneCount = habits.filter((h) => h.logs[today]?.stamped).length;
  const activeHabit = gameState.activeHabitId ? gameState.habits[gameState.activeHabitId] : null;
  const firstName = user?.displayName?.split(' ')[0] ?? user?.email?.split('@')[0];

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
            className="w-8 h-8 rounded-xl flex items-center justify-center text-white shrink-0 bg-primary"
            aria-hidden="true"
          >
            <Sprout size={18} fill="currentColor" />
          </span>
          <span className="font-heading text-lg font-bold text-ink dark:text-white tracking-tight">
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

          {/* Secondary actions — one unified group */}
          <div className="hidden lg:flex items-center gap-0.5 shrink-0">
            <ThemeToggle />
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
                  <div className="lg:hidden px-2 pb-2 mb-1 border-b border-slate-100 dark:border-white/5 flex justify-start">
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
            className="gd-btn-ghost px-3 py-2 shrink-0 text-xs"
            aria-label="前往世界"
          >
            <MapIcon size={16} />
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

      {/* Greeting: the screen opens on where the person stands today, not on
          the product's own name. */}
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight truncate">
            {firstName ? `哈囉，${firstName}！` : '今天過得好嗎？'}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {habits.length === 0 ? (
              '開始建立你的第一個習慣'
            ) : doneCount === habits.length ? (
              '今天的習慣都完成了，好好休息'
            ) : (
              <>
                今天還有 <span className="gd-numeric font-semibold text-slate-700 dark:text-slate-200">{habits.length - doneCount}</span> 個習慣等著你
              </>
            )}
          </p>
        </div>

        {activeHabit && (
          <span
            className="w-12 h-12 shrink-0 rounded-full bg-primary-50 dark:bg-primary/10 border border-primary/15 flex items-center justify-center text-2xl select-none"
            aria-hidden
          >
            {getPetEmoji(activeHabit.petId, getStageConfig(activeHabit.currentLevel, activeHabit.petColor).stage)}
          </span>
        )}
      </div>
    </header>
  );
}
