import React from 'react';
import { BookMarked, Lock, MessageCircle, Plus, Sparkles, Trash2 } from 'lucide-react';
import { CATEGORY_META } from '@life-edit/shared';
import { Badge, Button, Card, SectionHeader } from '../components/ui';
import { useLifeEditStore } from '../stores/useLifeEditStore';
import { useLifeWorldStore } from '../stores/useLifeWorldStore';
import { apiRequest } from '../lib/apiClient';
import { cn, createId } from '../lib/utils';

type ReviewTab = 'daily' | 'weekly' | 'monthly' | 'reading' | 'growth';

const EMOTIONAL_PROMPTS = [
  'How am I feeling today?',
  'What is occupying my mind?',
  'What is actually within my control?',
  'What do I need right now?',
  'What can I let go of?',
  'What is one thing I did well today?',
];

const WEEKLY_QUESTIONS = [
  '1. What did I accomplish?',
  '2. What did I avoid?',
  '3. What went well?',
  '4. What was difficult?',
  '5. What distracted me?',
  '6. Did I take care of my health?',
  '7. Did I move closer to my career goal?',
  '8. Did I make time for myself?',
  '9. What should I change next week?',
  '10. What are my three priorities for the coming week?',
];

const MONTHLY_PROMPTS = [
  'What did I learn?',
  'What made me happy?',
  'What drained me?',
  'What am I proud of?',
  'What needs improvement?',
  'What should I stop doing?',
  'What should I continue?',
  'What should I start?',
];

const COMM_MICRO_ACTIONS = [
  'Read something useful (even 10 minutes)',
  'Learn 2–3 new English or Hindi words',
  'Speak aloud on any topic for 5–10 minutes',
  'Explain 1 technical concept in simple words',
  'Record yourself once (optional — review without self-criticism)',
  'Say a warm hello or short sentence to someone new',
];

const MOODS = [
  { id: 'calm', label: 'Calm', tone: 'mint' as const },
  { id: 'energized', label: 'Energized', tone: 'sky' as const },
  { id: 'steady', label: 'Steady', tone: 'lavender' as const },
  { id: 'tired', label: 'Low energy', tone: 'peach' as const },
  { id: 'overwhelmed', label: 'Overwhelmed', tone: 'pink' as const },
];

interface BookEntry {
  id: string;
  title: string;
  author: string;
  status: 'want_to_read' | 'reading' | 'finished';
  quote?: string;
  notes?: string;
}

export function JournalPage() {
  const tasks = useLifeEditStore((s) => s.tasks);
  const habits = useLifeEditStore((s) => s.habits);
  const goals = useLifeEditStore((s) => s.goals);
  const focusHistory = useLifeEditStore((s) => s.focusHistory);
  const todayKey = useLifeEditStore((s) => s.todayKey);
  const pushToast = useLifeEditStore((s) => s.pushToast);
  const journalArchive = useLifeWorldStore((s) => s.journalArchive);
  const saveJournalSnapshot = useLifeWorldStore((s) => s.saveJournalSnapshot);
  const [aiCompareResult, setAiCompareResult] = React.useState<string | null>(null);
  const [comparing, setComparing] = React.useState(false);

  const [tab, setTab] = React.useState<ReviewTab>('daily');
  const [mood, setMood] = React.useState('steady');
  const [aiConsent, setAiConsent] = React.useState(false);
  const [answers, setAnswers] = React.useState<Record<string, string>>(() => {
    try {
      const saved = window.localStorage.getItem('life-edit-journal-v2');
      return saved ? (JSON.parse(saved) as Record<string, string>) : {};
    } catch {
      return {};
    }
  });

  // Reading Shelf (2027 Goal: 12 books — starts honestly at 0)
  const [books, setBooks] = React.useState<BookEntry[]>(() => {
    try {
      const saved = window.localStorage.getItem('life-edit-books-v1');
      return saved ? (JSON.parse(saved) as BookEntry[]) : [];
    } catch {
      return [];
    }
  });
  const [bookTitle, setBookTitle] = React.useState('');
  const [bookAuthor, setBookAuthor] = React.useState('');

  React.useEffect(() => {
    try {
      window.localStorage.setItem('life-edit-books-v1', JSON.stringify(books));
    } catch {
      // ignore
    }
  }, [books]);

  const doneTasks = tasks.filter((t) => t.status === 'completed').length;
  const deferredTasks = tasks.filter((t) => t.status === 'deferred').length;
  const habitsDoneToday = habits.filter((h) => h.completedDates.includes(todayKey)).length;
  const focusMins = focusHistory.reduce((sum, s) => sum + s.actualMinutes, 0);
  const finishedBooks = books.filter((b) => b.status === 'finished').length;

  const handleSave = () => {
    try {
      window.localStorage.setItem('life-edit-journal-v2', JSON.stringify(answers));
    } catch {
      // ignore
    }
    pushToast('Saved privately on this device.', 'mint');
  };

  const handleAddBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookTitle.trim()) return;
    setBooks((prev) => [
      {
        id: createId('bk'),
        title: bookTitle.trim(),
        author: bookAuthor.trim() || 'Unknown author',
        status: 'want_to_read',
      },
      ...prev,
    ]);
    setBookTitle('');
    setBookAuthor('');
    pushToast('Added to your 2027 Reading Shelf!', 'mint');
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Phase 5 · Private Reflection, Reading & Growth"
        title="Journal, Reviews & Growth"
        description="Optional private emotional reflections, full Weekly & Monthly reviews, 12-book Reading Shelf, and Communication practice. Not a medical tool."
        action={
          <div className="inline-flex flex-wrap rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] p-0.5 gap-0.5">
            {(
              [
                { id: 'daily', label: 'Daily' },
                { id: 'weekly', label: 'Weekly (10)' },
                { id: 'monthly', label: 'Monthly (8)' },
                { id: 'reading', label: 'Reading (12)' },
                { id: 'growth', label: 'Comm & Social' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition',
                  tab === t.id ? 'tone-cream border border-[var(--ink)]' : 'text-[var(--text-secondary)]',
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
        }
      />

      {tab === 'daily' && (
        <div className="space-y-5">
          <Card className="space-y-5 tone-pink border-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2">
                <h2 className="text-base font-extrabold">Daily &amp; Emotional Check-In ({todayKey})</h2>
                <Badge tone="neutral">
                  <Lock className="w-3 h-3" /> Private
                </Badge>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={aiConsent}
                  onChange={(e) => setAiConsent(e.target.checked)}
                  className="rounded accent-[var(--primary)]"
                />
                Allow AI analysis on this entry
              </label>
            </div>

            <div className="flex flex-wrap gap-2">
              {MOODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMood(m.id)}
                  className={cn(
                    'px-3 py-1.5 rounded-full text-xs font-bold border-2 cursor-pointer transition',
                    mood === m.id
                      ? `tone-${m.tone} border-[var(--ink)] shadow-[var(--shadow-xs)]`
                      : 'bg-[var(--bg-surface)]/75 text-[var(--text-secondary)] border-transparent',
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              {EMOTIONAL_PROMPTS.map((q) => (
                <div key={q} className="space-y-1">
                  <label className="block text-xs font-bold">{q}</label>
                  <textarea
                    rows={2}
                    value={answers[q] ?? ''}
                    onChange={(e) => setAnswers((prev) => ({ ...prev, [q]: e.target.value }))}
                    placeholder="Write freely — zero judgement..."
                    className="w-full p-2.5 rounded-xl border border-[var(--ink)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
                  />
                </div>
              ))}
            </div>

            <div className="flex flex-wrap justify-between gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={comparing}
                onClick={async () => {
                  const consentedNotes = journalArchive
                    .filter((e) => e.aiConsented)
                    .slice(0, 10)
                    .map((e) => `[${e.dateKey}] ${e.summary}`);
                  if (consentedNotes.length === 0) {
                    pushToast('Tick "Allow AI analysis" on at least 1 saved entry first.', 'peach');
                    return;
                  }
                  setComparing(true);
                  try {
                    const res = await apiRequest<{ proposal: { summary: string } }>(
                      '/ai/proposals/weekly-review',
                      {
                        method: 'POST',
                        body: JSON.stringify({
                          completedTasks: tasks.filter((t) => t.status === 'completed').length,
                          focusMinutes: focusHistory.reduce((s, f) => s + (f.actualMinutes ?? f.plannedMinutes), 0),
                          habitsDoneCount: habits.reduce((s, h) => s + h.completedDates.length, 0),
                          consentedJournalNotes: consentedNotes,
                        }),
                      },
                    );
                    setAiCompareResult(res.proposal.summary);
                  } catch {
                    pushToast('Could not reach AI review endpoint.', 'peach');
                  } finally {
                    setComparing(false);
                  }
                }}
              >
                <Sparkles className="w-3.5 h-3.5" />{' '}
                {comparing ? 'Comparing…' : 'AI Compare Past Entries'}
              </Button>
              <Button
                onClick={() => {
                  const text = Object.entries(answers)
                    .filter(([, v]) => v.trim())
                    .map(([k, v]) => `${k}: ${v.trim()}`)
                    .join(' | ');
                  if (text) {
                    saveJournalSnapshot({
                      kind: 'daily',
                      dateKey: todayKey,
                      mood: mood ?? undefined,
                      summary: text,
                      aiConsented: aiConsent,
                    });
                  }
                  handleSave();
                }}
              >
                Save Private Entry
              </Button>
            </div>
            {aiCompareResult && (
              <div className="rounded-xl border border-[var(--ink)] bg-[var(--bg-surface)] p-3 text-xs leading-relaxed">
                <strong>AI Comparison Summary:</strong> {aiCompareResult}
              </div>
            )}
            {journalArchive.length > 0 && (
              <div className="pt-2 border-t border-[var(--ink)]/20 space-y-2">
                <p className="text-[11px] font-extrabold uppercase opacity-75">
                  Past Saved Entries ({journalArchive.length})
                </p>
                <div className="space-y-2 max-h-56 overflow-y-auto soft-scrollbar">
                  {journalArchive.map((entry) => (
                    <div
                      key={entry.id}
                      className="rounded-xl border border-[var(--ink)]/30 bg-[var(--bg-surface)]/80 p-2.5 text-xs space-y-0.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold">
                          {entry.dateKey} {entry.mood ? `· ${entry.mood}` : ''}
                        </span>
                        <Badge tone={entry.aiConsented ? 'mint' : 'neutral'}>
                          {entry.aiConsented ? 'AI Allowed' : 'Private'}
                        </Badge>
                      </div>
                      <p className="opacity-85 line-clamp-2">{entry.summary}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>

          {/* Brain Dump, Gratitude & Boundary Reflection */}
          <div className="grid md:grid-cols-3 gap-4">
            <Card className="tone-cream border-2 space-y-2">
              <h3 className="text-sm font-extrabold">Brain Dump / Thought Park</h3>
              <textarea
                rows={3}
                value={answers['__dump'] ?? ''}
                onChange={(e) => setAnswers((prev) => ({ ...prev, __dump: e.target.value }))}
                placeholder="Unload swirling thoughts here..."
                className="w-full p-2.5 rounded-xl border border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
              />
            </Card>
            <Card className="tone-mint border-2 space-y-2">
              <h3 className="text-sm font-extrabold">Gratitude Reflection</h3>
              <textarea
                rows={3}
                value={answers['__grat'] ?? ''}
                onChange={(e) => setAnswers((prev) => ({ ...prev, __grat: e.target.value }))}
                placeholder="1–3 quiet good moments today..."
                className="w-full p-2.5 rounded-xl border border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
              />
            </Card>
            <Card className="tone-sky border-2 space-y-2">
              <h3 className="text-sm font-extrabold">Boundary Reflection</h3>
              <textarea
                rows={3}
                value={answers['__bound'] ?? ''}
                onChange={(e) => setAnswers((prev) => ({ ...prev, __bound: e.target.value }))}
                placeholder="Where did I protect my peace & self-respect?"
                className="w-full p-2.5 rounded-xl border border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
              />
            </Card>
          </div>
        </div>
      )}

      {tab === 'weekly' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <Card className="tone-mint border-2 p-4">
              <p className="text-xs font-bold opacity-80">Tasks done</p>
              <p className="text-2xl font-extrabold tabular-nums mt-0.5">{doneTasks}</p>
            </Card>
            <Card className="tone-peach border-2 p-4">
              <p className="text-xs font-bold opacity-80">Deferred (zero guilt)</p>
              <p className="text-2xl font-extrabold tabular-nums mt-0.5">{deferredTasks}</p>
            </Card>
            <Card className="tone-sky border-2 p-4">
              <p className="text-xs font-bold opacity-80">Focus minutes</p>
              <p className="text-2xl font-extrabold tabular-nums mt-0.5">{focusMins}</p>
            </Card>
            <Card className="tone-lavender border-2 p-4">
              <p className="text-xs font-bold opacity-80">Habits checked today</p>
              <p className="text-2xl font-extrabold tabular-nums mt-0.5">{habitsDoneToday}</p>
            </Card>
          </div>

          <Card className="tone-sky border-2 space-y-4">
            <h2 className="text-base font-extrabold">Weekly Review — All 10 Questions</h2>
            <div className="grid md:grid-cols-2 gap-4">
              {WEEKLY_QUESTIONS.map((q) => (
                <div key={q} className="space-y-1">
                  <label className="block text-xs font-bold">{q}</label>
                  <textarea
                    rows={2}
                    value={answers[`__w_${q}`] ?? ''}
                    onChange={(e) => setAnswers((prev) => ({ ...prev, [`__w_${q}`]: e.target.value }))}
                    className="w-full p-2.5 rounded-xl border border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-end">
              <Button onClick={handleSave}>Save Weekly Review</Button>
            </div>
          </Card>
        </div>
      )}

      {tab === 'monthly' && (
        <div className="space-y-5">
          <Card className="tone-lavender border-2 space-y-4">
            <h2 className="text-base font-extrabold">Monthly Reflection — 8 Prompts</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              {MONTHLY_PROMPTS.map((q) => (
                <div key={q} className="space-y-1">
                  <label className="block text-xs font-bold">{q}</label>
                  <textarea
                    rows={2}
                    value={answers[`__mp_${q}`] ?? ''}
                    onChange={(e) => setAnswers((prev) => ({ ...prev, [`__mp_${q}`]: e.target.value }))}
                    className="w-full p-2.5 rounded-xl border border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-end">
              <Button onClick={handleSave}>Save Monthly Reflection</Button>
            </div>
          </Card>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.values(CATEGORY_META).map((cat) => {
              const catGoals = goals.filter((g) => g.category === cat.id);
              return (
                <Card key={cat.id} className={cn('space-y-2 border-2', `tone-${cat.tone}`)}>
                  <Badge tone="neutral">{cat.label}</Badge>
                  <p className="text-[11px] opacity-80">{catGoals.length} goal(s) in 2027</p>
                  <textarea
                    rows={2}
                    value={answers[`__month_${cat.id}`] ?? ''}
                    onChange={(e) =>
                      setAnswers((prev) => ({ ...prev, [`__month_${cat.id}`]: e.target.value }))
                    }
                    placeholder={`Notes for ${cat.shortLabel.toLowerCase()}...`}
                    className="w-full p-2 rounded-xl border border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
                  />
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'reading' && (
        <div className="space-y-5">
          <Card className="tone-mint border-2 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <BookMarked className="w-5 h-5" />
              <div>
                <h2 className="text-base font-extrabold">2027 Reading Shelf</h2>
                <p className="text-xs opacity-85">Realistic goal: 12 books (increase anytime).</p>
              </div>
            </div>
            <Badge tone="cream" className="text-xs px-3 py-1 tabular-nums">
              {finishedBooks} / 12 finished
            </Badge>
          </Card>

          <Card className="tone-cream border-2">
            <form onSubmit={handleAddBook} className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                required
                value={bookTitle}
                onChange={(e) => setBookTitle(e.target.value)}
                placeholder="Book title..."
                className="flex-1 h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs font-medium"
              />
              <input
                type="text"
                value={bookAuthor}
                onChange={(e) => setBookAuthor(e.target.value)}
                placeholder="Author (optional)"
                className="sm:w-52 h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
              />
              <Button type="submit" size="sm">
                <Plus className="w-4 h-4" /> Add Book
              </Button>
            </form>
          </Card>

          <div className="grid sm:grid-cols-2 gap-4">
            {books.length === 0 ? (
              <Card className="sm:col-span-2 tone-sky text-center py-8 text-xs font-semibold">
                Your shelf is ready — add the first book you want to read in 2027!
              </Card>
            ) : (
              books.map((bk) => (
                <Card key={bk.id} className={cn('space-y-2.5 border-2', bk.status === 'finished' ? 'tone-mint' : bk.status === 'reading' ? 'tone-peach' : 'tone-sky')}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-extrabold">{bk.title}</p>
                      <p className="text-xs opacity-80">{bk.author}</p>
                    </div>
                    <button onClick={() => setBooks((prev) => prev.filter((x) => x.id !== bk.id))} className="p-1 cursor-pointer" aria-label="Remove book">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <select
                    value={bk.status}
                    onChange={(e) =>
                      setBooks((prev) =>
                        prev.map((x) =>
                          x.id === bk.id ? { ...x, status: e.target.value as BookEntry['status'] } : x,
                        ),
                      )
                    }
                    className="h-8 px-2 rounded-lg border border-[var(--ink)] bg-[var(--bg-surface)] text-xs font-bold"
                  >
                    <option value="want_to_read">Want to Read</option>
                    <option value="reading">Reading</option>
                    <option value="finished">Finished</option>
                  </select>
                  <textarea
                    rows={2}
                    value={bk.quote ?? ''}
                    onChange={(e) =>
                      setBooks((prev) =>
                        prev.map((x) => (x.id === bk.id ? { ...x, quote: e.target.value } : x)),
                      )
                    }
                    placeholder="Favourite quote or reflection..."
                    className="w-full p-2 rounded-xl border border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
                  />
                </Card>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'growth' && (
        <div className="grid md:grid-cols-2 gap-4">
          <Card className="tone-peach border-2 space-y-3">
            <div className="flex items-center gap-2">
              <MessageCircle className="w-5 h-5" />
              <h2 className="text-base font-extrabold">Spoken English &amp; Hindi Micro-Actions</h2>
            </div>
            <ul className="space-y-2 text-xs font-semibold">
              {COMM_MICRO_ACTIONS.map((line) => (
                <li key={line} className="rounded-xl border border-[var(--ink)] bg-[var(--bg-surface)]/80 px-3 py-2">
                  {line}
                </li>
              ))}
            </ul>
          </Card>

          <Card className="tone-pink border-2 space-y-3">
            <h2 className="text-base font-extrabold">Social &amp; Relationship Reflections</h2>
            <p className="text-xs opacity-85">
              No scorecards and never tracking anyone’s attention — purely a safe space for healthy
              friendships, boundaries &amp; genuine connections.
            </p>
            <textarea
              rows={5}
              value={answers['__social'] ?? ''}
              onChange={(e) => setAnswers((prev) => ({ ...prev, __social: e.target.value }))}
              placeholder="Upcoming plans with friends, social moments you enjoyed, or boundary reminders..."
              className="w-full p-3 rounded-xl border border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
            />
            <div className="flex justify-end">
              <Button size="sm" onClick={handleSave}>Save Notes</Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
