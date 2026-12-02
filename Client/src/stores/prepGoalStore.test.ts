import { describe, it, expect, beforeEach } from 'vitest';
import {
  usePrepGoalStore,
  getLocalDateKey,
  getWeeklyActivity,
  computeStreakDays,
} from './prepGoalStore';

describe('prepGoalStore', () => {
  beforeEach(() => {
    usePrepGoalStore.setState({ dailyTarget: 3, logByDate: {} });
  });

  it('clamps daily target between 1 and 10', () => {
    usePrepGoalStore.getState().setDailyTarget(0);
    expect(usePrepGoalStore.getState().dailyTarget).toBe(1);

    usePrepGoalStore.getState().setDailyTarget(99);
    expect(usePrepGoalStore.getState().dailyTarget).toBe(10);

    usePrepGoalStore.getState().setDailyTarget(5);
    expect(usePrepGoalStore.getState().dailyTarget).toBe(5);
  });

  it('records daily prep activity and computes 7-day bars and streak', () => {
    const fixedNow = new Date(2026, 11, 2, 12, 0, 0);
    const todayKey = getLocalDateKey(fixedNow);
    const yesterday = new Date(fixedNow);
    yesterday.setDate(fixedNow.getDate() - 1);
    const yesterdayKey = getLocalDateKey(yesterday);

    const log = {
      [yesterdayKey]: 2,
      [todayKey]: 4,
    };

    const weekly = getWeeklyActivity(log, fixedNow);
    expect(weekly).toHaveLength(7);
    expect(weekly[6].count).toBe(4);
    expect(weekly[6].isToday).toBe(true);
    expect(computeStreakDays(log, fixedNow)).toBe(2);

    usePrepGoalStore.getState().recordActivity(2);
    expect(usePrepGoalStore.getState().logByDate[getLocalDateKey()]).toBe(2);
  });
});
