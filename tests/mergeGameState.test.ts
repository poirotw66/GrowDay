import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mergeGameState } from '../src/utils/mergeGameState';
import type { GameState, Habit, DayLog } from '../src/types';

function log(date: string, timestamp = 1000): DayLog {
  return { date, stamped: true, timestamp };
}

/** Logs are keyed by date everywhere in the app; keep the fixtures the same. */
function logs(...dates: string[]): Record<string, DayLog> {
  return Object.fromEntries(dates.map((d) => [d, log(d)]));
}

function habit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: 'h1',
    name: '每天閱讀',
    stampIcon: 'star',
    stampColor: '#F97316',
    petColor: 'green',
    petId: 'cactus',
    startDate: '2026-07-01',
    logs: {},
    totalExp: 0,
    currentLevel: 1,
    currentStreak: 0,
    longestStreak: 0,
    generation: 1,
    ...overrides,
  };
}

function state(overrides: Partial<GameState> = {}): GameState {
  return {
    habits: {},
    activeHabitId: null,
    unlockedPets: [],
    unlockedIcons: [],
    isOnboarded: false,
    coins: 0,
    inventory: [],
    world: { unlockedAreas: ['home'], areas: {} },
    retiredPets: [],
    calendarStyle: 'idol_magazine',
    selectedSound: 'thud',
    unlockedAchievements: [],
    ...overrides,
  } as GameState;
}

describe('mergeGameState', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // Fixed "today" so streak recalculation is deterministic.
    vi.setSystemTime(new Date(2026, 6, 5, 12));
  });
  afterEach(() => vi.useRealTimers());

  it('returns local untouched when there is nothing stored', () => {
    const local = state({ coins: 40 });
    expect(mergeGameState(local, null)).toEqual(local);
  });

  describe('check-in logs — the data users would mourn', () => {
    it('keeps days that only exist on the other device', () => {
      const local = state({ habits: { h1: habit({ logs: logs('2026-07-01') }) } });
      const remote = state({ habits: { h1: habit({ logs: logs('2026-07-02') }) } });

      const merged = mergeGameState(local, remote);
      expect(Object.keys(merged.habits.h1.logs).sort()).toEqual(['2026-07-01', '2026-07-02']);
    });

    it('never lets an unstamped copy erase a stamped one', () => {
      const stamped = { '2026-07-01': log('2026-07-01') };
      const blank = { '2026-07-01': { date: '2026-07-01', stamped: false, timestamp: 9999 } };

      expect(mergeGameState(
        state({ habits: { h1: habit({ logs: blank }) } }),
        state({ habits: { h1: habit({ logs: stamped }) } }),
      ).habits.h1.logs['2026-07-01'].stamped).toBe(true);

      // ...in either direction
      expect(mergeGameState(
        state({ habits: { h1: habit({ logs: stamped }) } }),
        state({ habits: { h1: habit({ logs: blank }) } }),
      ).habits.h1.logs['2026-07-01'].stamped).toBe(true);
    });

    it('keeps the original check-in moment when both stamped the same day', () => {
      const early = { '2026-07-01': { ...log('2026-07-01', 100), position: { x: 10, y: 10, rotation: 5 } } };
      const late = { '2026-07-01': log('2026-07-01', 900) };

      const merged = mergeGameState(
        state({ habits: { h1: habit({ logs: late }) } }),
        state({ habits: { h1: habit({ logs: early }) } }),
      );
      expect(merged.habits.h1.logs['2026-07-01'].timestamp).toBe(100);
      expect(merged.habits.h1.logs['2026-07-01'].position).toEqual({ x: 10, y: 10, rotation: 5 });
    });

    it('keeps a habit that only exists on one side', () => {
      const merged = mergeGameState(
        state({ habits: { h1: habit() } }),
        state({ habits: { h2: habit({ id: 'h2', name: '喝水' }) } }),
      );
      expect(Object.keys(merged.habits).sort()).toEqual(['h1', 'h2']);
    });
  });

  describe('experience', () => {
    it('credits the leading balance for days it had not seen', () => {
      // Both started at 100 EXP, then each device stamped different days.
      const local = state({
        habits: { h1: habit({ totalExp: 120, logs: logs('2026-07-01', '2026-07-02') }) },
      });
      const remote = state({
        habits: { h1: habit({ totalExp: 110, logs: logs('2026-07-03') }) },
      });

      // 120 is ahead and had not seen the remote's one day: 120 + 10.
      expect(mergeGameState(local, remote).habits.h1.totalExp).toBe(130);
    });

    it('does not inflate when one side is merely stale', () => {
      const both = logs('2026-07-01', '2026-07-02');
      const local = state({ habits: { h1: habit({ totalExp: 120, logs: both }) } });
      const remote = state({ habits: { h1: habit({ totalExp: 100, logs: logs('2026-07-01') }) } });

      expect(mergeGameState(local, remote).habits.h1.totalExp).toBe(120);
    });

    it('derives the level from the merged experience', () => {
      const local = state({ habits: { h1: habit({ totalExp: 50, currentLevel: 6 }) } });
      const remote = state({ habits: { h1: habit({ totalExp: 90, currentLevel: 10 }) } });

      expect(mergeGameState(local, remote).habits.h1.currentLevel).toBe(10);
    });

    it('lets the more recently retired pet own its identity and reset', () => {
      // Retiring keeps the logs but resets exp, so recomputing from logs would
      // undo it — generation decides instead.
      const both = logs('2026-07-01', '2026-07-02');
      const local = state({
        habits: { h1: habit({ generation: 2, petId: 'sprout', totalExp: 0, logs: both }) },
      });
      const remote = state({
        habits: { h1: habit({ generation: 1, petId: 'cactus', totalExp: 300, logs: both }) },
      });

      const merged = mergeGameState(local, remote).habits.h1;
      expect(merged.generation).toBe(2);
      expect(merged.petId).toBe('sprout');
      expect(merged.totalExp).toBe(0);
    });
  });

  describe('streaks', () => {
    it('recognises a run that only the merge creates', () => {
      // Neither device had two consecutive days on its own.
      const local = state({
        habits: { h1: habit({ logs: logs('2026-07-01', '2026-07-03'), longestStreak: 1 }) },
      });
      const remote = state({
        habits: { h1: habit({ logs: logs('2026-07-02'), longestStreak: 1 }) },
      });

      expect(mergeGameState(local, remote).habits.h1.longestStreak).toBe(3);
    });

    it('never lowers a previously recorded best', () => {
      const local = state({ habits: { h1: habit({ longestStreak: 42 }) } });
      const remote = state({ habits: { h1: habit({ longestStreak: 7 }) } });

      expect(mergeGameState(local, remote).habits.h1.longestStreak).toBe(42);
    });
  });

  describe('collections and balances', () => {
    it('unions everything that is only ever added to', () => {
      const local = state({
        unlockedPets: ['cactus'],
        unlockedIcons: ['star'],
        unlockedAchievements: ['first'],
        inventory: ['lamp'],
        goals: [{ id: 'g1', habitId: 'h1', period: 'weekly', targetDays: 3, coinReward: 10, createdAt: 'x' }],
        completedGoals: [{ goalId: 'g1', completedAt: 'x', periodStart: '2026-06-28' }],
      });
      const remote = state({
        unlockedPets: ['sprout'],
        unlockedIcons: ['heart'],
        unlockedAchievements: ['streak7'],
        inventory: ['rug'],
        goals: [{ id: 'g2', habitId: 'h1', period: 'monthly', targetDays: 20, coinReward: 30, createdAt: 'y' }],
        completedGoals: [{ goalId: 'g1', completedAt: 'y', periodStart: '2026-07-05' }],
      });

      const merged = mergeGameState(local, remote);
      expect(merged.unlockedPets.sort()).toEqual(['cactus', 'sprout']);
      expect(merged.unlockedIcons.sort()).toEqual(['heart', 'star']);
      expect(merged.unlockedAchievements.sort()).toEqual(['first', 'streak7']);
      expect(merged.inventory.sort()).toEqual(['lamp', 'rug']);
      expect(merged.goals?.map((g) => g.id).sort()).toEqual(['g1', 'g2']);
      // Same goal, different periods — both are real completions.
      expect(merged.completedGoals).toHaveLength(2);
    });

    it('does not duplicate a goal completed in the same period', () => {
      const entry = { goalId: 'g1', completedAt: 'x', periodStart: '2026-07-05' };
      const merged = mergeGameState(
        state({ completedGoals: [entry] }),
        state({ completedGoals: [{ ...entry, completedAt: 'y' }] }),
      );
      expect(merged.completedGoals).toHaveLength(1);
    });

    it('prefers over-crediting coins to erasing them', () => {
      expect(mergeGameState(state({ coins: 50 }), state({ coins: 300 })).coins).toBe(300);
      expect(mergeGameState(state({ coins: 300 }), state({ coins: 50 })).coins).toBe(300);
    });

    it('treats area unlocks as permanent but keeps the local layout', () => {
      const merged = mergeGameState(
        state({ world: { unlockedAreas: ['home', 'forest'], areas: { home: { id: 'home' } } } as never }),
        state({ world: { unlockedAreas: ['home', 'beach'], areas: { home: { id: 'remote' } } } as never }),
      );
      expect(merged.world.unlockedAreas.sort()).toEqual(['beach', 'forest', 'home']);
      expect((merged.world.areas as Record<string, { id: string }>).home.id).toBe('home');
    });

    it('keeps onboarding done if either side says so', () => {
      expect(mergeGameState(state({ isOnboarded: false }), state({ isOnboarded: true })).isOnboarded).toBe(true);
    });
  });

  describe('convergence', () => {
    it('is idempotent — merging the result again changes nothing', () => {
      const local = state({
        coins: 90,
        habits: { h1: habit({ totalExp: 120, logs: logs('2026-07-01', '2026-07-02') }) },
        unlockedPets: ['cactus'],
      });
      const remote = state({
        coins: 40,
        habits: { h1: habit({ totalExp: 110, logs: logs('2026-07-03') }) },
        unlockedPets: ['sprout'],
      });

      const once = mergeGameState(local, remote);
      expect(mergeGameState(once, once)).toEqual(once);
      // Same JSON too, so the sync loop settles instead of re-uploading forever.
      expect(JSON.stringify(mergeGameState(once, once))).toBe(JSON.stringify(once));
    });

    it('preserves every check-in regardless of which side is called local', () => {
      const local = state({ habits: { h1: habit({ logs: logs('2026-07-01') }) } });
      const remote = state({ habits: { h1: habit({ logs: logs('2026-07-02') }) } });

      const forward = Object.keys(mergeGameState(local, remote).habits.h1.logs).sort();
      const backward = Object.keys(mergeGameState(remote, local).habits.h1.logs).sort();
      expect(forward).toEqual(backward);
    });
  });

  it('falls back to the stored active habit when the local one is gone', () => {
    const merged = mergeGameState(
      state({ activeHabitId: null }),
      state({ activeHabitId: 'h2', habits: { h2: habit({ id: 'h2' }) } }),
    );
    expect(merged.activeHabitId).toBe('h2');
  });
});
