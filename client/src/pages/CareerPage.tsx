import React from 'react';
import {
  AlertTriangle,
  Bookmark,
  Briefcase,
  Code2,
  Cpu,
  Layers,
  Plus,
  Rocket,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  INITIAL_CAREER_TOPICS,
  type CareerTopic,
  type CareerTopicStatus,
  type CareerTrack,
  type JobApplication,
  type JobApplicationStatus,
} from '@life-edit/shared';
import { apiRequest } from '../lib/apiClient';
import { useLifeEditStore } from '../stores/useLifeEditStore';
import { Badge, Button, Card, Modal, SectionHeader } from '../components/ui';
import { DailyDsaLogPanel } from '../components/career/DailyDsaLogPanel';
import { cn, createId } from '../lib/utils';

type TabKey = 'daily_dsa' | CareerTrack | 'revision' | 'applications' | 'mistakes';

const STATUS_TONE: Record<CareerTopicStatus, 'cream' | 'sky' | 'peach' | 'mint'> = {
  not_started: 'cream',
  learning: 'sky',
  revising: 'peach',
  confident: 'mint',
};

const APP_TONE: Record<JobApplicationStatus, 'cream' | 'sky' | 'peach' | 'lavender' | 'mint' | 'pink'> = {
  wishlist: 'cream',
  applied: 'sky',
  oa: 'peach',
  interview: 'lavender',
  offer: 'mint',
  rejected: 'pink',
};

export function CareerPage() {
  const pushToast = useLifeEditStore((s) => s.pushToast);

  const [tab, setTab] = React.useState<TabKey>('daily_dsa');
  const [topics, setTopics] = React.useState<CareerTopic[]>(INITIAL_CAREER_TOPICS);
  const [applications, setApplications] = React.useState<JobApplication[]>([]);
  const [synced, setSynced] = React.useState(false);
  const [blockerNote, setBlockerNote] = React.useState(() => {
    try {
      return window.localStorage.getItem('life-edit-career-blocker') ?? '';
    } catch {
      return '';
    }
  });
  const [expandedMistakeId, setExpandedMistakeId] = React.useState<string | null>(null);
  const [dsaMistakes, setDsaMistakes] = React.useState<
    Array<{ id: string; date: string; title: string; topic: string; mistakes: string }>
  >([]);
  const [newMistakeTopic, setNewMistakeTopic] = React.useState('');
  const [newMistakeText, setNewMistakeText] = React.useState('');
  const [manualMistakes, setManualMistakes] = React.useState<
    Array<{ id: string; date: string; topic: string; note: string }>
  >(() => {
    try {
      return JSON.parse(localStorage.getItem('life_edit_mistake_logs') ?? '[]');
    } catch {
      return [];
    }
  });

  React.useEffect(() => {
    if (tab !== 'mistakes') return;
    void apiRequest<{
      attempts?: Array<{
        id: string;
        date: string;
        problemTitle: string;
        topic: string;
        reflection?: { mistakesMade?: string };
      }>;
    }>('/dsa/history')
      .then((res) => {
        const list = (res.attempts ?? [])
          .filter((a) => a.reflection?.mistakesMade?.trim())
          .map((a) => ({
            id: a.id,
            date: a.date,
            title: a.problemTitle,
            topic: a.topic,
            mistakes: a.reflection!.mistakesMade!.trim(),
          }));
        setDsaMistakes(list);
      })
      .catch(() => null);
  }, [tab]);

  // New application modal
  const [appModalOpen, setAppModalOpen] = React.useState(false);
  const [company, setCompany] = React.useState('');
  const [role, setRole] = React.useState('Software Engineer');
  const [referralContact, setReferralContact] = React.useState('');
  const [appStatus, setAppStatus] = React.useState<JobApplicationStatus>('wishlist');
  const [feedbackNotes, setFeedbackNotes] = React.useState('');

  React.useEffect(() => {
    void apiRequest<{ topics: CareerTopic[] }>('/career/topics')
      .then((res) => {
        if (Array.isArray(res.topics) && res.topics.length > 0) {
          setTopics(res.topics);
          setSynced(true);
        }
      })
      .catch(() => setSynced(false));

    void apiRequest<{ applications: JobApplication[] }>('/career/applications')
      .then((res) => {
        if (Array.isArray(res.applications)) setApplications(res.applications);
      })
      .catch(() => null);
  }, []);

  const updateTopic = (topicId: string, partial: Partial<CareerTopic>) => {
    setTopics((prev) => prev.map((t) => (t.id === topicId ? { ...t, ...partial } : t)));
    void apiRequest(`/career/topics/${topicId}`, {
      method: 'PATCH',
      body: JSON.stringify(partial),
    }).catch(() => null);
  };

  const handleAddApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company.trim()) return;
    const payload = {
      company: company.trim(),
      role: role.trim() || 'Software Engineer',
      referralContact: referralContact.trim() || undefined,
      status: appStatus,
      appliedDate: appStatus === 'applied' ? new Date().toISOString().slice(0, 10) : undefined,
      feedbackNotes: feedbackNotes.trim() || undefined,
    };
    try {
      const res = await apiRequest<{ application: JobApplication }>('/career/applications', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setApplications((prev) => [res.application, ...prev]);
    } catch {
      setApplications((prev) => [
        { id: createId('app'), ...payload, createdAt: new Date().toISOString() },
        ...prev,
      ]);
    }
    pushToast(`Added ${payload.company} to tracker!`, 'mint');
    setCompany('');
    setReferralContact('');
    setFeedbackNotes('');
    setAppModalOpen(false);
  };

  const handleUpdateAppStatus = (id: string, status: JobApplicationStatus) => {
    setApplications((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
    void apiRequest(`/career/applications/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }).catch(() => null);
  };

  const handleDeleteApp = (id: string) => {
    setApplications((prev) => prev.filter((a) => a.id !== id));
    void apiRequest(`/career/applications/${id}`, { method: 'DELETE' }).catch(() => null);
  };

  const confidentCount = topics.filter((t) => t.status === 'confident').length;
  const learningCount = topics.filter((t) => t.status === 'learning').length;
  const revisionTopics = topics.filter((t) => t.needsRevision);
  const currentFocus = topics.find((t) => t.status === 'learning') ?? topics[0];

  const visibleTopics =
    tab === 'revision'
      ? revisionTopics
      : tab === 'applications'
        ? []
        : topics.filter((t) => t.track === tab);

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Phase 3 · Career Command Center"
        title="Career OS — First SWE Job"
        description="Skills, CS fundamentals, MERN, projects, interview prep, revision queue & job applications. Ambitious target: ₹21 LPA. Zero forced minute-logging."
        action={
          <Badge tone={synced ? 'mint' : 'cream'}>
            {synced ? 'Synced to Atlas' : 'Local / Ready'}
          </Badge>
        }
      />

      {/* Top Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Card className="tone-lavender p-4">
          <p className="text-[11px] font-bold uppercase opacity-75">Current Focus</p>
          <p className="text-sm font-extrabold mt-1 truncate">{currentFocus?.title}</p>
        </Card>
        <Card className="tone-mint p-4">
          <p className="text-[11px] font-bold uppercase opacity-75">Confident Topics</p>
          <p className="text-2xl font-extrabold tabular-nums mt-0.5">
            {confidentCount}/{topics.length}
          </p>
        </Card>
        <Card className="tone-peach p-4">
          <p className="text-[11px] font-bold uppercase opacity-75">Revision Queue</p>
          <p className="text-2xl font-extrabold tabular-nums mt-0.5">{revisionTopics.length}</p>
        </Card>
        <Card className="tone-sky p-4">
          <p className="text-[11px] font-bold uppercase opacity-75">Applications</p>
          <p className="text-2xl font-extrabold tabular-nums mt-0.5">{applications.length}</p>
          <p className="text-[10px] opacity-75">{learningCount} learning now</p>
        </Card>
      </div>

      {/* Current Blocker Note */}
      <Card className="tone-cream p-3.5 flex flex-col sm:flex-row sm:items-center gap-2.5">
        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold shrink-0">
          <AlertTriangle className="w-4 h-4" /> Current Blocker:
        </span>
        <input
          type="text"
          value={blockerNote}
          onChange={(e) => {
            setBlockerNote(e.target.value);
            try {
              window.localStorage.setItem('life-edit-career-blocker', e.target.value);
            } catch {
              // ignore
            }
          }}
          placeholder="Note anything slowing you down right now (optional)..."
          className="flex-1 h-9 px-3 rounded-xl border border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
        />
      </Card>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { id: 'daily_dsa', label: 'Daily DSA Log', icon: Sparkles },
            { id: 'dsa', label: 'DSA (18)', icon: Code2 },
            { id: 'cs', label: 'CS Core (7)', icon: Cpu },
            { id: 'mern', label: 'MERN (15)', icon: Layers },
            { id: 'projects', label: 'Projects (4)', icon: Rocket },
            { id: 'interview', label: 'Interviews (5)', icon: Bookmark },
            { id: 'revision', label: `Revision (${revisionTopics.length})`, icon: AlertTriangle },
            { id: 'mistakes', label: 'Mistake Log', icon: AlertTriangle },
            { id: 'applications', label: `Applications (${applications.length})`, icon: Briefcase },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                'px-3 py-1.5 rounded-full text-xs font-bold border-2 inline-flex items-center gap-1.5 cursor-pointer transition',
                tab === t.id
                  ? 'bg-[var(--primary)] text-[var(--primary-contrast)] border-[var(--ink)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
              )}
            >
              <Icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'daily_dsa' ? (
        <DailyDsaLogPanel />
      ) : tab === 'mistakes' ? (
        <div className="space-y-4">
          <Card className="tone-peach border-2 border-[var(--ink)] p-4 space-y-3">
            <h2 className="text-base font-extrabold text-[var(--text-primary)]">
              Date-wise Mistake Log
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              All your DSA reflection mistakes and topic mistake notes, logged by date.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newMistakeText.trim()) return;
                const entry = {
                  id: createId('msk'),
                  date: new Date().toISOString().slice(0, 10),
                  topic: newMistakeTopic.trim() || 'General',
                  note: newMistakeText.trim(),
                };
                const next = [entry, ...manualMistakes];
                setManualMistakes(next);
                localStorage.setItem('life_edit_mistake_logs', JSON.stringify(next));
                setNewMistakeTopic('');
                setNewMistakeText('');
                pushToast('Mistake note logged!', 'mint');
              }}
              className="flex flex-col sm:flex-row gap-2"
            >
              <input
                type="text"
                value={newMistakeTopic}
                onChange={(e) => setNewMistakeTopic(e.target.value)}
                placeholder="Topic (e.g. Sliding Window)"
                className="sm:w-48 h-9 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
              />
              <input
                type="text"
                value={newMistakeText}
                onChange={(e) => setNewMistakeText(e.target.value)}
                placeholder="What mistake or edge case did you hit today?"
                className="flex-1 h-9 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
              />
              <Button type="submit" size="sm">
                <Plus className="w-3.5 h-3.5" /> Log Mistake
              </Button>
            </form>
          </Card>

          {(() => {
            const combined = [
              ...manualMistakes.map((m) => ({
                id: m.id,
                date: m.date,
                title: m.topic,
                subtitle: 'Manual Mistake Note',
                note: m.note,
              })),
              ...dsaMistakes.map((d) => ({
                id: d.id,
                date: d.date,
                title: d.title,
                subtitle: d.topic,
                note: d.mistakes,
              })),
              ...topics
                .filter((t) => t.mistakeNotes?.trim())
                .map((t) => ({
                  id: `topic-${t.id}`,
                  date: 'Topic Note',
                  title: t.title,
                  subtitle: t.track.toUpperCase(),
                  note: t.mistakeNotes!.trim(),
                })),
            ].sort((a, b) => b.date.localeCompare(a.date));

            if (combined.length === 0) {
              return (
                <Card className="tone-cream p-6 text-center text-xs text-[var(--text-muted)]">
                  No mistake logs yet. Add one above or submit a reflection in Daily DSA Log.
                </Card>
              );
            }

            return (
              <div className="space-y-2.5">
                {combined.map((item) => (
                  <Card key={item.id} className="tone-cream border-2 border-[var(--ink)] p-4 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Badge tone="peach">{item.date}</Badge>
                        <span className="text-xs font-extrabold">{item.title}</span>
                      </div>
                      <Badge tone="sky">{item.subtitle}</Badge>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] pt-1">{item.note}</p>
                  </Card>
                ))}
              </div>
            );
          })()}
        </div>
      ) : tab === 'applications' ? (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-base font-extrabold text-[var(--text-primary)]">
              Companies, Referrals &amp; Feedback
            </h2>
            <Button size="sm" onClick={() => setAppModalOpen(true)}>
              <Plus className="w-4 h-4" /> Add Company
            </Button>
          </div>

          {applications.length === 0 ? (
            <Card className="tone-sky text-center py-8 text-xs font-semibold">
              No applications logged yet — add target product companies as you start applying.
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {applications.map((app) => (
                <Card key={app.id} className={cn('space-y-2.5', `tone-${APP_TONE[app.status]}`)}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-extrabold">{app.company}</h3>
                      <p className="text-xs opacity-85">{app.role}</p>
                    </div>
                    <button
                      onClick={() => handleDeleteApp(app.id)}
                      className="p-1.5 rounded-lg hover:bg-black/10 cursor-pointer"
                      aria-label="Delete application"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {app.referralContact && (
                    <p className="text-[11px] font-semibold">Referral: {app.referralContact}</p>
                  )}
                  {app.feedbackNotes && (
                    <p className="text-[11px] italic opacity-90 rounded-lg bg-[var(--bg-surface)]/70 border border-[var(--ink)]/30 p-2">
                      {app.feedbackNotes}
                    </p>
                  )}
                  <select
                    value={app.status}
                    onChange={(e) => handleUpdateAppStatus(app.id, e.target.value as JobApplicationStatus)}
                    className="h-8 px-2 rounded-lg border border-[var(--ink)] bg-[var(--bg-surface)] text-xs font-bold text-[var(--text-primary)]"
                  >
                    <option value="wishlist">Wishlist</option>
                    <option value="applied">Applied</option>
                    <option value="oa">Online Assessment</option>
                    <option value="interview">Interview</option>
                    <option value="offer">Offer</option>
                    <option value="rejected">Rejected (lesson noted)</option>
                  </select>
                </Card>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {visibleTopics.length === 0 ? (
            <Card className="md:col-span-2 tone-peach text-center py-8 text-xs font-semibold">
              Nothing flagged for revision yet — check “Revise” on any topic to park it here.
            </Card>
          ) : (
            visibleTopics.map((topic) => (
              <Card key={topic.id} className={cn('space-y-2.5 p-4', `tone-${STATUS_TONE[topic.status]}`)}>
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-extrabold leading-snug">{topic.title}</p>
                  <label className="inline-flex items-center gap-1 text-[10px] font-bold shrink-0 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={topic.needsRevision}
                      onChange={(e) => updateTopic(topic.id, { needsRevision: e.target.checked })}
                      className="accent-[var(--primary)]"
                    />
                    Revise
                  </label>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <select
                    value={topic.status}
                    onChange={(e) =>
                      updateTopic(topic.id, { status: e.target.value as CareerTopicStatus })
                    }
                    className="h-8 px-2.5 rounded-lg border border-[var(--ink)] bg-[var(--bg-surface)] text-[11px] font-bold text-[var(--text-primary)]"
                  >
                    <option value="not_started">Not Started</option>
                    <option value="learning">Learning</option>
                    <option value="revising">Revising</option>
                    <option value="confident">Confident</option>
                  </select>
                  <button
                    onClick={() =>
                      setExpandedMistakeId(expandedMistakeId === topic.id ? null : topic.id)
                    }
                    className="text-[11px] font-bold underline cursor-pointer"
                  >
                    {expandedMistakeId === topic.id ? 'Hide notes' : topic.mistakeNotes ? 'View mistake note' : '+ Mistake note'}
                  </button>
                </div>

                {expandedMistakeId === topic.id && (
                  <textarea
                    rows={2}
                    value={topic.mistakeNotes ?? ''}
                    onChange={(e) => updateTopic(topic.id, { mistakeNotes: e.target.value })}
                    placeholder="Mistakes, edge cases, or patterns to remember..."
                    className="w-full p-2.5 rounded-xl border border-[var(--ink)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
                  />
                )}
              </Card>
            ))
          )}
        </div>
      )}

      <Modal open={appModalOpen} onClose={() => setAppModalOpen(false)} title="Add Company / Application">
        <form onSubmit={handleAddApplication} className="space-y-3">
          <input
            type="text"
            required
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="Company name"
            className="w-full h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-sm"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="Role (e.g., SDE-1)"
              className="h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
            />
            <select
              value={appStatus}
              onChange={(e) => setAppStatus(e.target.value as JobApplicationStatus)}
              className="h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs font-bold"
            >
              <option value="wishlist">Wishlist</option>
              <option value="applied">Applied</option>
              <option value="oa">OA</option>
              <option value="interview">Interview</option>
            </select>
          </div>
          <input
            type="text"
            value={referralContact}
            onChange={(e) => setReferralContact(e.target.value)}
            placeholder="Referral contact (optional)"
            className="w-full h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
          />
          <textarea
            rows={2}
            value={feedbackNotes}
            onChange={(e) => setFeedbackNotes(e.target.value)}
            placeholder="Notes or interview learnings..."
            className="w-full p-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setAppModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Company</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
