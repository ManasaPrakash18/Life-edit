import React from 'react';
import { Award, BarChart3, Flame, Gift, Headphones, Plus, Sparkles, Zap } from 'lucide-react';
import {
  BADGE_DEFINITIONS,
  CATEGORY_META,
  DAILY_XP_SPARK_GOAL,
  calculateLevelProgress,
  type LifeCategory,
} from '@life-edit/shared';
import { useLifeEditStore } from '../stores/useLifeEditStore';
import { Badge, Button, Card, SectionHeader } from '../components/ui';
import { TrophyRibbonSticker } from '../components/ui/EditorialIllustrations';

export function InsightsPage() {
  const goals = useLifeEditStore((s) => s.goals);
  const tasks = useLifeEditStore((s) => s.tasks);
  const habits = useLifeEditStore((s) => s.habits);
  const focusHistory = useLifeEditStore((s) => s.focusHistory);
  const xpEvents = useLifeEditStore((s) => s.xpEvents);
  const rewards = useLifeEditStore((s) => s.rewards);
  const unlockedBadgeIds = useLifeEditStore((s) => s.unlockedBadgeIds);
  const todayKey = useLifeEditStore((s) => s.todayKey);
  const redeemReward = useLifeEditStore((s) => s.redeemReward);
  const addCustomReward = useLifeEditStore((s) => s.addCustomReward);
  const triggerCelebration = useLifeEditStore((s) => s.triggerCelebration);

  const [rewardTitle, setRewardTitle] = React.useState('');
  const [rewardCost, setRewardCost] = React.useState('150');

  const totalXp = xpEvents.reduce((sum, e) => sum + e.amount, 0);
  const todayXp = xpEvents
    .filter((e) => e.createdAt.slice(0, 10) === todayKey)
    .reduce((sum, e) => sum + e.amount, 0);
  const level = calculateLevelProgress(totalXp);
  const doneTasks = tasks.filter((t) => t.status === 'completed').length;
  const focusMins = focusHistory.reduce((sum, s) => sum + s.actualMinutes, 0);

  const handleAddReward = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rewardTitle.trim()) return;
    addCustomReward(rewardTitle, Number(rewardCost) || 150);
    setRewardTitle('');
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Joyful Gamification · Positive-Only XP"
        title="Insights & Rewards"
        description="Every small step counts. XP strictly goes up — zero penalties, zero shame streaks."
        action={
          <Button variant="soft" onClick={triggerCelebration}>
            <Sparkles className="w-4 h-4" /> Celebrate Wins
          </Button>
        }
      />

      {/* Soft Neo-Brutalist Level Banner + Retro Ribbon */}
      <Card className="tone-lavender border-2 p-6 space-y-4 shadow-[var(--shadow-md)] animate-pop-in">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <TrophyRibbonSticker className="w-16 h-16 animate-float-slow shrink-0" />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--primary)]">
                Level {level.level} · {level.title}
              </p>
              <h2 className="text-2xl font-extrabold text-[var(--text-primary)] tabular-nums">
                {totalXp} Total XP
              </h2>
            </div>
          </div>
          <Badge tone="peach" className="text-xs px-3 py-1.5">
            Today: {todayXp} / {DAILY_XP_SPARK_GOAL} XP
          </Badge>
        </div>
        <div className="space-y-1.5">
          <div className="h-3 rounded-full bg-[var(--bg-surface)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--primary)] transition-all duration-300"
              style={{ width: `${level.progressPct}%` }}
            />
          </div>
          <p className="text-xs font-medium opacity-85">
            {level.nextLevelThreshold - level.currentLevelXp} XP until Level {level.level + 1} ·{' '}
            {unlockedBadgeIds.length}/{BADGE_DEFINITIONS.length} badges unlocked
          </p>
        </div>
      </Card>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="tone-lavender border">
          <Zap className="w-4 h-4 mb-2" />
          <p className="text-2xl font-extrabold tabular-nums">{totalXp}</p>
          <p className="text-xs opacity-85">Lifetime XP earned</p>
        </Card>
        <Card className="tone-mint border">
          <Sparkles className="w-4 h-4 mb-2" />
          <p className="text-2xl font-extrabold tabular-nums">{doneTasks}</p>
          <p className="text-xs opacity-85">Tasks completed</p>
        </Card>
        <Card className="tone-sky border">
          <Headphones className="w-4 h-4 mb-2" />
          <p className="text-2xl font-extrabold tabular-nums">{focusMins}m</p>
          <p className="text-xs opacity-85">Focused time logged</p>
        </Card>
        <Card className="tone-pink border">
          <Flame className="w-4 h-4 mb-2" />
          <p className="text-2xl font-extrabold tabular-nums">
            {habits.filter((h) => !h.isPaused).length}
          </p>
          <p className="text-xs opacity-85">Active gentle habits</p>
        </Card>
      </div>

      {/* Clean Flat Colourful Category & Goal Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="space-y-4 tone-sky border-2">
          <h2 className="text-base font-bold inline-flex items-center gap-2 text-[var(--text-primary)]">
            <BarChart3 className="w-4.5 h-4.5 text-[var(--primary)]" /> Activity by Life Category
          </h2>
          <div className="space-y-3">
            {(Object.keys(CATEGORY_META) as LifeCategory[]).map((catId) => {
              const cat = CATEGORY_META[catId];
              const count = tasks.filter((t) => t.category === catId).length;
              const max = Math.max(1, ...Object.keys(CATEGORY_META).map((id) => tasks.filter((t) => t.category === id).length));
              const pct = Math.round((count / max) * 100);
              return (
                <div key={catId} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--text-primary)]">{cat.label}</span>
                    <span className="text-[var(--text-muted)] tabular-nums">
                      {count} task{count === 1 ? '' : 's'}
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[var(--bg-surface-muted)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(count > 0 ? 8 : 0, pct)}%`,
                        backgroundColor: `var(--${cat.tone}-solid)`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="space-y-4 tone-mint border-2">
          <h2 className="text-base font-bold text-[var(--text-primary)]">2027 Goal Progress</h2>
          <div className="space-y-3 max-h-[290px] overflow-y-auto soft-scrollbar pr-1">
            {goals
              .filter((g) => !g.isQualitative)
              .map((g) => {
                const cat = CATEGORY_META[g.category];
                return (
                  <div key={g.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="font-semibold text-[var(--text-primary)] truncate">
                        {g.title}
                      </span>
                      <span className="font-bold tabular-nums shrink-0" style={{ color: `var(--${cat.tone}-fg)` }}>
                        {g.progressPct}%
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[var(--bg-surface-muted)] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.max(g.progressPct > 0 ? 4 : 0, g.progressPct)}%`,
                          backgroundColor: `var(--${cat.tone}-solid)`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
          </div>
          <p className="text-[11px] text-[var(--text-muted)]">
            Qualitative intentions (relationships, emotional wellbeing) are intentionally excluded
            from percentage scores.
          </p>
        </Card>
      </div>

      {/* 10-Badge Trophy Shelf */}
      <Card className="space-y-4 tone-cream border-2">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold inline-flex items-center gap-2 text-[var(--text-primary)]">
            <Award className="w-5 h-5 text-[var(--primary)]" /> Achievement Badges
          </h2>
          <Badge tone="lavender">
            {unlockedBadgeIds.length}/{BADGE_DEFINITIONS.length} unlocked
          </Badge>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {BADGE_DEFINITIONS.map((b) => {
            const unlocked = unlockedBadgeIds.includes(b.id);
            return (
              <div
                key={b.id}
                className={`rounded-2xl border p-4 transition ${
                  unlocked
                    ? `tone-${b.accent} shadow-[var(--shadow-xs)]`
                    : 'bg-[var(--bg-surface-muted)]/60 border-[var(--border-subtle)] opacity-65'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <p className="text-sm font-bold">{b.title}</p>
                  <Badge tone={unlocked ? b.accent : 'neutral'}>
                    {unlocked ? 'Unlocked!' : `+${b.xpBonus} XP`}
                  </Badge>
                </div>
                <p className="text-xs opacity-85">{b.description}</p>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Personal Rewards + Creator */}
      <Card className="space-y-4 tone-peach border-2">
        <h2 className="text-base font-bold inline-flex items-center gap-2 text-[var(--text-primary)]">
          <Gift className="w-5 h-5 text-[var(--primary)]" /> Personal Rewards
        </h2>

        <form onSubmit={handleAddReward} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={rewardTitle}
            onChange={(e) => setRewardTitle(e.target.value)}
            placeholder="Create your own reward (e.g., Iced coffee walk, new yarn)..."
            className="flex-1 h-10 px-3.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs"
          />
          <input
            type="number"
            min={20}
            step={10}
            value={rewardCost}
            onChange={(e) => setRewardCost(e.target.value)}
            className="w-28 h-10 px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs tabular-nums"
          />
          <Button type="submit" disabled={!rewardTitle.trim()}>
            <Plus className="w-4 h-4" /> Add Reward
          </Button>
        </form>

        <div className="grid sm:grid-cols-3 gap-3">
          {rewards.map((r) => {
            const canRedeem = totalXp >= r.costXp && !r.isRedeemed;
            return (
              <div
                key={r.id}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/50 p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-bold text-[var(--text-primary)]">{r.title}</p>
                  <p className="text-xs text-[var(--text-muted)] tabular-nums mt-0.5">
                    Target: {r.costXp} XP
                  </p>
                </div>
                {r.isRedeemed ? (
                  <Badge tone="mint">Claimed!</Badge>
                ) : (
                  <Button
                    size="sm"
                    variant={canRedeem ? 'primary' : 'secondary'}
                    disabled={!canRedeem}
                    onClick={() => redeemReward(r.id)}
                  >
                    {canRedeem ? 'Claim reward' : `${r.costXp - totalXp} XP away`}
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      {/* Positive-Only XP Wins Ledger */}
      <Card className="space-y-3 tone-lavender border-2">
        <h2 className="text-base font-bold text-[var(--text-primary)]">Recent XP Wins</h2>
        <div className="space-y-2 max-h-60 overflow-y-auto soft-scrollbar">
          {[...xpEvents].reverse().slice(0, 12).map((evt) => (
            <div
              key={evt.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)]/45 px-3.5 py-2 text-xs"
            >
              <span className="text-[var(--text-primary)] font-medium truncate">{evt.label}</span>
              <Badge tone="mint" className="tabular-nums">
                +{evt.amount} XP
              </Badge>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
