import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Calendar as CalendarIcon, LayoutGrid } from 'lucide-react';
import Celebration from '../components/Celebration';
import EvolutionOverlay from '../components/EvolutionOverlay';
import PetDisplay from '../components/PetDisplay';
import CalendarView from '../components/CalendarView';
import OverallCalendarView from '../components/OverallCalendarView';
import StatsBar from '../components/StatsBar';
import AchievementToast from '../components/AchievementToast';
import ModalLayer from '../components/ModalLayer';
import AppNavbar from '../components/AppNavbar';
import { useModal, ModalProvider } from '../contexts/ModalContext';
import { SettingsProvider, SettingsContextValue } from '../contexts/SettingsContext';
import { playStampSound } from '../utils/audio';
import { haptic, HAPTIC_MILESTONE, HAPTIC_STAMP } from '../utils/motion';
import { STAGE_THRESHOLDS } from '../utils/gameLogic';
import { getPetEmoji } from '../utils/petData';
import { PetStage } from '../types';
import type { GameState } from '../types';
import type { Habit } from '../types/habit';
import type { AchievementDef } from '../utils/achievementData';
import type { CustomStamp } from '../types';
import type { CalendarStyle } from '../types';

export interface MainHabitViewProps {
  gameState: GameState;
  activeHabit: Habit;
  syncStatus: 'idle' | 'syncing' | 'synced' | 'error';
  newlyUnlockedAchievements: AchievementDef[];
  isFirebaseEnabled: boolean;
  user: { uid: string; photoURL?: string | null; displayName?: string | null; email?: string | null } | null;
  signInWithGoogle: () => void;
  signOut: () => void;
  signInLoading: boolean;
  onDismissToast: (achievementId: string) => void;
  onGoToWorld: () => void;
  onSwitchHabit: (id: string) => void;
  onRetireHabit: (habitId: string) => void;
  onResetProgress: () => void;
  onExportData: (gameState: GameState) => void;
  onImportData: (content: string) => boolean;
  updateStampStyle: (icon: string, color: string) => void;
  setCalendarStyle: (style: CalendarStyle) => void;
  setSoundEffect: (soundId: string) => void;
  updatePetNickname: (habitId: string, petNickname: string) => void;
  renameHabit: (habitId: string, newName: string) => void;
  deleteHabit: (habitId: string) => void;
  addCustomStamp: (stamp: CustomStamp) => void;
  deleteCustomStamp: (stampId: string) => void;
  stampToday: () => void;
  isTodayStamped: () => boolean;
  getMonthlyCount: (year: number, monthIndex: number) => number;
  debugStampDate: (date: string) => void;
  debugStampRange: (start: string, end: string) => void;
}

interface SettingsProviderWithModalProps {
  value: Omit<SettingsContextValue, 'onShowHallOfFame'>;
  setShowSettings: (open: boolean) => void;
  children: React.ReactNode;
}

interface EvolutionState {
  fromStage: PetStage;
  toStage: PetStage;
  label: string;
}

/**
 * A check-in is always +10 EXP, which is exactly one level, so the stage a
 * stamp will unlock is known before the state updates. Returns null for the
 * levels that don't cross a stage boundary.
 */
function getEvolutionForLevel(nextLevel: number): EvolutionState | null {
  if (nextLevel === STAGE_THRESHOLDS.BABY) {
    return { fromStage: PetStage.EGG, toStage: PetStage.BABY, label: '幼年期' };
  }
  if (nextLevel === STAGE_THRESHOLDS.CHILD) {
    return { fromStage: PetStage.BABY, toStage: PetStage.CHILD, label: '成長期' };
  }
  if (nextLevel === STAGE_THRESHOLDS.ADULT) {
    return { fromStage: PetStage.CHILD, toStage: PetStage.ADULT, label: '完全體' };
  }
  return null;
}

function SettingsProviderWithModal({ value, setShowSettings, children }: SettingsProviderWithModalProps) {
  const modal = useModal();
  const valueWithHall: SettingsContextValue = useMemo(
    () => ({
      ...value,
      onShowHallOfFame: () => {
        modal.openHallOfFame();
        setShowSettings(false);
      },
    }),
    [value, modal, setShowSettings],
  );

  return <SettingsProvider value={valueWithHall}>{children}</SettingsProvider>;
}

export function MainHabitView({
  gameState,
  activeHabit,
  syncStatus,
  newlyUnlockedAchievements,
  isFirebaseEnabled,
  user,
  signInWithGoogle,
  signOut,
  signInLoading,
  onDismissToast,
  onGoToWorld,
  onSwitchHabit,
  onRetireHabit,
  onResetProgress,
  onExportData,
  onImportData,
  updateStampStyle,
  setCalendarStyle,
  setSoundEffect,
  updatePetNickname,
  renameHabit,
  deleteHabit,
  addCustomStamp,
  deleteCustomStamp,
  stampToday,
  isTodayStamped,
  getMonthlyCount,
  debugStampDate,
  debugStampRange,
}: MainHabitViewProps) {
  const [justStamped, setJustStamped] = useState(false);
  const [evolution, setEvolution] = useState<EvolutionState | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [userImageError, setUserImageError] = useState<Record<string, boolean>>({});
  const [calendarMode, setCalendarMode] = useState<'single' | 'overall'>('single');
  const [debugDate, setDebugDate] = useState('');
  const [debugStartDate, setDebugStartDate] = useState('');
  const [debugEndDate, setDebugEndDate] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleStamp = useCallback(() => {
    const selectedSound = gameState.selectedSound || 'pop';
    const evolving = getEvolutionForLevel(activeHabit.currentLevel + 1);

    playStampSound(selectedSound);
    haptic(evolving ? HAPTIC_MILESTONE : HAPTIC_STAMP);
    stampToday();

    setJustStamped(true);
    setTimeout(() => setJustStamped(false), 2000);

    if (evolving) {
      // Let the stamp land first, then take over the screen.
      setTimeout(() => setEvolution(evolving), 700);
    }
  }, [gameState.selectedSound, stampToday, activeHabit.currentLevel]);

  const handleCloseEvolution = useCallback(() => setEvolution(null), []);

  const handleExportData = useCallback(() => {
    onExportData(gameState);
  }, [gameState, onExportData]);

  const handleImportClick = useCallback(() => {
    if (confirm('匯入備份將會覆蓋目前的進度，確定要繼續嗎？')) {
      fileInputRef.current?.click();
    }
  }, []);

  const handleFileChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (e) => {
        if (!e.target?.result) return;
        const success = onImportData(e.target.result as string);
        if (success) {
          setShowSettings(false);
        }
      };

      reader.readAsText(file);
      event.target.value = '';
    },
    [onImportData],
  );

  const handleDebugStamp = useCallback(
    (event: React.FormEvent) => {
      event.preventDefault();
      if (!debugDate) return;
      debugStampDate(debugDate);
      setJustStamped(true);
      setTimeout(() => setJustStamped(false), 2000);
      alert(`已成功模擬 ${debugDate} 的打卡紀錄！`);
    },
    [debugDate, debugStampDate],
  );

  const handleDebugRangeStamp = useCallback(
    (event: React.FormEvent) => {
      event.preventDefault();
      if (!debugStartDate || !debugEndDate) return;
      if (new Date(debugStartDate) > new Date(debugEndDate)) {
        alert('開始日期不能晚於結束日期');
        return;
      }
      debugStampRange(debugStartDate, debugEndDate);
      setJustStamped(true);
      setTimeout(() => setJustStamped(false), 2000);
      alert(`已成功模擬 ${debugStartDate} 至 ${debugEndDate} 的區間打卡！`);
    },
    [debugStartDate, debugEndDate, debugStampRange],
  );

  const currentMonthCount = useMemo(
    () => getMonthlyCount(new Date().getFullYear(), new Date().getMonth()),
    [getMonthlyCount],
  );

  const handleSetCalendarModeSingle = useCallback(() => setCalendarMode('single'), []);
  const handleSetCalendarModeOverall = useCallback(() => setCalendarMode('overall'), []);
  const handleToggleSettings = useCallback(() => setShowSettings((prev) => !prev), []);
  const handleCloseSettings = useCallback(() => setShowSettings(false), []);
  const handleCloseMoreMenu = useCallback(() => setShowMoreMenu(false), []);

  const latestAchievement = newlyUnlockedAchievements.length > 0 ? newlyUnlockedAchievements[0] : null;

  const settingsValue: SettingsContextValue = {
    gameState,
    activeHabit,
    onExportData: handleExportData,
    onImportClick: handleImportClick,
    onShowHallOfFame: () => undefined,
    onResetProgress,
    updateStampStyle,
    setCalendarStyle,
    setSoundEffect,
    updatePetNickname,
    renameHabit,
    deleteHabit,
    onCloseSettings: handleCloseSettings,
    isFirebaseEnabled,
    userId: user?.uid ?? null,
    onAddCustomStamp: addCustomStamp,
    onDeleteCustomStamp: deleteCustomStamp,
    debugDate,
    setDebugDate,
    debugStartDate,
    setDebugStartDate,
    debugEndDate,
    setDebugEndDate,
    onDebugStamp: handleDebugStamp,
    onDebugRangeStamp: handleDebugRangeStamp,
  };

  return (
    <div className="min-h-screen bg-surface dark:bg-slate-900 font-sans text-ink dark:text-white p-4 lg:p-8 relative transition-colors duration-300">
      {/* Ambient wash: keeps the large empty canvas from reading as flat paper */}
      <div
        className="pointer-events-none fixed inset-0 z-0 opacity-70 dark:opacity-100"
        aria-hidden
        style={{
          backgroundImage:
            'radial-gradient(60rem 40rem at 12% -10%, rgb(20 184 166 / 0.10), transparent 60%), radial-gradient(50rem 32rem at 95% 8%, rgb(249 115 22 / 0.07), transparent 55%)',
        }}
      />

      <div className="relative z-10">
      {syncStatus === 'error' && (
        <div className="max-w-7xl mx-auto mb-4">
          <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-500/40 dark:bg-red-950/60 dark:text-red-100 shadow-sm">
            <p className="font-semibold">雲端同步發生錯誤</p>
            <p className="mt-1">
              目前畫面顯示的是本機儲存的資料，最新進度可能尚未成功備份到雲端。
              請稍後檢查網路連線或重新整理頁面後再試一次。
            </p>
          </div>
        </div>
      )}

      {latestAchievement && (
        <AchievementToast achievement={latestAchievement} onDismiss={() => onDismissToast(latestAchievement.id)} />
      )}

      {justStamped && <Celebration accent={activeHabit.stampColor} />}

      {evolution && (
        <EvolutionOverlay
          fromEmoji={getPetEmoji(activeHabit.petId, evolution.fromStage)}
          toEmoji={getPetEmoji(activeHabit.petId, evolution.toStage)}
          stageLabel={evolution.label}
          petName={activeHabit.petNickname || activeHabit.name}
          accent={activeHabit.stampColor}
          onClose={handleCloseEvolution}
        />
      )}

      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept=".json"
        style={{ display: 'none' }}
      />

      <ModalProvider>
        <SettingsProviderWithModal value={settingsValue} setShowSettings={setShowSettings}>
          <ModalLayer />

          <AppNavbar
            showSettings={showSettings}
            onToggleSettings={handleToggleSettings}
            onCloseSettings={handleCloseSettings}
            syncStatus={syncStatus}
            user={user}
            isFirebaseEnabled={isFirebaseEnabled}
            signInWithGoogle={signInWithGoogle}
            signOut={signOut}
            signInLoading={signInLoading}
            userImageError={userImageError}
            setUserImageError={setUserImageError}
            showMoreMenu={showMoreMenu}
            onCloseMoreMenu={handleCloseMoreMenu}
            setShowMoreMenu={setShowMoreMenu}
            onGoToWorld={onGoToWorld}
            gameState={gameState}
            onSwitchHabit={onSwitchHabit}
          />

          <main className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6">
            <section className="lg:col-span-4 flex flex-col gap-3 lg:gap-4 order-2 lg:order-1 lg:sticky lg:top-8 lg:self-start">
              <PetDisplay
                habit={activeHabit}
                justStamped={justStamped}
                className="w-full flex-shrink-0"
                onRetire={onRetireHabit}
              />
              <div className="flex-shrink-0">
                <StatsBar habit={activeHabit} monthlyCount={currentMonthCount} />
              </div>
            </section>

            <section className="lg:col-span-8 flex flex-col gap-3 lg:gap-4 order-1 lg:order-2">
              <div className="flex justify-end px-1 flex-shrink-0 z-10">
                <div className="gd-segment" role="group" aria-label="日曆檢視模式">
                  <button
                    onClick={handleSetCalendarModeSingle}
                    className="gd-segment-item"
                    data-active={calendarMode === 'single'}
                    aria-label="單項日曆"
                    aria-pressed={calendarMode === 'single'}
                  >
                    <CalendarIcon size={14} /> 單項
                  </button>
                  <button
                    onClick={handleSetCalendarModeOverall}
                    className="gd-segment-item"
                    data-active={calendarMode === 'overall'}
                    aria-label="整體日曆"
                    aria-pressed={calendarMode === 'overall'}
                  >
                    <LayoutGrid size={14} /> 整體
                  </button>
                </div>
              </div>

              <div className="relative min-h-[540px] rounded-5xl overflow-hidden bg-white dark:bg-slate-800/80 border border-slate-200/70 dark:border-white/5 shadow-md transition-shadow duration-300 hover:shadow-lg">
                <div
                  className="absolute inset-0 pointer-events-none z-0 dark:hidden"
                  style={{
                    backgroundImage: 'radial-gradient(rgb(20, 184, 166, 0.12) 1px, transparent 1px)',
                    backgroundSize: '20px 20px',
                  }}
                  aria-hidden
                />
                <div
                  className="absolute inset-0 pointer-events-none z-0 hidden dark:block"
                  style={{
                    backgroundImage: 'radial-gradient(rgb(71, 85, 105) 1px, transparent 1px)',
                    backgroundSize: '20px 20px',
                  }}
                  aria-hidden
                />
                <div className="relative z-10 flex flex-col p-3 md:p-5">
                  {calendarMode === 'single' ? (
                    <CalendarView
                      habit={activeHabit}
                      onStamp={handleStamp}
                      isTodayStamped={isTodayStamped()}
                      style={gameState.calendarStyle}
                      selectedSound={gameState.selectedSound}
                      gameState={gameState}
                    />
                  ) : (
                    <OverallCalendarView habits={gameState.habits} style={gameState.calendarStyle} />
                  )}
                </div>
              </div>
            </section>
          </main>
        </SettingsProviderWithModal>
      </ModalProvider>
      </div>
    </div>
  );
}

export default MainHabitView;

