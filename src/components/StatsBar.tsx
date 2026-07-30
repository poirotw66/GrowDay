
import React, { memo } from 'react';
import { Flame, Calendar, Trophy } from 'lucide-react';
import { Habit } from '../types';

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
}

function Stat({ icon, value, label, tint }: StatProps) {
  return (
    <div className="flex-1 flex flex-col items-center gap-2 px-2 py-1 rounded-2xl transition-colors duration-200 hover:bg-slate-50 dark:hover:bg-white/5">
      <div className={`w-9 h-9 rounded-full flex items-center justify-center ${tint}`}>{icon}</div>
      <span className="gd-numeric text-3xl font-bold text-slate-800 dark:text-slate-50 leading-none">
        {value}
      </span>
      <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 tracking-wider">
        {label}
      </span>
    </div>
  );
}

const StatsBar: React.FC<Props> = memo(function StatsBar({ habit, monthlyCount }) {
  return (
    <div className="gd-card px-4 py-6 flex items-stretch w-full">
      <Stat
        icon={
          <Flame
            size={18}
            className="text-orange-500 dark:text-orange-400"
            fill={habit.currentStreak > 0 ? 'currentColor' : 'none'}
          />
        }
        value={habit.currentStreak}
        label="連續天數"
        tint="bg-orange-50 dark:bg-orange-500/10"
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
