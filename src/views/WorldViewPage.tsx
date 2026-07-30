import React from 'react';
import WorldView from '../components/WorldView';
import AchievementToast from '../components/AchievementToast';
import type { GameState, PetStage } from '../types';
import type { AchievementDef } from '../utils/achievementData';

export interface WorldViewPageProps {
  gameState: GameState;
  newlyUnlockedAchievements: AchievementDef[];
  onDismissToast: (achievementId: string) => void;
  onBack: () => void;
  buyDecoration: (id: string) => void;
  placeDecoration: (areaId: string, itemId: string) => void;
  removeDecoration: (areaId: string, instanceId: string) => void;
  placePetInArea: (areaId: string, petId: string, stage: PetStage) => void;
  removePetFromArea: (areaId: string, instanceId: string) => void;
  unlockArea: (areaId: string) => void;
}

export function WorldViewPage({
  gameState,
  newlyUnlockedAchievements,
  onDismissToast,
  onBack,
  buyDecoration,
  placeDecoration,
  removeDecoration,
  placePetInArea,
  removePetFromArea,
  unlockArea,
}: WorldViewPageProps) {
  const hasNewAchievement = newlyUnlockedAchievements.length > 0;
  const latestAchievement = hasNewAchievement ? newlyUnlockedAchievements[0] : null;

  return (
    <div className="min-h-screen bg-surface dark:bg-slate-900 font-sans text-ink dark:text-white p-4 lg:p-8 relative flex flex-col items-center transition-colors duration-300">
      <div
        className="pointer-events-none fixed inset-0 z-0 opacity-70 dark:opacity-100"
        aria-hidden
        style={{
          backgroundImage:
            'radial-gradient(60rem 40rem at 12% -10%, rgb(20 184 166 / 0.10), transparent 60%), radial-gradient(50rem 32rem at 95% 8%, rgb(249 115 22 / 0.07), transparent 55%)',
        }}
      />
      <div className="relative z-10 w-full max-w-5xl gd-card rounded-5xl shadow-lg p-4 lg:p-8 min-h-[90vh]">
        <WorldView
          gameState={gameState}
          onBack={onBack}
          buyDecoration={buyDecoration}
          placeDecoration={placeDecoration}
          removeDecoration={removeDecoration}
          placePetInArea={placePetInArea}
          removePetFromArea={removePetFromArea}
          unlockArea={unlockArea}
        />
      </div>

      {latestAchievement && (
        <AchievementToast achievement={latestAchievement} onDismiss={() => onDismissToast(latestAchievement.id)} />
      )}
    </div>
  );
}

export default WorldViewPage;

