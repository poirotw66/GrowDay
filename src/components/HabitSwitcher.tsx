import React, { memo } from 'react';
import { GameState, Habit } from '../types';
import { Plus, Book } from 'lucide-react';

interface Props {
  gameState: GameState;
  onSwitch: (id: string) => void;
  onAdd: () => void;
  onOpenCompendium: () => void;
}

const HabitSwitcher: React.FC<Props> = memo(function HabitSwitcher({ gameState, onSwitch, onAdd, onOpenCompendium }) {
  const habits: Habit[] = Object.values(gameState.habits);

  return (
    <div className="flex gap-2 overflow-x-auto pb-2 -mb-2 scrollbar-hide gd-fade-x items-center">
       {/* Habit Chips */}
       {habits.map(habit => {
          const isActive = habit.id === gameState.activeHabitId;

          return (
             <button
               key={habit.id}
               onClick={() => onSwitch(habit.id)}
               aria-label={`切換至習慣：${habit.name}`}
               aria-pressed={isActive}
               className={`
                  flex items-center gap-2 pl-3 pr-4 py-2 rounded-full border whitespace-nowrap cursor-pointer shrink-0
                  transition-[background-color,color,border-color,box-shadow] duration-200
                  focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900
                  ${isActive
                     ? `border-transparent bg-primary text-white shadow-md`
                     : `border-slate-200/80 dark:border-white/5 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-primary/40 hover:text-primary-dark dark:hover:text-primary-light`
                  }
               `}
             >
                <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-white' : 'bg-slate-300 dark:bg-slate-600'}`} aria-hidden></span>
                <span className="font-semibold text-sm">{habit.name}</span>
                {isActive && <span className="gd-numeric text-xs font-bold text-white/70">Lv.{habit.currentLevel}</span>}
             </button>
          );
       })}

       {/* Add New Button */}
       <button
          onClick={onAdd}
          aria-label="新增習慣"
          className="flex items-center gap-1 px-3 py-2 rounded-full border border-dashed border-slate-300 dark:border-slate-600 text-slate-500 dark:text-slate-400 hover:border-primary dark:hover:border-primary-light hover:text-primary dark:hover:text-primary-light hover:bg-primary/5 dark:hover:bg-primary/10 transition-colors duration-200 whitespace-nowrap text-sm font-medium cursor-pointer shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
       >
          <Plus size={14} /> 新增
       </button>

       <div className="w-px h-5 bg-slate-200 dark:bg-white/10 mx-1 shrink-0"></div>

        {/* Compendium Button */}
       <button
          onClick={onOpenCompendium}
          aria-label="圖鑑"
          className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-white/5 text-slate-600 dark:text-slate-300 hover:text-primary-dark dark:hover:text-primary-light hover:border-primary/40 transition-colors duration-200 whitespace-nowrap text-sm font-semibold cursor-pointer shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
       >
          <Book size={14} /> 圖鑑
       </button>
    </div>
  );
});

export default HabitSwitcher;