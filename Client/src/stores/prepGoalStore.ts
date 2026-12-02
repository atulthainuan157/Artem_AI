import { create } from 'zustand';

const STORAGE_KEY = 'artem_prep_goal_v1';

interface StoredPrepGoal {
  dailyTarget: number;
  logByDate: Record<string, number>;
}

export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getWeeklyActivity(logByDate: Record<string, number>, now = new Date()) {
  const days: Array<{ key: string; label: string; count: number; isToday: boolean }> = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date(now);
    d.setDate(now.getDate() - offset);
    const key = getLocalDateKey(d);
    const label = d.toLocaleDateString('en-US', { weekday: 'short' });
    days.push({
      key,
      label,
      count: logByDate[key] || 0,
      isToday: offset === 0,
    });
  }
  return days;
}

export function computeStreakDays(logByDate: Record<string, number>, now = new Date()): number {
  let streak = 0;
  for (let offset = 0; offset < 90; offset += 1) {
    const d = new Date(now);
    d.setDate(now.getDate() - offset);
    const count = logByDate[getLocalDateKey(d)] || 0;
    if (count > 0) {
      streak += 1;
    } else if (offset === 0) {
      // Allow active streak from yesterday even if today hasn't started yet
      continue;
    } else {
      break;
    }
  }
  return streak;
}

function loadInitial(): StoredPrepGoal {
  try {
    if (typeof localStorage === 'undefined') {
      return { dailyTarget: 3, logByDate: {} };
    }
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { dailyTarget: 3, logByDate: {} };
    const parsed = JSON.parse(raw);
    return {
      dailyTarget: Math.min(10, Math.max(1, Number(parsed.dailyTarget) || 3)),
      logByDate: typeof parsed.logByDate === 'object' && parsed.logByDate ? parsed.logByDate : {},
    };
  } catch {
    return { dailyTarget: 3, logByDate: {} };
  }
}

function persistState(state: StoredPrepGoal) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    // Ignore storage quota or sandbox restrictions
  }
}

interface PrepGoalStore extends StoredPrepGoal {
  setDailyTarget: (target: number) => void;
  recordActivity: (amount?: number) => void;
}

const initial = loadInitial();

export const usePrepGoalStore = create<PrepGoalStore>((set) => ({
  dailyTarget: initial.dailyTarget,
  logByDate: initial.logByDate,

  setDailyTarget: (target) =>
    set((state) => {
      const nextTarget = Math.min(10, Math.max(1, Math.round(target)));
      const next = { dailyTarget: nextTarget, logByDate: state.logByDate };
      persistState(next);
      return next;
    }),

  recordActivity: (amount = 1) =>
    set((state) => {
      const todayKey = getLocalDateKey();
      const current = state.logByDate[todayKey] || 0;
      const nextCount = Math.max(0, current + amount);
      const nextLog = { ...state.logByDate, [todayKey]: nextCount };
      const next = { dailyTarget: state.dailyTarget, logByDate: nextLog };
      persistState(next);
      return next;
    }),
}));
