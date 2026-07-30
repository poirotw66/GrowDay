
import React, { useState } from 'react';
import { Sparkles, ArrowRight, ArrowLeft, Check } from 'lucide-react';
import { STAMP_OPTIONS, STAMP_COLORS, DEFAULT_STAMP_COLOR } from '../utils/stampIcons';
import { PetColor } from '../types';
import { getColorName } from '../utils/petData';

interface Props {
  onComplete: (name: string, icon: string, color: PetColor, stampColor: string) => void;
  isAddingNew?: boolean; // If true, change text slightly
  onCancel?: () => void;
}

const COLOR_OPTIONS: { id: PetColor, emoji: string }[] = [
    { id: 'red', emoji: '🔥' },
    { id: 'blue', emoji: '💧' },
    { id: 'green', emoji: '🌿' },
    { id: 'purple', emoji: '🔮' },
];

const Onboarding: React.FC<Props> = ({ onComplete, isAddingNew = false, onCancel }) => {
  const [step, setStep] = useState(1);
  const [habit, setHabit] = useState('');
  const [selectedIcon, setSelectedIcon] = useState('star');
  const [selectedStampColor, setSelectedStampColor] = useState(DEFAULT_STAMP_COLOR);
  const [selectedColor, setSelectedColor] = useState<PetColor>('green');

  // Filter only icons that don't have an unlock hint (Defaults)
  const availableIcons = STAMP_OPTIONS.filter(opt => !opt.unlockHint);

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (habit.trim()) {
      setStep(2);
    }
  };

  const handleFinalSubmit = () => {
    if (habit.trim() && selectedIcon) {
      onComplete(habit.trim(), selectedIcon, selectedColor, selectedStampColor);
    }
  };

  return (
    <div className={`min-h-screen flex flex-col items-center justify-center p-6 bg-surface dark:bg-slate-900 text-slate-800 dark:text-slate-100 transition-colors duration-300 overflow-hidden ${isAddingNew ? 'fixed inset-0 z-50' : ''}`}>
      <div
        className="pointer-events-none absolute inset-0"
        aria-hidden
        style={{
          backgroundImage:
            'radial-gradient(45rem 30rem at 50% -10%, rgb(20 184 166 / 0.16), transparent 60%), radial-gradient(35rem 24rem at 85% 100%, rgb(249 115 22 / 0.10), transparent 60%)',
        }}
      />
      <div className="relative max-w-2xl w-full gd-card rounded-5xl shadow-xl p-8 lg:p-12 text-center overflow-y-auto max-h-[90vh] animate-rise">

        {/* Progress Indicator */}
        <div className="flex justify-center gap-2 mb-8" role="progressbar" aria-valuenow={step} aria-valuemin={1} aria-valuemax={3} aria-label="設定進度">
            {[1, 2, 3].map((n) => (
              <span
                key={n}
                className={`h-2 rounded-full transition-all duration-300 ${
                  step === n
                    ? 'w-8 bg-primary'
                    : step > n
                      ? 'w-2 bg-primary/40'
                      : 'w-2 bg-slate-200 dark:bg-white/10'
                }`}
              />
            ))}
        </div>

        {/* Step 1: Naming */}
        {step === 1 && (
          <div className="animate-in fade-in slide-in-from-right-4 duration-300">
            <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-8 bg-gradient-to-br from-primary-100 to-primary-200 dark:from-primary/25 dark:to-primary/10 shadow-sm">
              <Sparkles className="w-10 h-10 text-primary dark:text-primary-light" />
            </div>

            <h1 className="font-heading text-3xl lg:text-4xl font-bold mb-4 text-slate-800 dark:text-slate-100 tracking-tight">
                {isAddingNew ? "開啟一個新世界" : "歡迎來到 GrowDay"}
            </h1>
            <p className="text-slate-500 dark:text-slate-400 mb-10 text-lg max-w-lg mx-auto leading-relaxed">
              {isAddingNew 
                ? "又準備好挑戰新的目標了嗎？這次想培養什麼習慣？" 
                : "讓我們開始建造你的小世界。每天一點點，你的世界就會長大。請問，你想培養的一個習慣是什麼？"}
            </p>

            <form onSubmit={handleNextStep} className="space-y-8 max-w-md mx-auto">
              <div>
                <input
                  type="text"
                  value={habit}
                  onChange={(e) => setHabit(e.target.value)}
                  placeholder="例如：閱讀 10 分鐘、喝水、運動..."
                  className="w-full text-center text-2xl p-6 rounded-3xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-slate-800 dark:text-slate-100 focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-800 transition-colors duration-200 placeholder:text-slate-300 dark:placeholder:text-slate-500"
                  maxLength={25}
                  autoFocus
                />
              </div>

              <div className="flex gap-3">
                 {isAddingNew && onCancel && (
                    <button type="button" onClick={onCancel} className="gd-btn-ghost flex-1 py-4">
                        取消
                    </button>
                 )}
                 <button
                    type="submit"
                    disabled={!habit.trim()}
                    className="gd-btn-primary flex-[2] py-4 text-lg tracking-wide"
                 >
                    下一步 <ArrowRight size={20} />
                 </button>
              </div>
            </form>
          </div>
        )}

        {/* Step 2: Color Selection (Egg) */}
        {step === 2 && (
          <div className="animate-in fade-in slide-in-from-right-4 duration-300">
             <div className="mb-6">
                <h1 className="font-heading text-3xl font-bold mb-3 text-slate-800 dark:text-slate-100 tracking-tight">選擇精靈蛋的顏色</h1>
                <p className="text-slate-500 dark:text-slate-400 text-lg">
                    不同顏色的蛋孕育著不同屬性的精靈。<br/>
                    這隻精靈將會是你這個目標的專屬守護者。
                </p>
             </div>

             <div className="grid grid-cols-2 gap-4 mb-10 max-w-md mx-auto">
                {COLOR_OPTIONS.map((opt) => (
                    <button
                        key={opt.id}
                        onClick={() => setSelectedColor(opt.id)}
                        aria-pressed={selectedColor === opt.id}
                        className={`
                            relative p-6 rounded-3xl border-2 cursor-pointer flex flex-col items-center gap-3
                            transition-[border-color,background-color,box-shadow,filter] duration-300
                            focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-800
                            ${selectedColor === opt.id
                                ? 'border-primary bg-primary-50 dark:bg-primary/10 shadow-md'
                                : 'border-transparent bg-slate-50 dark:bg-white/5 hover:bg-slate-100 dark:hover:bg-white/10 grayscale hover:grayscale-0'
                            }
                        `}
                    >
                        <div className={`text-6xl ${selectedColor === opt.id ? 'animate-bounce-short' : ''}`}>🥚</div>
                        <div className="font-bold text-lg text-slate-700 dark:text-slate-200">
                             {getColorName(opt.id)}
                             <span className="ml-2 text-xl">{opt.emoji}</span>
                        </div>
                        {selectedColor === opt.id && (
                             <div className="absolute top-3 right-3 text-primary">
                                 <Sparkles size={20} fill="currentColor" />
                             </div>
                        )}
                    </button>
                ))}
             </div>

             <div className="flex gap-3 max-w-md mx-auto">
                <button onClick={() => setStep(1)} className="gd-btn-ghost flex-1 py-4">
                    <ArrowLeft size={20} /> 返回
                </button>
                <button onClick={() => setStep(3)} className="gd-btn-primary flex-[2] py-4 tracking-wide">
                    選好了
                </button>
             </div>
          </div>
        )}

        {/* Step 3: Icon & Color Selection */}
        {step === 3 && (
          <div className="animate-in fade-in slide-in-from-right-4 duration-300">
             <div className="mb-6">
                <h1 className="font-heading text-3xl font-bold mb-3 text-slate-800 dark:text-slate-100 tracking-tight">選擇你的打卡印章</h1>
                <p className="text-slate-500 dark:text-slate-400 text-lg">
                    最後，選一個喜歡的圖案和顏色。<br/>
                    這將是你每天努力的證明。
                </p>
             </div>

             {/* Icon Grid */}
             <div className="grid grid-cols-4 sm:grid-cols-5 gap-3 mb-6 max-w-lg mx-auto">
                {availableIcons.map((option) => {
                    const Icon = option.icon;
                    const isSelected = selectedIcon === option.id;
                    return (
                        <button
                            key={option.id}
                            onClick={() => setSelectedIcon(option.id)}
                            aria-pressed={isSelected}
                            aria-label={option.id}
                            className={`
                                aspect-square flex flex-col items-center justify-center rounded-2xl cursor-pointer
                                transition-[background-color,color,box-shadow] duration-200
                                focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-800
                                ${isSelected
                                    ? 'bg-white dark:bg-slate-700 shadow-md ring-2 ring-primary'
                                    : 'bg-slate-50 dark:bg-white/5 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10'
                                }
                            `}
                        >
                            <Icon size={28} fill={isSelected ? "currentColor" : "none"} style={{ color: isSelected ? selectedStampColor : undefined }} />
                        </button>
                    );
                })}
             </div>
             
             {/* Color Picker */}
             <div className="flex flex-wrap justify-center gap-3 mb-10 max-w-md mx-auto bg-slate-50 dark:bg-white/5 p-4 rounded-3xl border border-slate-100 dark:border-white/10">
                {STAMP_COLORS.map((color) => {
                    const isSelected = selectedStampColor === color.hex;
                    return (
                        <button
                            key={color.id}
                            onClick={() => setSelectedStampColor(color.hex)}
                            aria-pressed={isSelected}
                            aria-label={color.id}
                            className={`
                                w-8 h-8 rounded-full cursor-pointer flex items-center justify-center ring-1 ring-inset ring-black/10
                                transition-[box-shadow] duration-200
                                focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-800
                                ${isSelected ? 'shadow-[0_0_0_3px_white,0_0_0_5px_var(--color-primary)] dark:shadow-[0_0_0_3px_var(--color-slate-800),0_0_0_5px_var(--color-primary-light)]' : 'hover:shadow-md'}
                            `}
                            style={{ backgroundColor: color.hex }}
                        >
                            {isSelected && <Check size={14} className="text-white drop-shadow" />}
                        </button>
                    );
                })}
             </div>

             <div className="flex gap-3 max-w-md mx-auto">
                <button onClick={() => setStep(2)} className="gd-btn-ghost flex-1 py-4">
                    <ArrowLeft size={20} /> 返回
                </button>
                <button
                    onClick={handleFinalSubmit}
                    className="gd-btn flex-[2] py-4 text-white shadow-md hover:shadow-lg tracking-wide focus-visible:ring-primary"
                    style={{ backgroundColor: selectedStampColor }}
                >
                    開始旅程
                </button>
             </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default Onboarding;
