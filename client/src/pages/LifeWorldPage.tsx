import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Coffee,
  Coins,
  Compass,
  Gift,
  Heart,
  MapPin,
  Plus,
  Sparkles,
  Sprout,
  Star,
  Sun,
  Trash2,
} from 'lucide-react';
import { useLifeEditStore } from '../stores/useLifeEditStore';
import {
  ALL_2027_STICKERS,
  COMPANION_DECORS,
  useLifeWorldStore,
  type WorldSticker,
  type YearbookCategory,
} from '../stores/useLifeWorldStore';
import { apiRequest } from '../lib/apiClient';
import { Badge, Button, Card, SectionHeader } from '../components/ui';
import { cn } from '../lib/utils';

type WorldTab = 'map' | 'companion' | 'shop' | 'yearbook' | 'wrapped' | 'yearly';

interface AchievementNode {
  id: string;
  quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4';
  monthHint: string;
  title: string;
  requirement: string;
  progressLabel: string;
  unlocked: boolean;
  route: string;
  x: number;
  y: number;
  tone: 'lavender' | 'mint' | 'sky' | 'peach' | 'pink' | 'cream';
  fill: string;
}

const YEARBOOK_CAT_META: Record<
  YearbookCategory,
  { label: string; tone: 'lavender' | 'mint' | 'sky' | 'peach' | 'pink' | 'cream' }
> = {
  skill: { label: 'Skill Acquired', tone: 'lavender' },
  project: { label: 'Project Shipped', tone: 'sky' },
  experience: { label: 'Experience Enjoyed', tone: 'peach' },
  money: { label: 'Money Saved', tone: 'mint' },
  boundary: { label: 'Boundary Set', tone: 'pink' },
  new_try: { label: 'New Thing Tried', tone: 'cream' },
  happy_memory: { label: 'Happy Memory', tone: 'peach' },
};

function StickerGlyph({ symbol }: { symbol: WorldSticker['symbol'] }) {
  const cls = 'w-5 h-5';
  switch (symbol) {
    case 'sprout':
      return <Sprout className={cls} />;
    case 'star':
      return <Star className={cls} />;
    case 'coffee':
      return <Coffee className={cls} />;
    case 'heart':
      return <Heart className={cls} />;
    case 'compass':
      return <Compass className={cls} />;
    case 'book':
      return <BookOpen className={cls} />;
    case 'spark':
      return <Sparkles className={cls} />;
    default:
      return <Sun className={cls} />;
  }
}

export function LifeWorldPage() {
  const tasks = useLifeEditStore((s) => s.tasks);
  const habits = useLifeEditStore((s) => s.habits);
  const focusHistory = useLifeEditStore((s) => s.focusHistory);
  const xpEvents = useLifeEditStore((s) => s.xpEvents);
  const bucketItems = useLifeEditStore((s) => s.bucketItems);
  const pushToast = useLifeEditStore((s) => s.pushToast);

  const coins = useLifeWorldStore((s) => s.coins);
  const lifetimeCoins = useLifeWorldStore((s) => s.lifetimeCoins);
  const unlockedStickerIds = useLifeWorldStore((s) => s.unlockedStickerIds);
  const shopRewards = useLifeWorldStore((s) => s.shopRewards);
  const memories = useLifeWorldStore((s) => s.memories);
  const redeemReward = useLifeWorldStore((s) => s.redeemReward);
  const addCustomReward = useLifeWorldStore((s) => s.addCustomReward);
  const addMemory = useLifeWorldStore((s) => s.addMemory);
  const deleteMemory = useLifeWorldStore((s) => s.deleteMemory);
  const unlockSticker = useLifeWorldStore((s) => s.unlockSticker);

  const [tab, setTab] = React.useState<WorldTab>('map');
  const [selectedAchId, setSelectedAchId] = React.useState<string>('ach-first-step');
  const [savingsTotal, setSavingsTotal] = React.useState(0);
  const [publishedContent, setPublishedContent] = React.useState(0);
  const [dsaAttempted, setDsaAttempted] = React.useState(0);

  // Custom reward form
  const [rwTitle, setRwTitle] = React.useState('');
  const [rwDesc, setRwDesc] = React.useState('');
  const [rwCost, setRwCost] = React.useState('75');

  // Yearbook memory form
  const [memTitle, setMemTitle] = React.useState('');
  const [memDate, setMemDate] = React.useState(new Date().toISOString().slice(0, 10));
  const [memCat, setMemCat] = React.useState<YearbookCategory>('happy_memory');
  const [memNote, setMemNote] = React.useState('');

  React.useEffect(() => {
    void apiRequest<{
      profile?: { currentSavingsBase?: number };
      entries?: Array<{ kind: string; amount: number }>;
    }>('/finance/overview')
      .then((res) => {
        const logged = (res.entries ?? [])
          .filter((e) => e.kind === 'saving')
          .reduce((s, e) => s + e.amount, 0);
        setSavingsTotal((res.profile?.currentSavingsBase ?? 0) + logged);
      })
      .catch(() => null);

    void apiRequest<{ items?: Array<{ status: string }> }>('/content/overview')
      .then((res) =>
        setPublishedContent((res.items ?? []).filter((i) => i.status === 'published').length),
      )
      .catch(() => null);

    void apiRequest<{ mastery?: Array<{ attempted: number }> }>('/dsa/mastery')
      .then((res) => setDsaAttempted((res.mastery ?? []).reduce((s, m) => s + m.attempted, 0)))
      .catch(() => null);
  }, []);

  const totalXp = xpEvents.reduce((s, e) => s + e.amount, 0);
  const completedTasks = tasks.filter((t) => t.status === 'completed').length;
  const focusMinutes = focusHistory.reduce((s, f) => s + (f.actualMinutes ?? f.plannedMinutes), 0);
  const habitCheckIns = habits.reduce((s, h) => s + h.completedDates.length, 0);
  const completedBucketItems = bucketItems.filter((b) => b.status === 'completed');
  const completedBucket = completedBucketItems.length;
  const totalYearbookMemories = memories.length + completedBucket;
  const boundaryMemories = memories.filter((m) => m.category === 'boundary').length;

  // Calm growth stage (NEVER dies, zero guilt!)
  const growthStage =
    totalXp >= 600
      ? { level: 5, name: 'Sunlit Sanctuary', height: 112 }
      : totalXp >= 350
        ? { level: 4, name: 'Cozy Bloom', height: 96 }
        : totalXp >= 180
          ? { level: 3, name: 'Little Bud', height: 78 }
          : totalXp >= 60
            ? { level: 2, name: 'Fresh Sprout', height: 58 }
            : { level: 1, name: 'Warm Seed', height: 38 };

  // Dynamic 2027 Achievement Map: ONLY shows achievements you actually unlocked or added!
  const earnedAchievements: AchievementNode[] = [
    completedTasks >= 1 && {
      id: 'ach-first-step',
      quarter: 'Q1' as const,
      monthHint: 'Task',
      title: 'First Steps',
      requirement: 'Completed your first meaningful task.',
      progressLabel: `${completedTasks} task done`,
      unlocked: true,
      route: '/tasks',
      x: 110,
      y: 120,
      tone: 'cream' as const,
      fill: '#EAE3D6',
    },
    dsaAttempted >= 1 && {
      id: 'ach-code-explorer',
      quarter: 'Q1' as const,
      monthHint: 'DSA',
      title: 'Code Explorer',
      requirement: 'Submitted your first Daily DSA Log reflection.',
      progressLabel: `${dsaAttempted} reflection`,
      unlocked: true,
      route: '/career',
      x: 280,
      y: 78,
      tone: 'lavender' as const,
      fill: '#D5E5E0',
    },
    habitCheckIns >= 5 && {
      id: 'ach-consistency',
      quarter: 'Q1' as const,
      monthHint: 'Habits',
      title: 'Gentle Rhythm',
      requirement: 'Logged 5+ habit check-ins.',
      progressLabel: `${habitCheckIns} check-ins`,
      unlocked: true,
      route: '/habits',
      x: 470,
      y: 132,
      tone: 'mint' as const,
      fill: '#CFE9D7',
    },
    focusMinutes >= 60 && {
      id: 'ach-focus',
      quarter: 'Q2' as const,
      monthHint: 'Focus',
      title: 'Deep Focus',
      requirement: 'Completed 60+ minutes in Focus Room.',
      progressLabel: `${focusMinutes} min`,
      unlocked: true,
      route: '/focus',
      x: 660,
      y: 80,
      tone: 'sky' as const,
      fill: '#D8EBF4',
    },
    publishedContent >= 1 && {
      id: 'ach-creative',
      quarter: 'Q2' as const,
      monthHint: 'Content',
      title: 'Creative Spark',
      requirement: 'Published your first Instagram or YouTube piece.',
      progressLabel: `${publishedContent} published`,
      unlocked: true,
      route: '/content',
      x: 845,
      y: 140,
      tone: 'pink' as const,
      fill: '#F4D8DC',
    },
    savingsTotal >= 10000 && {
      id: 'ach-money',
      quarter: 'Q2' as const,
      monthHint: 'Finance',
      title: 'Money Mindset',
      requirement: 'Saved ₹10,000+ toward your 2027 goal.',
      progressLabel: `₹${savingsTotal.toLocaleString('en-IN')} saved`,
      unlocked: true,
      route: '/finance',
      x: 780,
      y: 300,
      tone: 'sky' as const,
      fill: '#D8EBF4',
    },
    completedBucket >= 1 && {
      id: 'ach-adventure',
      quarter: 'Q3' as const,
      monthHint: 'Bucket',
      title: 'Adventure Begins',
      requirement: 'Completed a bucket-list experience.',
      progressLabel: `${completedBucket} completed`,
      unlocked: true,
      route: '/bucket',
      x: 560,
      y: 342,
      tone: 'peach' as const,
      fill: '#F4DFC9',
    },
    ...memories.map((m, i) => ({
      id: m.id,
      quarter: 'Q1' as const,
      monthHint: m.date.slice(5),
      title: m.title.slice(0, 18),
      requirement: m.note || YEARBOOK_CAT_META[m.category].label,
      progressLabel: m.date,
      unlocked: true,
      route: '/world',
      x: 130 + ((i * 170) % 720),
      y: i % 2 === 0 ? 190 : 275,
      tone: YEARBOOK_CAT_META[m.category].tone,
      fill: '#F4DFC9',
    })),
  ].filter(Boolean) as AchievementNode[];

  const achievements = earnedAchievements;
  const unlockedCount = achievements.length;
  const activeAch = achievements.find((a) => a.id === selectedAchId) ?? achievements[0] ?? null;

  const handleAddMemory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memTitle.trim()) return;
    addMemory({
      title: memTitle.trim(),
      date: memDate,
      category: memCat,
      note: memNote.trim(),
    });
    if (memCat === 'boundary') unlockSticker('stk-boundary');
    setMemTitle('');
    setMemNote('');
    pushToast('Saved to your 2027 Yearbook! (+10 coins)', 'mint');
  };

  const handleAddReward = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rwTitle.trim()) return;
    addCustomReward(rwTitle, rwDesc, Number(rwCost) || 60);
    setRwTitle('');
    setRwDesc('');
    pushToast('Added real-life reward to your shop!', 'peach');
  };

  const trailPath = achievements
    .map((a, idx) => `${idx === 0 ? 'M' : 'L'} ${a.x} ${a.y}`)
    .join(' ');

  return (
    <div className="space-y-6 w-full max-w-full overflow-x-hidden">
      <SectionHeader
        eyebrow="2027 Journey · Zero Guilt · Never Resets"
        title="Achievements & Year Map"
        description="Follow your 2027 trail of real milestones — every pin lights up only when you genuinely reach it."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="mint">
              <Award className="w-3.5 h-3.5" /> {unlockedCount}/{achievements.length} unlocked
            </Badge>
            <Badge tone="peach">
              <Coins className="w-3.5 h-3.5" /> {coins} Coins
            </Badge>
          </div>
        }
      />

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'map', label: '2027 Achievement Map', icon: Award, tone: 'sky' },
            { id: 'companion', label: 'Companion & Stickers', icon: Sprout, tone: 'mint' },
            { id: 'shop', label: 'Reward Shop', icon: Gift, tone: 'peach' },
            { id: 'yearbook', label: 'Yearbook Memories', icon: MapPin, tone: 'lavender' },
            { id: 'wrapped', label: 'Sunday Wrapped', icon: Sparkles, tone: 'pink' },
            { id: 'yearly', label: '2027 Wrapped', icon: Award, tone: 'cream' },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={cn(
                'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-extrabold border-2 transition cursor-pointer',
                `tone-${item.tone}`,
                tab === item.id
                  ? 'border-[var(--ink)] shadow-[var(--shadow-xs)] -translate-y-0.5'
                  : 'border-transparent opacity-80 hover:opacity-100',
              )}
            >
              <Icon className="w-3.5 h-3.5" /> {item.label}
            </button>
          );
        })}
      </div>

      {/* ======================== 1. 2027 ACHIEVEMENT TRAIL MAP ======================== */}
      {tab === 'map' && (
        <div className="space-y-4">
          {achievements.length === 0 ? (
            <Card className="tone-cream p-8 text-center space-y-3">
              <Award className="w-8 h-8 mx-auto text-[var(--primary)]" />
              <h2 className="text-lg font-extrabold">Your 2027 Achievement Map Starts Empty</h2>
              <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
                No pre-made pins here — nodes appear on your map automatically as you complete
                tasks, DSA reflections, habits, savings milestones, or add your own memories!
              </p>
              <Button size="sm" onClick={() => setTab('yearbook')}>
                <Plus className="w-3.5 h-3.5" /> Add Your First Achievement / Memory
              </Button>
            </Card>
          ) : (
            <>
              <Card className="tone-cream p-3 sm:p-5 overflow-x-auto soft-scrollbar">
                <svg
                  viewBox="0 0 960 420"
                  className="w-full min-w-[680px] h-auto select-none"
                  role="img"
                  aria-label="2027 dynamic achievement trail map"
                >
                  <rect x="20" y="20" width="920" height="380" rx="26" fill="#F2ECE0" stroke="#332E29" strokeWidth="2" />
                  <path
                    d={trailPath}
                    fill="none"
                    stroke="#332E29"
                    strokeOpacity="0.32"
                    strokeWidth="4"
                    strokeDasharray="10 9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {achievements.map((ach, idx) => {
                    const isSel = activeAch?.id === ach.id;
                    return (
                      <g
                        key={ach.id}
                        transform={`translate(${ach.x}, ${ach.y})`}
                        onClick={() => setSelectedAchId(ach.id)}
                        style={{ cursor: 'pointer' }}
                      >
                        <rect
                          x={-68}
                          y={-32}
                          width={136}
                          height={64}
                          rx={16}
                          fill={ach.fill}
                          stroke="#332E29"
                          strokeWidth={isSel ? 3.5 : 2.5}
                        />
                        <circle cx={50} cy={-16} r={10} fill="#1E6B68" stroke="#332E29" strokeWidth="1.5" />
                        <text x={50} y={-12} textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#FFFFFF">
                          {idx + 1}
                        </text>
                        <text x={-54} y={-12} fontSize="10" fontWeight="800" fill="#5A5248">
                          {ach.monthHint}
                        </text>
                        <text x={0} y={8} textAnchor="middle" fontSize="12" fontWeight="800" fill="#332E29">
                          {ach.title}
                        </text>
                        <text x={0} y={24} textAnchor="middle" fontSize="10" fontWeight="700" fill="#5A5248">
                          {ach.progressLabel}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </Card>

              {activeAch && (
                <Card
                  className={cn(
                    'p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-2 border-[var(--ink)]',
                    `tone-${activeAch.tone}`,
                  )}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="cream">{activeAch.monthHint}</Badge>
                      <Badge tone="mint">
                        <CheckCircle2 className="w-3 h-3" /> Unlocked
                      </Badge>
                    </div>
                    <h2 className="text-lg font-extrabold">{activeAch.title}</h2>
                    <p className="text-xs text-[var(--text-secondary)]">{activeAch.requirement}</p>
                  </div>
                  <Link to={activeAch.route}>
                    <Button>
                      Go to Space <ArrowRight className="w-4 h-4" />
                    </Button>
                  </Link>
                </Card>
              )}
            </>
          )}
        </div>
      )}

      {/* ======================== 2. COMPANION & STICKERS ======================== */}
      {tab === 'companion' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <Card className="lg:col-span-5 tone-mint p-5 space-y-4 text-center">
            <Badge tone="cream">Stage {growthStage.level} · Never Wilts</Badge>
            <h2 className="text-xl font-extrabold">{growthStage.name}</h2>
            <svg viewBox="0 0 260 210" className="w-full max-w-[260px] mx-auto h-auto">
              <rect x="18" y="162" width="224" height="16" rx="8" fill="#D5C7B2" stroke="#332E29" strokeWidth="2" />
              {lifetimeCoins >= 240 && (
                <rect x="28" y="18" width="62" height="72" rx="10" fill="#D8EBF4" stroke="#332E29" strokeWidth="2" />
              )}
              {lifetimeCoins >= 170 && (
                <path d="M22 30 Q130 62 238 28" fill="none" stroke="#E8B86D" strokeWidth="2.5" strokeDasharray="3 12" strokeLinecap="round" />
              )}
              {lifetimeCoins >= 20 && (
                <g transform="translate(56, 146)">
                  <rect x="-12" y="-12" width="24" height="24" rx="5" fill="#F4DFC9" stroke="#332E29" strokeWidth="2" />
                  <path d="M12 -6 q9 0 9 7 q0 7 -9 7" fill="none" stroke="#332E29" strokeWidth="2" />
                </g>
              )}
              {lifetimeCoins >= 110 && (
                <g transform="translate(202, 148)">
                  <rect x="-20" y="0" width="40" height="10" rx="3" fill="#D5E5E0" stroke="#332E29" strokeWidth="1.5" />
                  <rect x="-16" y="-9" width="34" height="9" rx="3" fill="#F4D8DC" stroke="#332E29" strokeWidth="1.5" />
                </g>
              )}
              <path d="M100 128 L160 128 L152 162 L108 162 Z" fill="#D9826C" stroke="#332E29" strokeWidth="2" />
              <line x1="130" y1="128" x2="130" y2={128 - growthStage.height} stroke="#2E6B4E" strokeWidth="5" strokeLinecap="round" />
              {growthStage.level >= 2 && (
                <ellipse cx="114" cy={112} rx="16" ry="9" transform="rotate(-25 114 112)" fill="#4E9472" stroke="#332E29" strokeWidth="2" />
              )}
              {growthStage.level >= 3 && (
                <ellipse cx="148" cy={96} rx="17" ry="9" transform="rotate(24 148 96)" fill="#6BB38F" stroke="#332E29" strokeWidth="2" />
              )}
              {growthStage.level >= 4 && (
                <circle cx="130" cy={128 - growthStage.height} r="14" fill="#F4D8DC" stroke="#332E29" strokeWidth="2" />
              )}
              {growthStage.level >= 5 && (
                <circle cx="130" cy={128 - growthStage.height} r="6" fill="#E8B86D" />
              )}
            </svg>
            <p className="text-xs text-[var(--text-secondary)]">
              Always visible in the top-right corner too! Lifetime coins earned:{' '}
              <strong>{lifetimeCoins}</strong>.
            </p>
            <div className="flex flex-wrap justify-center gap-1.5">
              {COMPANION_DECORS.map((d) => (
                <Badge key={d.id} tone={lifetimeCoins >= d.unlockCoins ? 'cream' : 'neutral'}>
                  {lifetimeCoins >= d.unlockCoins ? '✓ ' : ''}
                  {d.label} ({d.unlockCoins})
                </Badge>
              ))}
            </div>
          </Card>

          <Card className="lg:col-span-7 tone-cream p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold">2027 Retro Sticker Book</h2>
              <Badge tone="peach">
                {unlockedStickerIds.length}/{ALL_2027_STICKERS.length} collected
              </Badge>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {ALL_2027_STICKERS.map((stk) => {
                const owned = unlockedStickerIds.includes(stk.id);
                return (
                  <div
                    key={stk.id}
                    className={cn(
                      'rounded-2xl border-2 p-3 space-y-1.5 text-center transition',
                      owned
                        ? `tone-${stk.tone} border-[var(--ink)] shadow-[var(--shadow-xs)]`
                        : 'bg-[var(--bg-surface-muted)] border-dashed border-[var(--border-subtle)] opacity-55',
                    )}
                  >
                    <div className="w-10 h-10 rounded-full border-2 border-[var(--ink)] bg-[var(--bg-surface)] mx-auto flex items-center justify-center">
                      <StickerGlyph symbol={stk.symbol} />
                    </div>
                    <p className="text-xs font-extrabold">{stk.title}</p>
                    <p className="text-[10px] leading-snug opacity-80">{stk.description}</p>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}

      {/* ======================== 3. PERSONAL REWARD SHOP ======================== */}
      {tab === 'shop' && (
        <div className="space-y-5">
          <Card className="tone-peach p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold">Real-Life Experience Shop</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Spend earned coins on cozy real-world rewards — never endless digital junk.
              </p>
            </div>
            <Badge tone="cream" className="text-sm px-3.5 py-1.5">
              <Coins className="w-4 h-4" /> {coins} Coins available
            </Badge>
          </Card>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {shopRewards.map((rw) => {
              const canAfford = coins >= rw.costCoins;
              return (
                <Card key={rw.id} className={cn('p-4 flex flex-col gap-3', `tone-${rw.tone}`)}>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-extrabold">{rw.title}</h3>
                    <Badge tone="cream">{rw.costCoins} 🪙</Badge>
                  </div>
                  <p className="text-xs opacity-85 flex-1">{rw.description}</p>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-[11px] font-bold opacity-75">
                      Claimed {rw.redeemedCount}×
                    </span>
                    <Button
                      size="sm"
                      disabled={!canAfford}
                      onClick={() => {
                        if (redeemReward(rw.id)) {
                          pushToast(`Enjoy "${rw.title}" — you genuinely earned it!`, 'mint');
                        }
                      }}
                    >
                      Claim Treat
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>

          <Card className="tone-cream p-5 space-y-3">
            <h3 className="text-sm font-extrabold">Add Your Own Real-Life Reward</h3>
            <form onSubmit={handleAddReward} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <input
                type="text"
                placeholder="Reward title"
                value={rwTitle}
                onChange={(e) => setRwTitle(e.target.value)}
                className="h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs font-semibold"
                required
              />
              <input
                type="text"
                placeholder="Short description"
                value={rwDesc}
                onChange={(e) => setRwDesc(e.target.value)}
                className="h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
              />
              <input
                type="number"
                min="10"
                value={rwCost}
                onChange={(e) => setRwCost(e.target.value)}
                className="h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs font-bold"
              />
              <Button type="submit" size="sm">
                <Plus className="w-3.5 h-3.5" /> Add Reward
              </Button>
            </form>
          </Card>
        </div>
      )}

      {/* ======================== 4. 2027 YEARBOOK MEMORIES ======================== */}
      {tab === 'yearbook' && (
        <div className="space-y-5">
          <Card className="tone-lavender p-5 space-y-3">
            <h2 className="text-base font-extrabold">Save a Milestone or Happy Memory</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Not every win fits inside a percentage bar — save your first coaching day, first
              interview, boundaries set, or random joyful moments.
            </p>
            <form onSubmit={handleAddMemory} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <input
                type="text"
                placeholder="e.g., First day at coaching!"
                value={memTitle}
                onChange={(e) => setMemTitle(e.target.value)}
                className="h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs font-semibold"
                required
              />
              <select
                value={memCat}
                onChange={(e) => setMemCat(e.target.value as YearbookCategory)}
                className="h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs font-bold"
              >
                {(Object.keys(YEARBOOK_CAT_META) as YearbookCategory[]).map((k) => (
                  <option key={k} value={k}>
                    {YEARBOOK_CAT_META[k].label}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={memDate}
                onChange={(e) => setMemDate(e.target.value)}
                className="h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
              />
              <Button type="submit" size="sm">
                <Plus className="w-3.5 h-3.5" /> Add (+10 🪙)
              </Button>
              <input
                type="text"
                placeholder="Short note about how it felt (optional)"
                value={memNote}
                onChange={(e) => setMemNote(e.target.value)}
                className="sm:col-span-2 lg:col-span-4 h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
              />
            </form>
          </Card>

          {totalYearbookMemories === 0 ? (
            <Card className="tone-cream p-6 text-center text-xs text-[var(--text-secondary)]">
              Your 2027 Digital Yearbook timeline is open and waiting for your first memory!
            </Card>
          ) : (
            <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-1 before:bg-[var(--ink)]">
              {completedBucketItems.map((b) => (
                <div key={`bk-${b.id}`} className="relative">
                  <span className="absolute -left-[20px] top-4 w-4 h-4 rounded-full bg-[var(--primary)] border-2 border-[var(--ink)]" />
                  <Card className="p-4 space-y-1.5 tone-peach">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Badge tone="cream">Bucket List Experience</Badge>
                        <span className="text-[11px] font-bold opacity-75">
                          {b.completedAt ? b.completedAt.slice(0, 10) : '2027'}
                        </span>
                      </div>
                    </div>
                    <h4 className="font-extrabold text-sm">{b.title}</h4>
                    {b.reflection?.favouriteMoment && (
                      <p className="text-xs text-[var(--text-secondary)]">
                        {b.reflection.favouriteMoment}
                      </p>
                    )}
                  </Card>
                </div>
              ))}
              {memories.map((m) => {
                const meta = YEARBOOK_CAT_META[m.category];
                return (
                  <div key={m.id} className="relative">
                    <span className="absolute -left-[20px] top-4 w-4 h-4 rounded-full bg-[var(--primary)] border-2 border-[var(--ink)]" />
                    <Card className={cn('p-4 space-y-1.5', `tone-${meta.tone}`)}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Badge tone="cream">{meta.label}</Badge>
                          <span className="text-[11px] font-bold opacity-75">{m.date}</span>
                        </div>
                        <button
                          onClick={() => deleteMemory(m.id)}
                          className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                          aria-label="Delete memory"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <h3 className="text-base font-extrabold">{m.title}</h3>
                      {m.note && <p className="text-xs opacity-85">{m.note}</p>}
                    </Card>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ======================== 5. SUNDAY WRAPPED + MOOD HINT ======================== */}
      {tab === 'wrapped' && (
        <div className="space-y-4">
          <Card className="tone-pink border-2 border-[var(--ink)] p-6 space-y-5 shadow-[var(--shadow-md)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <Badge tone="cream">Weekly Wrap · Every Sunday</Badge>
                <h2 className="text-2xl sm:text-3xl font-extrabold mt-2">
                  Sunday Wrapped
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Your gentle weekly check-in — celebrating effort, rest, hobbies, and coming back after tough days.
                </p>
              </div>
              <Sparkles className="w-8 h-8 text-[var(--primary)]" />
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-2xl border-2 border-[var(--ink)] tone-mint p-4">
                <p className="text-[11px] font-bold uppercase opacity-75">Tasks Done</p>
                <p className="text-3xl font-extrabold tabular-nums">{completedTasks}</p>
              </div>
              <div className="rounded-2xl border-2 border-[var(--ink)] tone-sky p-4">
                <p className="text-[11px] font-bold uppercase opacity-75">Focus Minutes</p>
                <p className="text-3xl font-extrabold tabular-nums">{focusMinutes}</p>
              </div>
              <div className="rounded-2xl border-2 border-[var(--ink)] tone-peach p-4">
                <p className="text-[11px] font-bold uppercase opacity-75">Habit Check-ins</p>
                <p className="text-3xl font-extrabold tabular-nums">{habitCheckIns}</p>
              </div>
              <div className="rounded-2xl border-2 border-[var(--ink)] tone-cream p-4">
                <p className="text-[11px] font-bold uppercase opacity-75">Memories Saved</p>
                <p className="text-3xl font-extrabold tabular-nums">{memories.length}</p>
              </div>
            </div>

            <div className="rounded-2xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] p-4 text-xs leading-relaxed">
              <p className="font-extrabold mb-1">Supportive Pattern Hint (Non-Medical)</p>
              <p className="text-[var(--text-secondary)]">
                {habitCheckIns >= 3
                  ? 'You showed up gently across multiple habits — small physical anchors (water, stretching, walking) tend to pair nicely with calmer evening reflections.'
                  : 'Log a few habit check-ins and evening mood notes to unlock gentle, supportive correlation hints here.'}
              </p>
            </div>
          </Card>
        </div>
      )}

      {/* ======================== 6. 2027 YEARLY WRAPPED ======================== */}
      {tab === 'yearly' && (
        <div className="space-y-4">
          <Card className="tone-cream border-2 border-[var(--ink)] p-6 space-y-5 shadow-[var(--shadow-md)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <Badge tone="pink">2027 Yearly Wrapped</Badge>
                <h2 className="text-2xl sm:text-3xl font-extrabold mt-2">
                  Your 2027 Life Edit Wrapped
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Your full-year 2027 summary — tasks, focus, habits, bucket list experiences, and yearbook memories.
                </p>
              </div>
              <Award className="w-8 h-8 text-[var(--primary)]" />
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="rounded-2xl border-2 border-[var(--ink)] tone-mint p-4">
                <p className="text-[11px] font-bold uppercase opacity-75">Tasks Done</p>
                <p className="text-3xl font-extrabold tabular-nums">{completedTasks}</p>
              </div>
              <div className="rounded-2xl border-2 border-[var(--ink)] tone-sky p-4">
                <p className="text-[11px] font-bold uppercase opacity-75">Focus Minutes</p>
                <p className="text-3xl font-extrabold tabular-nums">{focusMinutes}</p>
              </div>
              <div className="rounded-2xl border-2 border-[var(--ink)] tone-lavender p-4">
                <p className="text-[11px] font-bold uppercase opacity-75">Habit Check-ins</p>
                <p className="text-3xl font-extrabold tabular-nums">{habitCheckIns}</p>
              </div>
              <div className="rounded-2xl border-2 border-[var(--ink)] tone-peach p-4">
                <p className="text-[11px] font-bold uppercase opacity-75">Experiences Done</p>
                <p className="text-3xl font-extrabold tabular-nums">{completedBucket}</p>
              </div>
              <div className="rounded-2xl border-2 border-[var(--ink)] tone-pink p-4">
                <p className="text-[11px] font-bold uppercase opacity-75">Yearbook Memories</p>
                <p className="text-3xl font-extrabold tabular-nums">{totalYearbookMemories}</p>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
