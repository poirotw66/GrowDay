
import React, { useState } from 'react';
import { getCalendarDays, getTodayString } from '../utils/dateUtils';
import { Habit, CalendarStyle } from '../types';
import { getContainerClass, getSeasonalColor, getHandDrawnContainerStyle } from '../theme/calendarThemes';
import { ChevronLeft, ChevronRight, Circle, Hexagon, Sun, BookOpen, Star } from 'lucide-react';

interface Props {
  habits: Record<string, Habit>;
  style?: CalendarStyle;
}

const OverallCalendarView: React.FC<Props> = ({ habits, style = 'handdrawn' }) => {
  const [displayDate, setDisplayDate] = useState(new Date());
  
  const year = displayDate.getFullYear();
  const month = displayDate.getMonth();
  const days = getCalendarDays(year, month);
  const todayStr = getTodayString();

  const handlePrevMonth = () => {
    setDisplayDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setDisplayDate(new Date(year, month + 1, 1));
  };

  const weekDays = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

  const getDailyStats = (dateStr: string) => {
    let count = 0;
    const completedHabitNames: string[] = [];
    
    Object.values(habits).forEach((habit: Habit) => {
        if (habit.logs[dateStr]?.stamped) {
            count++;
            completedHabitNames.push(habit.name);
        }
    });
    
    return { count, names: completedHabitNames };
  };

  const getStableRotation = (dateStr: string) => {
    let hash = 0;
    for (let i = 0; i < dateStr.length; i++) {
        hash = ((hash << 5) - hash) + dateStr.charCodeAt(i);
        hash |= 0;
    }
    return (hash % 30) - 15;
  };

  const accentColor = getSeasonalColor(month);
  const containerClass = getContainerClass(style);
  const handDrawnStyle = style === 'handdrawn' ? getHandDrawnContainerStyle() : {};

  return (
    <div className="flex flex-col relative w-full">

      {/* Dynamic Keyframes for Stamp Animation (Centered version) */}
      <style>{`
        @keyframes stamp-entry-centered {
          0% { opacity: 0; transform: rotate(var(--rot-start)) scale(2.5); }
          40% { opacity: 1; transform: rotate(var(--rot-end)) scale(0.9); }
          70% { transform: rotate(var(--rot-end)) scale(1.15); }
          100% { transform: rotate(var(--rot-end)) scale(1.3); opacity: 0.9; }
        }
        .animate-stamp-centered {
          animation: stamp-entry-centered 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
        }
      `}</style>
       
      {/* Handdrawn Seasonal Tape */}
      {style === 'handdrawn' && (
        <>
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-32 h-8 rotate-[1deg] z-20 backdrop-blur-[1px] shadow-sm opacity-80" 
                 style={{ backgroundColor: accentColor, clipPath: 'polygon(2% 0, 100% 0, 98% 100%, 0% 100%)' }}></div>
            <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-32 h-8 bg-slate-100/50 dark:bg-white/10 rotate-[-2deg] z-10" style={{ clipPath: 'polygon(0 0, 98% 0, 100% 100%, 2% 100%)' }}></div>
        </>
      )}

      {/* American Pop Decor */}
      {style === 'american' && (
          <div className="absolute -top-5 right-5 z-20 rotate-12 text-black dark:text-white">
              <Star size={40} fill={accentColor} />
          </div>
      )}

      <div 
        className={`flex flex-col p-4 md:p-5 lg:p-6 relative transition-colors duration-300 ${containerClass}`}
        style={handDrawnStyle}
      >
      
        {/* Header */}
        <div className="flex items-center justify-between mb-3 md:mb-4 px-2 relative z-10 pt-2 md:pt-4 flex-shrink-0">
            <button onClick={handlePrevMonth} className="p-2 hover:bg-black/5 rounded-full transition-colors opacity-60">
            <ChevronLeft size={24} />
            </button>
            <div className="flex flex-col items-center">
                <h3 className={`text-2xl font-black tracking-tighter ${style === 'cny' ? 'text-red-900 dark:text-red-200' : 'text-slate-700 dark:text-slate-50'}`}>
                    {displayDate.toLocaleDateString('en-US', { month: 'short' }).toUpperCase()} 
                    <span className="opacity-60 font-medium text-lg ml-2">{year}</span>
                </h3>
            </div>
            <button onClick={handleNextMonth} className="p-2 hover:bg-black/5 rounded-full transition-colors opacity-60">
            <ChevronRight size={24} />
            </button>
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 mb-2 md:mb-3 flex-shrink-0">
            {weekDays.map((day, i) => (
            <div key={day} className={`text-center text-[10px] font-bold tracking-widest ${i === 0 || i === 6 ? (style === 'cny' ? 'text-red-500 dark:text-red-300' : 'text-indigo-400 dark:text-indigo-300') : 'text-slate-400 dark:text-slate-500'}`}>
                {day}
            </div>
            ))}
        </div>

        {/* Days Grid – natural height, no scroll */}
        <div className="grid grid-cols-7 gap-y-4 gap-x-2 mb-3 md:mb-4 content-start">
            {days.map((dateStr, index) => {
            if (!dateStr) return <div key={`empty-${index}`} />;

            const { count, names } = getDailyStats(dateStr);
            const isToday = dateStr === todayStr;
            
            // Visual style
            let StampIcon = Circle;
            let stampColor = style === 'american' ? 'text-black dark:text-white' : 'text-slate-300 dark:text-slate-600';
            
            if (count >= 3) {
                StampIcon = Sun;
                stampColor = style === 'american' ? 'text-black dark:text-white' : 'text-amber-500 dark:text-amber-400';
            } else if (count === 2) {
                StampIcon = Hexagon;
                stampColor = style === 'american' ? 'text-black dark:text-white' : 'text-indigo-500 dark:text-indigo-300';
            } else if (count === 1) {
                StampIcon = Circle;
                stampColor = style === 'american' ? 'text-black dark:text-white' : 'text-sky-500 dark:text-sky-300';
            }

            const rotation = getStableRotation(dateStr);

            return (
                <div key={dateStr} className="flex flex-col items-center justify-center relative group aspect-square">
                    <div 
                        className={`
                        relative w-full h-full flex items-center justify-center transition-all duration-300
                        ${isToday ? (style === 'minimal' ? '' : 'bg-indigo-50/50 dark:bg-indigo-400/10') : ''}
                        ${style === 'american' ? 'border-2 border-black dark:border-white rounded-none' : ''}
                        `}
                        style={{
                             borderRadius: isToday && style === 'handdrawn' ? '40% 60% 60% 40% / 40% 40% 60% 60%' : (style === 'american' ? '0' : '12px'),
                             ...(style === 'minimal' && isToday ? { boxShadow: `0 0 0 2px var(--gd-ring-bg), 0 0 0 4px ${accentColor}` } : {})
                        }}
                        title={names.join(', ')}
                    >
                        {/* Placeholder dots for empty days */}
                        {count === 0 && !isToday && style !== 'minimal' && style !== 'american' && (
                            <div className="w-1 h-1 bg-slate-200 dark:bg-white/15 rounded-full"></div>
                        )}

                        {/* Date Number */}
                        <span className={`relative z-0 transition-all font-bold text-sm ${count > 0 ? 'scale-75 opacity-70' : 'opacity-100'} ${style === 'cny' ? 'text-red-800 dark:text-red-200' : 'text-slate-500 dark:text-slate-400'} ${style === 'american' ? 'text-black dark:text-white' : ''}`}>
                            {parseInt(dateStr.split('-')[2])}
                        </span>

                        {/* The Ink Stamp */}
                        {count > 0 && (
                            <div 
                                className={`absolute z-10 ${stampColor} mix-blend-multiply dark:mix-blend-normal opacity-90 animate-stamp-centered`}
                                style={{
                                    // Pass dynamic values to CSS variables for keyframes
                                    ['--rot-start' as keyof React.CSSProperties]: `${rotation - 15}deg`,
                                    ['--rot-end' as keyof React.CSSProperties]: `${rotation}deg`,
                                }}
                            >
                                <div className="relative flex items-center justify-center">
                                    <StampIcon size={34} strokeWidth={style === 'american' ? 3 : 2.5} />
                                    {/* Number Inside */}
                                    <span className="absolute text-[10px] font-black tracking-tighter text-current">
                                        {count}
                                    </span>
                                </div>
                            </div>
                        )}
                        
                        {/* Tooltip */}
                        {count > 0 && (
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-max max-w-[150px] bg-slate-800 dark:bg-slate-700 text-white text-[10px] p-2 rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 shadow-xl">
                                {names.map(n => <div key={n} className="truncate">{n}</div>)}
                                <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-800 dark:border-t-slate-700"></div>
                            </div>
                        )}
                    </div>
                </div>
            );
            })}
        </div>
      
        {/* Footer Info – below calendar */}
        <div className="mt-4 pt-2 pb-1 text-center flex items-center justify-center gap-2 text-slate-400/60 dark:text-slate-500/70 flex-shrink-0">
            <BookOpen size={14} />
            <span className="text-[10px] font-bold tracking-widest uppercase">My Journal</span>
        </div>
      </div>
    </div>
  );
};

export default OverallCalendarView;
