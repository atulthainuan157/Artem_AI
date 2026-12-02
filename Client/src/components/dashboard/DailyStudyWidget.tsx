import React from 'react';
import { Flame, Plus, Minus, CheckCircle2 } from 'lucide-react';
import { Card, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import {
  usePrepGoalStore,
  getLocalDateKey,
  getWeeklyActivity,
  computeStreakDays,
} from '@/stores/prepGoalStore';
import { cn } from '@/lib/utils';

export const DailyStudyWidget: React.FC = () => {
  const { dailyTarget, logByDate, setDailyTarget, recordActivity } = usePrepGoalStore();

  const todayKey = getLocalDateKey();
  const todayCount = logByDate[todayKey] || 0;
  const weekly = getWeeklyActivity(logByDate);
  const maxBar = Math.max(dailyTarget, ...weekly.map((d) => d.count), 1);
  const streak = computeStreakDays(logByDate);
  const goalMet = todayCount >= dailyTarget;

  return (
    <Card className="card-4d-rim">
      <CardHeader className="flex-wrap gap-3">
        <div className="flex items-center gap-2.5">
          <span className="badge-3d w-8 h-8 rounded-md bg-amber-accent/15 text-amber-accent border border-amber-accent/35 inline-flex items-center justify-center">
            <Flame className="w-4 h-4" />
          </span>
          <div>
            <CardTitle>Daily Prep Goal &amp; 7-Day Activity</CardTitle>
            <p className="text-caption text-text-muted">
              Tracks practice answers, Q&amp;A reviews, and manual daily study check-ins
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant={goalMet ? 'success' : 'warning'} size="sm" dot>
            {streak} day{streak === 1 ? '' : 's'} streak
          </Badge>
          <div className="inline-flex items-center gap-1 bg-surface-soft border border-border rounded-md p-1">
            <button
              type="button"
              onClick={() => setDailyTarget(dailyTarget - 1)}
              disabled={dailyTarget <= 1}
              className="btn-3d btn-3d-secondary w-6 h-6 rounded inline-flex items-center justify-center text-text-secondary hover:text-text-primary disabled:opacity-40"
              aria-label="Decrease daily goal"
            >
              <Minus className="w-3 h-3" />
            </button>
            <span className="px-2 font-mono text-caption font-semibold text-text-primary">
              Target: {dailyTarget}
            </span>
            <button
              type="button"
              onClick={() => setDailyTarget(dailyTarget + 1)}
              disabled={dailyTarget >= 10}
              className="btn-3d btn-3d-secondary w-6 h-6 rounded inline-flex items-center justify-center text-text-secondary hover:text-text-primary disabled:opacity-40"
              aria-label="Increase daily goal"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
        </div>
      </CardHeader>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-baseline justify-between">
            <span className="text-body-sm font-medium text-text-secondary">Today&apos;s Completed Units</span>
            <span className="font-mono text-body font-bold text-text-primary">
              <span className={goalMet ? 'text-emerald' : 'text-cyan'}>{todayCount}</span>
              <span className="text-text-muted font-normal"> / {dailyTarget}</span>
            </span>
          </div>
          <ProgressBar
            value={todayCount}
            max={dailyTarget}
            size="md"
            color={goalMet ? 'var(--emerald)' : 'var(--cyan)'}
          />
          <div className="flex items-center justify-between pt-1">
            <span className="text-caption text-text-muted">
              {goalMet ? 'Daily target reached' : `${dailyTarget - todayCount} more to hit today's goal`}
            </span>
            <button
              type="button"
              onClick={() => recordActivity(1)}
              className="btn-3d btn-3d-secondary px-2.5 py-1 rounded-md border border-border-strong bg-surface-soft hover:bg-surface-hover text-caption font-medium text-text-primary inline-flex items-center gap-1"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald" />
              <span>+1 Log Focus</span>
            </button>
          </div>
        </div>

        {/* 7-Day Tactile 3D Columns */}
        <div className="lg:col-span-7 grid grid-cols-7 gap-2 items-end h-28 pt-3 px-2 bg-surface-soft/50 border border-border rounded-md">
          {weekly.map((day) => {
            const pct = Math.max(8, Math.round((day.count / maxBar) * 100));
            return (
              <div key={day.key} className="flex flex-col items-center justify-end h-full pb-2 gap-1.5">
                <span className="font-mono text-[10px] text-text-muted">
                  {day.count > 0 ? day.count : ''}
                </span>
                <div className="w-full max-w-[26px] flex-1 flex items-end justify-center">
                  <div
                    className={cn(
                      'w-full rounded-t-sm transition-all duration-300',
                      day.count >= dailyTarget
                        ? 'bg-gradient-to-t from-emerald to-lime-accent shadow-[0_-2px_10px_rgba(52,211,153,0.35)]'
                        : day.count > 0
                          ? 'bg-gradient-to-t from-cobalt to-cyan shadow-[0_-2px_8px_rgba(34,211,238,0.25)]'
                          : 'bg-border/70',
                    )}
                    style={{ height: `${pct}%` }}
                  />
                </div>
                <span
                  className={cn(
                    'font-mono text-[10px]',
                    day.isToday ? 'text-cyan font-bold' : 'text-text-muted',
                  )}
                >
                  {day.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
};

export default DailyStudyWidget;
