/**
 * Merging two divergent copies of the save.
 *
 * The sync path used to write the whole document with no merge, so two devices
 * open at once meant the later upload silently erased the other's check-ins.
 * This module defines how the copies are reconciled instead.
 *
 * The rules, by kind of field:
 *
 * - **Check-in logs** are unioned per date. This is the data users would
 *   actually mourn, and a date key makes the union unambiguous.
 * - **Append-only collections** (unlocked pets/icons/achievements, inventory,
 *   retired pets, goals, custom stamps) are unioned by identity.
 * - **Spendable and single-valued fields** cannot be unioned meaningfully, so
 *   they resolve to one side. `coins` takes the maximum: in a cosy
 *   single-player game, refunding a purchase in a rare race is a far smaller
 *   harm than deleting a balance the player earned.
 * - **Preferences and world layout** take the local side — the device in the
 *   player's hands is the one they are looking at.
 *
 * Experience points are deliberately *not* recomputed from the logs: retiring
 * a pet resets totalExp while keeping its history, so recomputation would undo
 * the retirement. Instead the larger balance is carried forward and credited
 * for whichever check-ins that side had not seen yet.
 */

import type { GameState, Habit, DayLog, RetiredPet } from '../types';
import type { Goal, CompletedGoal } from '../types/goal';
import type { CustomStamp } from '../types/stamp';
import { calculateLevel, calculateStreak } from './gameLogic';
import { getTodayString } from './dateUtils';

/** Experience granted per check-in. Mirrors the award in useHabitActions. */
const EXP_PER_STAMP = 10;

function unionStrings(a: string[] | undefined, b: string[] | undefined): string[] {
  return Array.from(new Set([...(a ?? []), ...(b ?? [])]));
}

function unionById<T>(a: T[] | undefined, b: T[] | undefined, key: (item: T) => string): T[] {
  const byKey = new Map<string, T>();
  for (const item of [...(a ?? []), ...(b ?? [])]) {
    const k = key(item);
    if (!byKey.has(k)) byKey.set(k, item);
  }
  return Array.from(byKey.values());
}

function unionRecord<T>(
  a: Record<string, T> | undefined,
  b: Record<string, T> | undefined,
): Record<string, T> | undefined {
  if (!a && !b) return undefined;
  return { ...(b ?? {}), ...(a ?? {}) };
}

/**
 * Union of two days' logs. A stamped day always beats an unstamped one, and
 * between two stamped copies the earlier timestamp wins so the original
 * check-in moment (and its stamp placement) is what survives.
 */
function mergeDayLog(a: DayLog | undefined, b: DayLog | undefined): DayLog {
  if (!a) return b as DayLog;
  if (!b) return a;
  if (a.stamped !== b.stamped) return a.stamped ? a : b;
  return (a.timestamp ?? 0) <= (b.timestamp ?? 0) ? a : b;
}

function mergeLogs(
  a: Record<string, DayLog> = {},
  b: Record<string, DayLog> = {},
): Record<string, DayLog> {
  const merged: Record<string, DayLog> = {};
  for (const date of new Set([...Object.keys(a), ...Object.keys(b)])) {
    merged[date] = mergeDayLog(a[date], b[date]);
  }
  return merged;
}

function stampedDates(logs: Record<string, DayLog> = {}): Set<string> {
  return new Set(Object.keys(logs).filter((d) => logs[d]?.stamped));
}

/**
 * Longest run of consecutive stamped days anywhere in the merged history.
 * Recomputed rather than taken from either side, because a run can be created
 * by the merge itself — one device holding Monday and the other Tuesday makes
 * a two-day streak that neither had recorded.
 */
function longestRun(logs: Record<string, DayLog>): number {
  const dates = [...stampedDates(logs)].sort();
  let best = 0;
  let run = 0;
  let previous: number | null = null;

  for (const date of dates) {
    const [y, m, d] = date.split('-').map(Number);
    const current = Date.UTC(y, m - 1, d);
    // Compare in UTC purely as a day counter; both ends are built the same way.
    run = previous !== null && current - previous === 86_400_000 ? run + 1 : 1;
    previous = current;
    if (run > best) best = run;
  }
  return best;
}

function mergeHabit(local: Habit, remote: Habit, today: string): Habit {
  const logs = mergeLogs(local.logs, remote.logs);

  // Retirement bumps the generation and resets progress, so the side that has
  // retired more recently owns the pet's identity and its experience.
  if ((local.generation ?? 1) !== (remote.generation ?? 1)) {
    const newer = (local.generation ?? 1) > (remote.generation ?? 1) ? local : remote;
    return {
      ...newer,
      logs,
      currentStreak: calculateStreak(logs, today),
      longestStreak: Math.max(local.longestStreak ?? 0, remote.longestStreak ?? 0, longestRun(logs)),
    };
  }

  // Same generation: carry the larger balance forward, then credit it for the
  // check-ins it had not seen. Taking the maximum alone would lose the days
  // that only the other device recorded.
  const localStamps = stampedDates(local.logs);
  const remoteStamps = stampedDates(remote.logs);
  const ahead = (local.totalExp ?? 0) >= (remote.totalExp ?? 0) ? local : remote;
  const aheadStamps = ahead === local ? localStamps : remoteStamps;
  const behindStamps = ahead === local ? remoteStamps : localStamps;
  const unseen = [...behindStamps].filter((d) => !aheadStamps.has(d)).length;
  const totalExp = (ahead.totalExp ?? 0) + unseen * EXP_PER_STAMP;

  return {
    // Name, stamp style and nickname are preferences: the device in hand wins.
    ...remote,
    ...local,
    logs,
    totalExp,
    currentLevel: calculateLevel(totalExp),
    currentStreak: calculateStreak(logs, today),
    longestStreak: Math.max(local.longestStreak ?? 0, remote.longestStreak ?? 0, longestRun(logs)),
  };
}

function mergeHabits(
  local: Record<string, Habit> = {},
  remote: Record<string, Habit> = {},
  today: string,
): Record<string, Habit> {
  const merged: Record<string, Habit> = {};
  for (const id of new Set([...Object.keys(local), ...Object.keys(remote)])) {
    const l = local[id];
    const r = remote[id];
    merged[id] = l && r ? mergeHabit(l, r, today) : ((l ?? r) as Habit);
  }
  return merged;
}

/**
 * Reconciles the copy in the player's hands with the one in the cloud.
 *
 * `local` wins ties: it is the device being used right now. Neither argument is
 * mutated, and the operation is commutative for everything that matters
 * (check-ins and unlocks), so it is safe to apply in any order.
 */
export function mergeGameState(local: GameState, remote: GameState | null | undefined): GameState {
  if (!remote) return local;
  const today = getTodayString();

  return {
    ...remote,
    ...local,
    habits: mergeHabits(local.habits, remote.habits, today),
    // Keep whichever habit this device is looking at, as long as it survived.
    activeHabitId:
      local.activeHabitId && (local.habits?.[local.activeHabitId] || remote.habits?.[local.activeHabitId])
        ? local.activeHabitId
        : (remote.activeHabitId ?? local.activeHabitId),
    unlockedPets: unionStrings(local.unlockedPets, remote.unlockedPets),
    unlockedIcons: unionStrings(local.unlockedIcons, remote.unlockedIcons),
    unlockedAchievements: unionStrings(local.unlockedAchievements, remote.unlockedAchievements),
    inventory: unionStrings(local.inventory, remote.inventory),
    isOnboarded: Boolean(local.isOnboarded || remote.isOnboarded),
    // A balance cannot be unioned; prefer over-crediting to erasing.
    coins: Math.max(local.coins ?? 0, remote.coins ?? 0),
    retiredPets: unionById<RetiredPet>(local.retiredPets, remote.retiredPets, (p) => p.id),
    goals: unionById<Goal>(local.goals, remote.goals, (g) => g.id),
    completedGoals: unionById<CompletedGoal>(
      local.completedGoals,
      remote.completedGoals,
      (g) => `${g.goalId}@${g.periodStart}`,
    ),
    customStamps: unionRecord<CustomStamp>(local.customStamps, remote.customStamps),
    world: {
      ...remote.world,
      ...local.world,
      // Unlocking is permanent, so it unions; the decoration layout is a
      // preference and follows the device in hand.
      unlockedAreas: unionStrings(local.world?.unlockedAreas, remote.world?.unlockedAreas),
    },
  };
}

export default mergeGameState;
