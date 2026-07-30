import React from 'react';
import { LogIn, User, Sprout } from 'lucide-react';

const GUEST_CHOICE_KEY = 'growday_guest_choice';

export function getGuestChoiceStored(): boolean {
  return typeof localStorage !== 'undefined' && localStorage.getItem(GUEST_CHOICE_KEY) === 'true';
}

export function setGuestChoiceStored(): void {
  localStorage.setItem(GUEST_CHOICE_KEY, 'true');
}

interface Props {
  onSignIn: () => Promise<void>;
  onContinueAsGuest: () => void;
  signInLoading?: boolean;
  signInError?: string | null;
}

const EntryChoice: React.FC<Props> = ({ onSignIn, onContinueAsGuest, signInLoading = false, signInError = null }) => {
  const handleGuest = () => {
    setGuestChoiceStored();
    onContinueAsGuest();
  };

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center p-6 bg-surface dark:bg-slate-900 text-ink dark:text-slate-100 transition-colors duration-300 overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0"
        aria-hidden
        style={{
          backgroundImage:
            'radial-gradient(45rem 30rem at 50% -10%, rgb(20 184 166 / 0.16), transparent 60%), radial-gradient(35rem 24rem at 85% 100%, rgb(249 115 22 / 0.10), transparent 60%)',
        }}
      />

      <div className="relative max-w-md w-full gd-card rounded-5xl shadow-xl p-8 lg:p-10 text-center animate-rise">
        <div
          className="w-14 h-14 rounded-3xl mx-auto mb-5 flex items-center justify-center text-white
                     bg-gradient-to-br from-primary-light to-primary-dark shadow-md ring-1 ring-inset ring-white/25"
          aria-hidden="true"
        >
          <Sprout size={30} fill="currentColor" />
        </div>
        <h1 className="font-heading text-3xl font-bold text-ink dark:text-slate-100 mb-2">GrowDay</h1>
        <p className="text-slate-500 dark:text-slate-400 mb-8 leading-relaxed">
          使用 Google 登入可跨裝置同步資料，
          <br className="hidden sm:block" />
          或直接開始使用（僅存於本機）。
        </p>
        {signInError && (
          <p className="mb-4 text-sm text-red-600 dark:text-red-400" role="alert">
            登入失敗，請重試。
          </p>
        )}
        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={() => onSignIn()}
            disabled={signInLoading}
            className="gd-btn-primary w-full py-4 text-base"
          >
            <LogIn size={20} />
            {signInLoading ? '登入中…' : 'Google 登入（同步資料）'}
          </button>
          <button
            type="button"
            onClick={handleGuest}
            disabled={signInLoading}
            className="gd-btn-ghost w-full py-4 text-base"
          >
            <User size={20} />
            不登入，直接使用
          </button>
        </div>
      </div>
    </div>
  );
};

export default EntryChoice;
