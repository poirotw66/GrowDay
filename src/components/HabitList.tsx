import React, { memo } from 'react';
import { Plus, Book, Check } from 'lucide-react';
import { GameState, Habit } from '../types';
import { STAMP_ICONS } from '../utils/stampIcons';
import { getTodayString } from '../utils/dateUtils';

interface Props {
  gameState: GameState;
  onSwitch: (id: string) => void;
  onAdd: () => void;
  onOpenCompendium: () => void;
}

interface RowProps {
  habit: Habit;
  isActive: boolean;
  isDone: boolean;
  onSelect: () => void;
}

function HabitRow({ habit, isActive, isDone, onSelect }: RowProps) {
  const Icon = STAMP_ICONS[habit.stampIcon] ?? Check;

  return (
    <button
      onClick={onSelect}
      aria-pressed={isActive}
      aria-label={`切換至習慣：${habit.name}`}
      className={`w-full flex items-center gap-3 p-3 rounded-2xl text-left cursor-pointer
                  transition-[background-color,border-color] duration-200
                  border ${
                    isActive
                      ? 'bg-primary-50 dark:bg-primary/10 border-primary/30'
                      : 'bg-white dark:bg-slate-800 border-slate-200/70 dark:border-white/5 hover:bg-slate-50 dark:hover:bg-slate-700/60'
                  }
                  focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2
                  dark:focus-visible:ring-offset-slate-900`}
    >
      {/* Muted tint of the habit's own stamp colour, so the row is identifiable
          without turning the list into a colour chart. */}
      <span
        className="w-10 h-10 rounded-full shrink-0 flex items-center justify-center"
        style={{ backgroundColor: `${habit.stampColor}1F`, color: habit.stampColor }}
        aria-hidden
      >
        <Icon size={18} />
      </span>

      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
          {habit.name}
        </span>
        <span className="block text-xs text-slate-400 dark:text-slate-500 truncate">
          {isDone ? '今日已完成' : '待打卡'}
          {habit.currentStreak > 0 && (
            <> · <span className="gd-numeric">連續 {habit.currentStreak} 天</span></>
          )}
        </span>
      </span>

      <span
        className={`shrink-0 gd-numeric text-[11px] font-semibold px-2 py-1 rounded-full ${
          isDone
            ? 'bg-primary/10 text-primary-dark dark:text-primary-light'
            : 'bg-slate-100 dark:bg-white/5 text-slate-500 dark:text-slate-400'
        }`}
      >
        Lv.{habit.currentLevel}
      </span>
    </button>
  );
}

/**
 * The habits as a vertical list rather than a scrolling chip row: each one
 * shows its own state instead of only its name, and the active habit is a
 * selection within a list rather than a coloured pill.
 */
const HabitList: React.FC<Props> = memo(function HabitList({
  gameState,
  onSwitch,
  onAdd,
  onOpenCompendium,
}) {
  const habits: Habit[] = Object.values(gameState.habits);
  const today = getTodayString();
  const doneCount = habits.filter((h) => h.logs[today]?.stamped).length;

  return (
    <section className="gd-card p-4" aria-label="今日習慣">
      <header className="flex items-baseline justify-between mb-3 px-1">
        <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100">今日習慣</h2>
        <span className="gd-numeric text-xs text-slate-400 dark:text-slate-500">
          {doneCount}/{habits.length}
        </span>
      </header>

      <div className="flex flex-col gap-2">
        {habits.map((habit) => (
          <HabitRow
            key={habit.id}
            habit={habit}
            isActive={habit.id === gameState.activeHabitId}
            isDone={Boolean(habit.logs[today]?.stamped)}
            onSelect={() => onSwitch(habit.id)}
          />
        ))}
      </div>

      <div className="flex gap-2 mt-3">
        <button
          onClick={onAdd}
          aria-label="新增習慣"
          className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold cursor-pointer
                     border border-dashed border-slate-300 dark:border-slate-600
                     text-slate-500 dark:text-slate-400
                     hover:border-primary hover:text-primary dark:hover:text-primary-light
                     transition-colors duration-200
                     focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2
                     dark:focus-visible:ring-offset-slate-900"
        >
          <Plus size={14} /> 新增習慣
        </button>
        <button
          onClick={onOpenCompendium}
          aria-label="圖鑑"
          className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold cursor-pointer
                     bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300
                     hover:bg-slate-200 dark:hover:bg-white/10 transition-colors duration-200
                     focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2
                     dark:focus-visible:ring-offset-slate-900"
        >
          <Book size={14} /> 圖鑑
        </button>
      </div>
    </section>
  );
});

export default HabitList;
