
import React, { memo } from 'react';
import { Flame, Calendar, Trophy } from 'lucide-react';
import { Habit } from '../types';
import { useCountUp } from '../hooks/useCountUp';

interface Props {
  habit: Habit;
  monthlyCount: number;
}

interface StatProps {
  icon: React.ReactNode;
  value: number;
  label: string;
  /** Tint classes for the icon chip — the only colour each stat carries. */
  tint: string;
  /** Extra emphasis while this stat is in a "hot" state. */
  highlight?: boolean;
  badge?: string;
}

function Stat({ icon, value, label, tint, highlight = false, badge }: StatProps) {
  const shown = useCountUp(value);

  return (
    <div className="relative flex-1 flex flex-col items-center gap-2 px-2 py-1 rounded-2xl transition-colors duration-200 hover:bg-slate-50 dark:hover:bg-white/5">
      {badge && (
        <span className="absolute -top-1 right-1 px-1.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-400/15 text-[9px] font-bold text-amber-700 dark:text-amber-300">
          {badge}
        </span>
      )}
      <div
        className={`w-9 h-9 rounded-full flex items-center justify-center transition-shadow duration-300 ${tint} ${
          highlight ? 'shadow-[0_0_16px_-2px_rgb(249_115_22_/_0.55)]' : ''
        }`}
      >
        {icon}
      </div>
      <span
        key={value}
        className="gd-numeric gd-pop text-3xl font-bold text-slate-800 dark:text-slate-50 leading-none"
      >
        {shown}
      </span>
      <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 tracking-wider">
        {label}
      </span>
    </div>
  );
}

const StatsBar: React.FC<Props> = memo(function StatsBar({ habit, monthlyCount }) {
  const onFire = habit.currentStreak >= 3;
  const atPersonalBest = habit.currentStreak > 0 && habit.currentStreak >= habit.longestStreak;

  return (
    <div className="gd-card px-4 py-6 flex items-stretch w-full">
      <Stat
        icon={
          <Flame
            size={18}
            className={`text-orange-500 dark:text-orange-400 ${onFire ? 'gd-flame-live' : ''}`}
            fill={habit.currentStreak > 0 ? 'currentColor' : 'none'}
          />
        }
        value={habit.currentStreak}
        label="連續天數"
        tint="bg-orange-50 dark:bg-orange-500/10"
        highlight={onFire}
        badge={atPersonalBest ? '新高' : undefined}
      />

      <div className="w-px my-2 bg-slate-200/70 dark:bg-white/5" aria-hidden />

      <Stat
        icon={<Calendar size={18} className="text-primary dark:text-primary-light" />}
        value={monthlyCount}
        label="本月達成"
        tint="bg-primary-50 dark:bg-primary/15"
      />

      <div className="w-px my-2 bg-slate-200/70 dark:bg-white/5" aria-hidden />

      <Stat
        icon={<Trophy size={18} className="text-amber-500 dark:text-amber-400" />}
        value={habit.longestStreak}
        label="最高紀錄"
        tint="bg-amber-50 dark:bg-amber-500/10"
      />
    </div>
  );
});

export default StatsBar;
