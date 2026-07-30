
import React, { useState, useMemo, useCallback, memo } from 'react';
import { getStageConfig, STAGE_THRESHOLDS } from '../utils/gameLogic';
import { Habit, PetStage } from '../types';
import { PartyPopper, Info, X, Medal, Sparkles, ChevronDown, ChevronUp, Sprout } from 'lucide-react';
import { getPetEmoji } from '../utils/petData';

interface Props {
  habit: Habit;
  justStamped: boolean;
  className?: string;
  onRetire: (id: string) => void;
}

const PetDisplay: React.FC<Props> = memo(function PetDisplay({ habit, justStamped, className = "", onRetire }) {
  const config = useMemo(() => getStageConfig(habit.currentLevel, habit.petColor), [habit.currentLevel, habit.petColor]);
  const [showInfo, setShowInfo] = useState(false);
  const [showRetireConfirm, setShowRetireConfirm] = useState(false);
  
  // Compact by default on small screens where vertical space is scarce; on
  // desktop the sidebar has room, so lead with the hero pet.
  // Auto-expand when justStamped is true - derived state pattern
  const [manualExpand, setManualExpand] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches,
  );
  const isExpanded = justStamped || manualExpand;
  
  // Bounce when justStamped is true - directly use prop as animation trigger
  const shouldBounce = justStamped;
  const currentEmoji = useMemo(() => getPetEmoji(habit.petId, config.stage), [habit.petId, config.stage]);
  const isMaxLevel = habit.currentLevel >= STAGE_THRESHOLDS.ADULT;

  // Next level progress calculation (Bar) - memoized
  const { progressPercent, daysToNextStage, nextStageName } = useMemo(() => {
    const expForCurrentLevel = (habit.currentLevel - 1) * 10;
    const progressInLevel = habit.totalExp - expForCurrentLevel;
    const percent = Math.min(100, Math.max(0, (progressInLevel / 10) * 100));
    
    let target = 0;
    let stageName = '';
    
    if (habit.currentLevel < STAGE_THRESHOLDS.BABY) {
      target = STAGE_THRESHOLDS.BABY;
      stageName = '幼年期';
    } else if (habit.currentLevel < STAGE_THRESHOLDS.CHILD) {
      target = STAGE_THRESHOLDS.CHILD;
      stageName = '成長期';
    } else if (habit.currentLevel < STAGE_THRESHOLDS.ADULT) {
      target = STAGE_THRESHOLDS.ADULT;
      stageName = '完全體';
    }
    
    const days = target > 0 ? target - habit.currentLevel : 0;
    
    return { progressPercent: percent, daysToNextStage: days, nextStageName: stageName };
  }, [habit.currentLevel, habit.totalExp]);

  // Stages definition for the timeline UI - memoized
  const timelineStages = useMemo(() => [
      { label: '孵化期', range: `Lv.1 - ${STAGE_THRESHOLDS.BABY - 1}`, emoji: getPetEmoji(habit.petId, PetStage.EGG), reached: true },
      { label: '幼年期', range: `Lv.${STAGE_THRESHOLDS.BABY} - ${STAGE_THRESHOLDS.CHILD - 1}`, emoji: getPetEmoji(habit.petId, PetStage.BABY), reached: habit.currentLevel >= STAGE_THRESHOLDS.BABY },
      { label: '成長期', range: `Lv.${STAGE_THRESHOLDS.CHILD} - ${STAGE_THRESHOLDS.ADULT - 1}`, emoji: getPetEmoji(habit.petId, PetStage.CHILD), reached: habit.currentLevel >= STAGE_THRESHOLDS.CHILD },
      { label: '完全體', range: `Lv.${STAGE_THRESHOLDS.ADULT}+`, emoji: getPetEmoji(habit.petId, PetStage.ADULT), reached: habit.currentLevel >= STAGE_THRESHOLDS.ADULT },
  ], [habit.petId, habit.currentLevel]);

  // Memoized callbacks
  const handleExpand = useCallback(() => setManualExpand(true), []);
  const handleCollapse = useCallback((e: React.MouseEvent) => { e.stopPropagation(); setManualExpand(false); }, []);
  const handleShowInfo = useCallback(() => setShowInfo(true), []);
  const handleCloseInfo = useCallback(() => setShowInfo(false), []);
  const handleShowRetireConfirm = useCallback(() => setShowRetireConfirm(true), []);
  const handleCloseRetireConfirm = useCallback(() => setShowRetireConfirm(false), []);
  const handleRetire = useCallback(() => {
    onRetire(habit.id);
    setShowRetireConfirm(false);
  }, [onRetire, habit.id]);

  // --- COMPACT VIEW (DEFAULT) ---
  if (!isExpanded) {
      return (
          <button
             type="button"
             onClick={handleExpand}
             aria-expanded={false}
             aria-label={`展開 ${habit.name} 的精靈卡片`}
             className={`group w-full text-left ${config.colorBg} rounded-4xl p-4 shadow-sm flex items-center justify-between gap-3 cursor-pointer transition-[box-shadow,transform] duration-300 hover:shadow-md ${className}`}
          >
              <div className="flex items-center gap-4 min-w-0">
                  {/* Mini Avatar */}
                  <div className="w-16 h-16 shrink-0 bg-white/70 dark:bg-white/10 rounded-full flex items-center justify-center text-4xl shadow-xs ring-1 ring-inset ring-white/60 dark:ring-white/10">
                      {currentEmoji}
                  </div>

                  {/* Info */}
                  <div className="min-w-0">
                      <h2 className="text-lg font-bold text-slate-700 dark:text-slate-50 flex items-center gap-2 truncate">
                          {habit.name}
                          {habit.petNickname && (
                            <span className="text-sm font-medium text-slate-500 dark:text-slate-300 truncate">· {habit.petNickname}</span>
                          )}
                          {habit.generation && habit.generation > 1 && (
                             <span className="text-[10px] bg-white/70 dark:bg-white/10 px-2 py-0.5 rounded-full text-slate-500 dark:text-slate-300 shrink-0">Gen {habit.generation}</span>
                          )}
                      </h2>
                      <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300 font-medium">
                          <span className="gd-numeric text-amber-600 dark:text-amber-400 font-bold">Lv.{habit.currentLevel}</span>
                          <span className="w-px h-3 bg-current opacity-25"></span>
                          <span>{config.label}</span>
                      </div>
                      {/* Mini Bar */}
                      <div className="w-32 h-1.5 bg-white/60 dark:bg-black/25 rounded-full mt-2 overflow-hidden">
                          <div className="h-full bg-gradient-to-r from-amber-400 to-orange-400 rounded-full transition-[width] duration-700 ease-out" style={{ width: `${progressPercent}%` }}></div>
                      </div>
                  </div>
              </div>

              {/* Expand Hint */}
              <div className="p-2 shrink-0 bg-white/50 dark:bg-white/10 rounded-full text-slate-500 dark:text-slate-300 transition-transform duration-300 group-hover:translate-y-0.5">
                  <ChevronDown size={22} />
              </div>
          </button>
      );
  }

  // --- EXPANDED VIEW ---
  return (
    <div className={`relative w-full ${config.colorBg} rounded-5xl shadow-md flex flex-col items-center justify-center transition-all duration-700 overflow-hidden min-h-[500px] animate-in slide-in-from-top-4 ${className}`}>

      {/* Decorative background circles */}
      <div className="absolute top-10 left-10 w-32 h-32 bg-white opacity-25 dark:opacity-[0.07] rounded-full blur-2xl animate-sheen"></div>
      <div className="absolute bottom-20 right-10 w-48 h-48 bg-white opacity-25 dark:opacity-[0.07] rounded-full blur-3xl"></div>

      {/* Collapse Button (Top Left - Replaces Info, Info moved next to name) */}
      <button
        onClick={handleCollapse}
        className="absolute top-6 left-6 p-2 bg-white/60 dark:bg-white/10 hover:bg-white/90 dark:hover:bg-white/20 rounded-full text-slate-600 dark:text-slate-200 transition-colors duration-200 z-20 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        title="收起"
        aria-label="收起精靈卡片"
      >
        <ChevronUp size={22} />
      </button>

      {/* Generation Badge (if > 1) */}
      {habit.generation && habit.generation > 1 && (
          <div className="absolute top-7 left-1/2 -translate-x-1/2 bg-white/60 dark:bg-white/10 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold text-slate-600 dark:text-slate-200 border border-white/60 dark:border-white/10 z-20">
              第 {habit.generation} 世代
          </div>
      )}

      {/* Level Badge (Top Right) */}
      <div className="absolute top-6 right-6 bg-white/90 dark:bg-slate-900/70 backdrop-blur-sm px-4 py-2 rounded-full shadow-xs text-sm font-bold text-slate-600 dark:text-slate-200 flex items-center gap-2 z-20">
        <span className="gd-numeric text-amber-500 dark:text-amber-400 text-base">Lv.{habit.currentLevel}</span>
        <span className="w-px h-3 bg-slate-300 dark:bg-white/20"></span>
        <span className="tracking-wide text-xs">{config.label}</span>
      </div>

      {/* The Pet Character */}
      <div 
        className={`relative z-10 transition-transform duration-500 p-8 ${shouldBounce ? 'animate-bounce' : 'animate-float'}`}
      >
         {/* Confetti effect overlay when bouncing */}
         {shouldBounce && (
            <div className="absolute -top-10 left-1/2 -translate-x-1/2 text-amber-500 animate-ping">
               <PartyPopper size={64} />
            </div>
         )}
         
        <div className="text-[9rem] md:text-[11rem] xl:text-[12rem] filter drop-shadow-2xl select-none leading-none">
          {currentEmoji}
        </div>

        {/* Shadow under pet */}
        <div className="w-32 h-6 bg-black opacity-10 dark:opacity-30 rounded-[100%] mx-auto mt-0 blur-md"></div>
      </div>

      {/* Status Text & Info Button */}
      <div className="mt-8 mb-12 text-center z-10 px-8 max-w-lg">
        <div className="flex items-center justify-center gap-2 mb-3">
            <h2 className="font-heading text-3xl font-bold text-slate-700 dark:text-slate-50 tracking-tight">
                {habit.name}
            </h2>
            <button
                onClick={handleShowInfo}
                className="p-1.5 bg-white/50 dark:bg-white/10 hover:bg-white/80 dark:hover:bg-white/20 rounded-full text-slate-600 dark:text-slate-200 transition-colors duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                title="成長指南"
                aria-label="成長指南"
            >
                <Info size={16} />
            </button>
        </div>
        {habit.petNickname && (
          <p className="text-slate-600 dark:text-slate-300 text-base font-medium mb-2">「{habit.petNickname}」</p>
        )}
        <p className="text-slate-600/90 dark:text-slate-300 text-lg font-medium leading-relaxed">
            {shouldBounce ? "太棒了！你的世界正在成長！" : config.description}
        </p>
      </div>

      {/* Progress Bar or Legacy Button */}
      <div className="absolute bottom-0 w-full">
         {isMaxLevel ? (
             <button
                onClick={handleShowRetireConfirm}
                className="w-full py-4 bg-gradient-to-r from-amber-400 to-orange-500 text-white font-bold text-lg flex items-center justify-center gap-2 hover:brightness-110 transition-all duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-inset"
                aria-label="進入榮譽殿堂（傳承）"
             >
                 <Medal size={20} />
                 進入榮譽殿堂 (傳承)
             </button>
         ) : (
             <div className="relative">
                {/* Reward readout for the stamp that just landed */}
                {shouldBounce && (
                    <div className="gd-float-up absolute right-6 -top-2 z-20 pointer-events-none">
                        <span className="gd-numeric px-2.5 py-1 rounded-full bg-amber-400 text-white text-sm font-black shadow-lg">
                            +10 EXP
                        </span>
                    </div>
                )}
                <div className="flex items-end justify-between px-6 pb-2 text-xs font-semibold text-slate-600/80 dark:text-slate-300/80">
                    <span>
                        {daysToNextStage > 0 ? <>距離 {nextStageName} 還有 <span className="gd-numeric text-slate-700 dark:text-slate-100">{daysToNextStage}</span> 天</> : '已達最高階段'}
                    </span>
                    <span className="gd-numeric">{Math.round(progressPercent)}%</span>
                </div>
                <div className="w-full h-2.5 bg-white/40 dark:bg-black/30">
                    <div
                        className={`relative h-full overflow-hidden bg-gradient-to-r from-amber-400 to-orange-400 transition-[width] duration-1000 ease-out shadow-[0_0_12px_rgba(251,191,36,0.55)] ${shouldBounce ? 'gd-shine' : ''}`}
                        style={{ width: `${progressPercent}%` }}
                    />
                </div>
             </div>
         )}
      </div>

      {/* Retirement Confirmation Modal */}
      {showRetireConfirm && (
          <div className="absolute inset-0 z-50 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-8 flex flex-col items-center justify-center animate-in fade-in zoom-in-95 duration-200">
             <div className="w-20 h-20 bg-amber-100 rounded-full flex items-center justify-center text-4xl mb-6 shadow-sm">
                 <Medal size={40} className="text-amber-500" />
             </div>
             <h3 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-2">精靈傳承</h3>
             <p className="text-slate-500 dark:text-slate-400 text-center mb-8 leading-relaxed max-w-xs">
                 恭喜！您的精靈已經達到完美型態。<br/><br/>
                 選擇「退休」將使牠進入榮譽殿堂，並為您提供 <strong className="text-amber-600">永久金幣加成 +10%</strong>。<br/>
                 此習慣將繼承意志，孵化出一顆新蛋（第 {habit.generation ? habit.generation + 1 : 2} 世代）。
             </p>
             <div className="flex flex-col gap-3 w-full max-w-xs">
                 <button 
                    onClick={handleRetire}
                    className="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold flex items-center justify-center gap-2 shadow-xl hover:scale-105 transition-transform duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                    aria-label="確認傳承"
                 >
                     <Sparkles size={18} className="text-amber-400" />
                     確認傳承
                 </button>
                 <button 
                    onClick={handleCloseRetireConfirm}
                    className="w-full py-3 text-slate-400 dark:text-slate-500 font-bold hover:text-slate-600 dark:hover:text-slate-300 transition-colors duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset"
                    aria-label="稍後再說"
                 >
                     稍後再說
                 </button>
             </div>
          </div>
      )}

      {/* Growth Guide Modal/Overlay */}
      {showInfo && (
        <div className="absolute inset-0 z-50 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-6 flex flex-col animate-in fade-in zoom-in-95 duration-200 overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
                <h3 className="font-heading text-2xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                    <Sprout size={22} className="text-primary" /> 成長指南
                </h3>
                <button 
                    onClick={handleCloseInfo}
                    className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full text-slate-500 dark:text-slate-400 transition-colors duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:ring-offset-2"
                    aria-label="關閉成長指南"
                >
                    <X size={24} />
                </button>
            </div>

            <div className="flex-1 flex flex-col items-center justify-start max-w-md mx-auto w-full">
                {/* Next Goal Highlight */}
                {daysToNextStage > 0 ? (
                    <div className="bg-gradient-to-r from-orange-100 to-amber-100 dark:from-orange-900/30 dark:to-amber-900/30 border border-orange-200 dark:border-orange-700 rounded-2xl p-4 w-full mb-8 text-center shadow-sm">
                        <p className="text-slate-600 dark:text-slate-300 font-medium mb-1">距離下一階段 <span className="text-orange-600 dark:text-orange-400 font-bold">{nextStageName}</span></p>
                        <p className="text-3xl font-bold text-slate-800 dark:text-slate-100">
                            再堅持 <span className="text-orange-500 dark:text-orange-400 text-4xl">{daysToNextStage}</span> 天
                        </p>
                    </div>
                ) : (
                    <div className="bg-gradient-to-r from-yellow-100 to-amber-100 dark:from-amber-900/30 dark:to-yellow-900/30 border border-yellow-200 dark:border-amber-700 rounded-2xl p-4 w-full mb-8 text-center shadow-sm">
                        <p className="text-amber-700 dark:text-amber-300 font-bold text-lg">🎉 已達到最高階段！</p>
                        <p className="text-amber-600 dark:text-amber-400 text-sm">您可以選擇讓精靈退休以獲得永久加成。</p>
                    </div>
                )}

                {/* Timeline */}
                <div className="w-full space-y-4">
                    {timelineStages.map((stage, index) => (
                        <div key={stage.label} className={`relative flex items-center gap-4 p-3 rounded-xl transition-all ${stage.reached ? 'opacity-100' : 'opacity-40 grayscale'}`}>
                            {/* Connector Line */}
                            {index !== timelineStages.length - 1 && (
                                <div className="absolute left-8 top-12 bottom-[-20px] w-1 bg-slate-200 dark:bg-slate-600 -z-10"></div>
                            )}

                            <div className={`w-16 h-16 rounded-full flex items-center justify-center text-3xl shadow-sm border-4 ${stage.reached ? 'bg-white dark:bg-slate-700 border-orange-200 dark:border-orange-500' : 'bg-slate-100 dark:bg-slate-700 border-slate-200 dark:border-slate-600'}`}>
                                {stage.emoji}
                            </div>
                            
                            <div className="flex-1">
                                <div className="flex justify-between items-center mb-1">
                                    <h4 className={`font-bold text-lg ${stage.reached ? 'text-slate-800 dark:text-slate-100' : 'text-slate-500 dark:text-slate-400'}`}>
                                        {stage.label}
                                    </h4>
                                    {(() => {
                                        const nextStageMatch = timelineStages[index + 1]?.range.match(/\d+/);
                                        const currentStageMatch = stage.range.match(/\d+/);
                                        const nextThreshold = nextStageMatch ? parseInt(nextStageMatch[0], 10) : 999;
                                        const currentThreshold = currentStageMatch ? parseInt(currentStageMatch[0], 10) : 0;
                                        
                                        if (stage.reached && habit.currentLevel < nextThreshold && habit.currentLevel >= currentThreshold) {
                                            return <span className="px-2 py-0.5 bg-orange-100 dark:bg-orange-900/50 text-orange-600 dark:text-orange-300 text-xs font-bold rounded-full">CURRENT</span>;
                                        }
                                        return null;
                                    })()}
                                </div>
                                <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">{stage.range}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
      )}
    </div>
  );
});

export default PetDisplay;
