import React from 'react';
import {
  Calendar,
  Camera,
  CheckSquare,
  FileText,
  Instagram,
  Lightbulb,
  Plus,
  Sparkles,
  Square,
  Trash2,
  Video,
  Youtube,
} from 'lucide-react';
import {
  CONTENT_PILLARS,
  CONTENT_STATUS_META,
  DEFAULT_CONTENT_PROFILE,
  DEFAULT_EDITING_CHECKLIST,
  DEFAULT_RECORDING_CHECKLIST,
  ON_CAMERA_CHALLENGES,
  type ContentItem,
  type ContentPlatform,
  type ContentProfile,
  type ContentStatus,
} from '@life-edit/shared';
import { apiRequest } from '../lib/apiClient';
import { useLifeEditStore } from '../stores/useLifeEditStore';
import { Badge, Button, Card, EmptyState } from '../components/ui';
import { cn } from '../lib/utils';

type StudioTab = 'ideas' | 'workspace' | 'confidence' | 'review';

export function ContentStudioPage() {
  const pushToast = useLifeEditStore((s) => s.pushToast);

  const [tab, setTab] = React.useState<StudioTab>('ideas');
  const [syncState, setSyncState] = React.useState<'synced' | 'local'>('local');
  const [profile, setProfile] = React.useState<ContentProfile>(DEFAULT_CONTENT_PROFILE);
  const [items, setItems] = React.useState<ContentItem[]>([]);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [platformFilter, setPlatformFilter] = React.useState<'all' | ContentPlatform>('all');
  const [selectedMonth, setSelectedMonth] = React.useState('2027-01');
  const [reviewDraft, setReviewDraft] = React.useState('');

  // Quick idea form
  const [title, setTitle] = React.useState('');
  const [platform, setPlatform] = React.useState<ContentPlatform>('instagram');
  const [pillar, setPillar] = React.useState<string>(CONTENT_PILLARS[0]);
  const [scheduledDate, setScheduledDate] = React.useState('');

  // Profile editor toggle
  const [editProfile, setEditProfile] = React.useState(false);

  React.useEffect(() => {
    void apiRequest<{
      synced: boolean;
      profile: ContentProfile;
      items: ContentItem[];
    }>('/content/overview')
      .then((res) => {
        setProfile(res.profile);
        setItems(res.items);
        setSyncState(res.synced ? 'synced' : 'local');
        if (res.items[0]) setSelectedId(res.items[0].id);
      })
      .catch(() => setSyncState('local'));
  }, []);

  React.useEffect(() => {
    setReviewDraft(profile.monthlyReviews?.[selectedMonth] ?? '');
  }, [profile.monthlyReviews, selectedMonth]);

  const selectedItem = items.find((i) => i.id === selectedId) ?? items[0] ?? null;

  const filteredItems = items.filter((item) => {
    if (platformFilter === 'all') return true;
    return item.platform === platformFilter || item.platform === 'both';
  });

  const handleAddIdea = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const payload = {
      title: title.trim(),
      platform,
      pillar,
      status: 'idea' as ContentStatus,
      scheduledDate: scheduledDate || undefined,
      script: '',
      caption: '',
      recordingChecklist: DEFAULT_RECORDING_CHECKLIST.map((c) => ({ ...c })),
      editingChecklist: DEFAULT_EDITING_CHECKLIST.map((c) => ({ ...c })),
    };

    if (syncState === 'synced') {
      try {
        const res = await apiRequest<{ item: ContentItem }>('/content/items', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setItems((prev) => [res.item, ...prev]);
        setSelectedId(res.item.id);
      } catch {
        const local: ContentItem = {
          id: `cnt-${Date.now()}`,
          ...payload,
          createdAt: new Date().toISOString(),
        };
        setItems((prev) => [local, ...prev]);
        setSelectedId(local.id);
      }
    } else {
      const local: ContentItem = {
        id: `cnt-${Date.now()}`,
        ...payload,
        createdAt: new Date().toISOString(),
      };
      setItems((prev) => [local, ...prev]);
      setSelectedId(local.id);
    }

    setTitle('');
    setScheduledDate('');
    pushToast('Idea saved to your bank.', 'peach');
  };

  const patchItem = async (id: string, patch: Partial<ContentItem>) => {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));
    if (syncState === 'synced') {
      await apiRequest(`/content/items/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      }).catch(() => null);
    }
  };

  const handleDeleteItem = async (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
    if (selectedId === id) setSelectedId(null);
    if (syncState === 'synced') {
      await apiRequest(`/content/items/${id}`, { method: 'DELETE' }).catch(() => null);
    }
    pushToast('Draft deleted.', 'cream');
  };

  const patchProfile = async (patch: Record<string, unknown>, localPatch?: Partial<ContentProfile>) => {
    if (localPatch) setProfile((prev) => ({ ...prev, ...localPatch }));
    if (syncState === 'synced') {
      await apiRequest('/content/profile', {
        method: 'PATCH',
        body: JSON.stringify(patch),
      }).catch(() => null);
    }
  };

  const handleToggleChallenge = async (challengeId: string) => {
    const exists = profile.completedConfidenceChallenges.includes(challengeId);
    const next = exists
      ? profile.completedConfidenceChallenges.filter((id) => id !== challengeId)
      : [...profile.completedConfidenceChallenges, challengeId];
    await patchProfile(
      { toggleChallengeId: challengeId },
      { completedConfidenceChallenges: next },
    );
  };

  const handleSaveReview = async () => {
    await patchProfile(
      { monthlyReview: { monthKey: selectedMonth, note: reviewDraft } },
      { monthlyReviews: { ...profile.monthlyReviews, [selectedMonth]: reviewDraft } },
    );
    pushToast(`Saved ${selectedMonth} content review.`, 'mint');
  };

  const publishedCount = items.filter((i) => i.status === 'published').length;
  const igPct = Math.min(
    100,
    Math.round((profile.igFollowersCurrent / Math.max(1, profile.igFollowersTarget)) * 100),
  );
  const ytPct = Math.min(
    100,
    Math.round((profile.ytSubscribersCurrent / Math.max(1, profile.ytSubscribersTarget)) * 100),
  );

  return (
    <div className="space-y-6 w-full max-w-full overflow-x-hidden">
      {/* Header */}
      <section className="rounded-3xl border-2 border-[var(--ink)] tone-peach p-6 sm:p-7 shadow-[var(--shadow-md)] animate-pop-in">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="cream">Personal Brand &amp; Creativity</Badge>
              <Badge tone={syncState === 'synced' ? 'mint' : 'sky'}>
                {syncState === 'synced' ? 'Cloud Synced' : 'Local Preview'}
              </Badge>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-[var(--text-primary)] tracking-tight">
              Content Studio
            </h1>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Consistency &amp; honest storytelling come before follower numbers. Default cadence:{' '}
              <strong>{profile.igPostsPerWeek} IG posts/wk</strong> &amp;{' '}
              <strong>1 YT video every {profile.ytCadenceWeeks} weeks</strong> (adjust anytime
              around placement prep).
            </p>
          </div>
          <Button variant="secondary" onClick={() => setEditProfile((v) => !v)}>
            {editProfile ? 'Done Editing' : 'Edit Cadence & Targets'}
          </Button>
        </div>
      </section>

      {/* Optional Editable Cadence / Aspirational Targets */}
      {editProfile && (
        <Card className="tone-cream p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="text-xs font-bold space-y-1">
            <span>IG Followers (current)</span>
            <input
              type="number"
              min="0"
              value={profile.igFollowersCurrent}
              onChange={(e) => {
                const val = Math.max(0, Number(e.target.value) || 0);
                void patchProfile({ igFollowersCurrent: val }, { igFollowersCurrent: val });
              }}
              className="w-full rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-semibold"
            />
          </label>
          <label className="text-xs font-bold space-y-1">
            <span>YT Subscribers (current)</span>
            <input
              type="number"
              min="0"
              value={profile.ytSubscribersCurrent}
              onChange={(e) => {
                const val = Math.max(0, Number(e.target.value) || 0);
                void patchProfile({ ytSubscribersCurrent: val }, { ytSubscribersCurrent: val });
              }}
              className="w-full rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-semibold"
            />
          </label>
          <label className="text-xs font-bold space-y-1">
            <span>IG Posts / Week</span>
            <input
              type="number"
              min="0"
              max="14"
              value={profile.igPostsPerWeek}
              onChange={(e) => {
                const val = Math.max(0, Number(e.target.value) || 0);
                void patchProfile({ igPostsPerWeek: val }, { igPostsPerWeek: val });
              }}
              className="w-full rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-semibold"
            />
          </label>
          <label className="text-xs font-bold space-y-1">
            <span>YT Video Every (weeks)</span>
            <input
              type="number"
              min="1"
              max="12"
              value={profile.ytCadenceWeeks}
              onChange={(e) => {
                const val = Math.max(1, Number(e.target.value) || 2);
                void patchProfile({ ytCadenceWeeks: val }, { ytCadenceWeeks: val });
              }}
              className="w-full rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-semibold"
            />
          </label>
        </Card>
      )}

      {/* Gentle Metrics Strip (consistency highlighted over followers) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="tone-mint p-4 space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-wide opacity-80">
            Published Pieces (Primary Win)
          </p>
          <p className="text-2xl font-extrabold tabular-nums">{publishedCount}</p>
          <p className="text-[11px] text-[var(--text-secondary)]">
            {items.length} total ideas &amp; drafts
          </p>
        </Card>
        <Card className="tone-pink p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-extrabold">
            <span className="inline-flex items-center gap-1.5">
              <Instagram className="w-3.5 h-3.5" /> Instagram (aspirational)
            </span>
            <span className="tabular-nums">
              {profile.igFollowersCurrent} / {profile.igFollowersTarget}
            </span>
          </div>
          <div className="h-2 rounded-full bg-[var(--bg-surface)] border border-[var(--ink)] overflow-hidden">
            <div className="h-full bg-[var(--primary)]" style={{ width: `${igPct}%` }} />
          </div>
        </Card>
        <Card className="tone-sky p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-extrabold">
            <span className="inline-flex items-center gap-1.5">
              <Youtube className="w-3.5 h-3.5" /> YouTube (aspirational)
            </span>
            <span className="tabular-nums">
              {profile.ytSubscribersCurrent} / {profile.ytSubscribersTarget}
            </span>
          </div>
          <div className="h-2 rounded-full bg-[var(--bg-surface)] border border-[var(--ink)] overflow-hidden">
            <div className="h-full bg-[var(--primary)]" style={{ width: `${ytPct}%` }} />
          </div>
        </Card>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'ideas', label: 'Idea Bank & Calendar', icon: Lightbulb, tone: 'cream' },
            { id: 'workspace', label: 'Script & Checklists', icon: FileText, tone: 'lavender' },
            {
              id: 'confidence',
              label: `On-Camera (${profile.completedConfidenceChallenges.length}/${ON_CAMERA_CHALLENGES.length})`,
              icon: Camera,
              tone: 'mint',
            },
            { id: 'review', label: 'Monthly Review', icon: Calendar, tone: 'sky' },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={cn(
                'inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-extrabold border-2 transition cursor-pointer',
                `tone-${item.tone}`,
                tab === item.id
                  ? 'border-[var(--ink)] shadow-[var(--shadow-xs)] -translate-y-0.5'
                  : 'border-transparent opacity-80 hover:opacity-100',
              )}
            >
              <Icon className="w-3.5 h-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* IDEA BANK & CALENDAR */}
      {tab === 'ideas' && (
        <div className="space-y-4">
          <Card className="tone-cream p-5">
            <form onSubmit={handleAddIdea} className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <input
                type="text"
                placeholder="Capture a post or video idea (funny, relatable, student life, career…)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="md:col-span-5 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-medium"
                required
              />
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as ContentPlatform)}
                className="md:col-span-2 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-bold"
              >
                <option value="instagram">Instagram</option>
                <option value="youtube">YouTube</option>
                <option value="both">Both</option>
              </select>
              <select
                value={pillar}
                onChange={(e) => setPillar(e.target.value)}
                className="md:col-span-2 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-bold"
              >
                {CONTENT_PILLARS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="md:col-span-2 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] px-2.5 py-2 text-xs font-semibold"
              />
              <Button type="submit" className="md:col-span-1">
                <Plus className="w-4 h-4" />
              </Button>
            </form>
          </Card>

          <div className="flex flex-wrap gap-1.5">
            {(['all', 'instagram', 'youtube', 'both'] as const).map((p) => (
              <button
                key={p}
                onClick={() => setPlatformFilter(p)}
                className={cn(
                  'px-3 py-1 rounded-full text-xs font-extrabold border-[1.5px] cursor-pointer capitalize',
                  platformFilter === p
                    ? 'bg-[var(--primary)] text-[var(--primary-contrast)] border-[var(--ink)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
                )}
              >
                {p}
              </button>
            ))}
          </div>

          {filteredItems.length === 0 ? (
            <EmptyState
              icon={<Video className="w-6 h-6" />}
              title="No content ideas yet"
              description="Toss in one funny, relatable, or learning idea above whenever inspiration strikes."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredItems.map((item) => {
                const st = CONTENT_STATUS_META[item.status];
                return (
                  <Card key={item.id} className={cn('p-4 space-y-3 flex flex-col', `tone-${st.tone}`)}>
                    <div className="flex items-start justify-between gap-2">
                      <Badge tone="cream">{st.label}</Badge>
                      <button
                        onClick={() => void handleDeleteItem(item.id)}
                        className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                        aria-label="Delete content item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="space-y-1 flex-1">
                      <h3 className="text-sm font-extrabold">{item.title}</h3>
                      <p className="text-[11px] font-semibold text-[var(--text-secondary)] capitalize">
                        {item.platform} · {item.pillar}
                        {item.scheduledDate ? ` · ${item.scheduledDate}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <select
                        value={item.status}
                        onChange={(e) =>
                          void patchItem(item.id, { status: e.target.value as ContentStatus })
                        }
                        className="rounded-xl border border-[var(--ink)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] font-bold"
                      >
                        {(Object.keys(CONTENT_STATUS_META) as ContentStatus[]).map((s) => (
                          <option key={s} value={s}>
                            {CONTENT_STATUS_META[s].label}
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={() => {
                          setSelectedId(item.id);
                          setTab('workspace');
                        }}
                        className="text-xs font-extrabold text-[var(--primary)] hover:underline cursor-pointer"
                      >
                        Open Script →
                      </button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SCRIPT & CHECKLIST WORKSPACE */}
      {tab === 'workspace' && (
        <>
          {!selectedItem ? (
            <EmptyState
              icon={<FileText className="w-6 h-6" />}
              title="Pick an idea to script"
              description="Add an idea in the Idea Bank first, then open it here to write your outline and track recording/editing."
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <Card className="lg:col-span-7 tone-lavender p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <select
                    value={selectedItem.id}
                    onChange={(e) => setSelectedId(e.target.value)}
                    className="rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm font-extrabold max-w-full"
                  >
                    {items.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.title}
                      </option>
                    ))}
                  </select>
                  <Badge tone="cream">{selectedItem.pillar}</Badge>
                </div>

                <label className="text-xs font-bold space-y-1 block">
                  <span>Script / Talking Outline</span>
                  <textarea
                    rows={8}
                    value={selectedItem.script}
                    onChange={(e) => void patchItem(selectedItem.id, { script: e.target.value })}
                    placeholder={'Hook (first 3 seconds):\nMain story / lesson:\nFunny or honest takeaway:\nSoft call to connect:'}
                    className="w-full rounded-2xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] p-3.5 text-sm leading-relaxed"
                  />
                </label>

                <label className="text-xs font-bold space-y-1 block">
                  <span>Caption Draft</span>
                  <textarea
                    rows={3}
                    value={selectedItem.caption}
                    onChange={(e) => void patchItem(selectedItem.id, { caption: e.target.value })}
                    placeholder="Write like you text a friend — simple, human, unscripted."
                    className="w-full rounded-2xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] p-3 text-xs leading-relaxed"
                  />
                </label>
              </Card>

              <div className="lg:col-span-5 space-y-4">
                <Card className="tone-peach p-5 space-y-2.5">
                  <h3 className="text-sm font-extrabold">Recording Checklist</h3>
                  {selectedItem.recordingChecklist.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => {
                        const next = selectedItem.recordingChecklist.map((x) =>
                          x.id === c.id ? { ...x, done: !x.done } : x,
                        );
                        void patchItem(selectedItem.id, { recordingChecklist: next });
                      }}
                      className="flex items-center gap-2 text-xs text-left w-full cursor-pointer"
                    >
                      {c.done ? (
                        <CheckSquare className="w-4 h-4 shrink-0 text-[var(--primary)]" />
                      ) : (
                        <Square className="w-4 h-4 shrink-0" />
                      )}
                      <span className={cn(c.done && 'line-through opacity-60')}>{c.label}</span>
                    </button>
                  ))}
                </Card>

                <Card className="tone-sky p-5 space-y-2.5">
                  <h3 className="text-sm font-extrabold">Editing &amp; Publishing Checklist</h3>
                  {selectedItem.editingChecklist.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => {
                        const next = selectedItem.editingChecklist.map((x) =>
                          x.id === c.id ? { ...x, done: !x.done } : x,
                        );
                        void patchItem(selectedItem.id, { editingChecklist: next });
                      }}
                      className="flex items-center gap-2 text-xs text-left w-full cursor-pointer"
                    >
                      {c.done ? (
                        <CheckSquare className="w-4 h-4 shrink-0 text-[var(--primary)]" />
                      ) : (
                        <Square className="w-4 h-4 shrink-0" />
                      )}
                      <span className={cn(c.done && 'line-through opacity-60')}>{c.label}</span>
                    </button>
                  ))}
                </Card>
              </div>
            </div>
          )}
        </>
      )}

      {/* ON-CAMERA CONFIDENCE CHALLENGE */}
      {tab === 'confidence' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ON_CAMERA_CHALLENGES.map((ch) => {
            const done = profile.completedConfidenceChallenges.includes(ch.id);
            return (
              <button
                key={ch.id}
                onClick={() => void handleToggleChallenge(ch.id)}
                className={cn(
                  'card-surface p-5 text-left space-y-2 cursor-pointer card-surface-hover',
                  done ? 'tone-mint' : 'tone-cream',
                )}
              >
                <div className="flex items-start gap-2.5">
                  {done ? (
                    <CheckSquare className="w-5 h-5 shrink-0 text-[var(--primary)]" />
                  ) : (
                    <Square className="w-5 h-5 shrink-0 text-[var(--text-secondary)]" />
                  )}
                  <div className="space-y-1">
                    <p className={cn('text-sm font-extrabold', done && 'line-through opacity-75')}>
                      {ch.title}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">{ch.tip}</p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* MONTHLY CONTENT REVIEW */}
      {tab === 'review' && (
        <Card className="tone-sky p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold flex items-center gap-2">
                <Sparkles className="w-4.5 h-4.5" /> Monthly Content Review
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Focus on what felt fun to make, what resonated, and what stays sustainable.
              </p>
            </div>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-bold"
            />
          </div>
          <textarea
            rows={6}
            value={reviewDraft}
            onChange={(e) => setReviewDraft(e.target.value)}
            placeholder={'- Which topic felt easiest & most genuine to talk about?\n- Did content fit around placement prep without stress?\n- One tiny format experiment for next month:'}
            className="w-full rounded-2xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] p-4 text-sm leading-relaxed"
          />
          <Button onClick={() => void handleSaveReview()}>Save Content Review</Button>
        </Card>
      )}
    </div>
  );
}
