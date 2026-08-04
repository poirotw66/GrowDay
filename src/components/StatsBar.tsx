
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
  badge?: string;
}

function Stat({ icon, value, label, tint, badge }: StatProps) {
  const shown = useCountUp(value);

  return (
    <div className="relative flex-1 flex flex-col items-center gap-1.5 px-2 py-1">
      {badge && (
        <span className="absolute -top-2 -right-1 px-1.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-400/15 text-[9px] font-bold text-amber-700 dark:text-amber-300 z-10">
          {badge}
        </span>
      )}
      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${tint}`}>{icon}</div>
      <span
        key={value}
        className="gd-numeric gd-pop text-xl font-bold text-slate-800 dark:text-slate-50 leading-none"
      >
        {shown}
      </span>
      <span className="text-[11px] text-slate-400 dark:text-slate-500">
        {label}
      </span>
    </div>
  );
}

const StatsBar: React.FC<Props> = memo(function StatsBar({ habit, monthlyCount }) {
  const onFire = habit.currentStreak >= 3;
  const atPersonalBest = habit.currentStreak > 0 && habit.currentStreak >= habit.longestStreak;

  return (
    <div className="gd-card px-3 py-4 flex items-stretch w-full">
      <Stat
        icon={
          <Flame
            size={16}
            className={`text-orange-500 dark:text-orange-400 ${onFire ? 'gd-flame-live' : ''}`}
            fill={habit.currentStreak > 0 ? 'currentColor' : 'none'}
          />
        }
        value={habit.currentStreak}
        label="連續天數"
        tint="bg-orange-50 dark:bg-orange-500/10"
        badge={atPersonalBest ? '新高' : undefined}
      />

      <div className="w-px my-2 bg-slate-200/70 dark:bg-white/5" aria-hidden />

      <Stat
        icon={<Calendar size={16} className="text-primary dark:text-primary-light" />}
        value={monthlyCount}
        label="本月達成"
        tint="bg-primary-50 dark:bg-primary/15"
      />

      <div className="w-px my-2 bg-slate-200/70 dark:bg-white/5" aria-hidden />

      <Stat
        icon={<Trophy size={16} className="text-amber-500 dark:text-amber-400" />}
        value={habit.longestStreak}
        label="最高紀錄"
        tint="bg-amber-50 dark:bg-amber-500/10"
      />
    </div>
  );
});

export default StatsBar;
