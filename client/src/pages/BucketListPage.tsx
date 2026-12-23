import React from 'react';
import {
  BookHeart,
  Camera,
  CheckCircle2,
  Compass,
  Heart,
  Image as ImageIcon,
  LayoutGrid,
  MapPin,
  Mountain,
  Palette,
  Pencil,
  Plane,
  Plus,
  Sparkles,
  Trash2,
  Users,
  Wallet,
  X,
  Calendar,
} from 'lucide-react';
import {
  BUCKET_CATEGORY_META,
  BUCKET_STATUS_META,
  type BucketCategory,
  type BucketItem,
  type BucketStatus,
} from '@life-edit/shared';
import { useLifeEditStore } from '../stores/useLifeEditStore';
import { apiRequest } from '../lib/apiClient';
import { Badge, Button, Card, EmptyState, Modal } from '../components/ui';
import { ScrapbookPassportSticker } from '../components/ui/EditorialIllustrations';
import { TravelPlannerPanel } from '../components/bucket/TravelPlannerPanel';
import { MemoryTimelinePanel } from '../components/bucket/MemoryTimelinePanel';
import { cn } from '../lib/utils';

const CAT_ICON: Record<BucketCategory, React.ComponentType<{ className?: string }>> = {
  travel: Plane,
  adventure: Mountain,
  learning: BookHeart,
  health: Heart,
  social: Users,
  creativity: Palette,
  personal_growth: Sparkles,
  lifestyle: Compass,
};

const POLAROID_TILTS = ['-rotate-1', 'rotate-1', '-rotate-[1.5deg]', 'rotate-[1.2deg]'];

interface BucketSuggestion {
  title: string;
  description: string;
  category: BucketCategory;
  estimatedBudget: number;
  location?: string;
}

/** Resize uploaded photos client-side to keep payloads lightweight for MongoDB & local sync. */
function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 900;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = reject;
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function BucketListPage() {
  const bucketItems = useLifeEditStore((s) => s.bucketItems);
  const setBucketItems = useLifeEditStore((s) => s.setBucketItems);
  const addBucketItem = useLifeEditStore((s) => s.addBucketItem);
  const updateBucketItem = useLifeEditStore((s) => s.updateBucketItem);
  const deleteBucketItem = useLifeEditStore((s) => s.deleteBucketItem);
  const saveBucketReflection = useLifeEditStore((s) => s.saveBucketReflection);
  const addBucketPhoto = useLifeEditStore((s) => s.addBucketPhoto);
  const removeBucketPhoto = useLifeEditStore((s) => s.removeBucketPhoto);
  const pushToast = useLifeEditStore((s) => s.pushToast);

  const [sectionTab, setSectionTab] = React.useState<'scrapbook' | 'bingo' | 'timeline'>('scrapbook');
  const [view, setView] = React.useState<'cards' | 'gallery'>('cards');
  const [catFilter, setCatFilter] = React.useState<'all' | BucketCategory>('all');
  const [statusFilter, setStatusFilter] = React.useState<'all' | BucketStatus>('all');
  const [yearFilter, setYearFilter] = React.useState<string>('all');
  const [syncState, setSyncState] = React.useState<'synced' | 'local'>('local');

  // Create / Edit modal
  const [editorOpen, setEditorOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [title, setTitle] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [category, setCategory] = React.useState<BucketCategory>('travel');
  const [status, setStatus] = React.useState<BucketStatus>('dreaming');
  const [targetDate, setTargetDate] = React.useState('');
  const [estimatedBudget, setEstimatedBudget] = React.useState('');
  const [location, setLocation] = React.useState('');
  const [notes, setNotes] = React.useState('');

  // Optional Reflection & Memory Modal
  const [reflectItemId, setReflectItemId] = React.useState<string | null>(null);
  const [whatIDid, setWhatIDid] = React.useState('');
  const [howIFelt, setHowIFelt] = React.useState('');
  const [favouriteMoment, setFavouriteMoment] = React.useState('');
  const [whatILearned, setWhatILearned] = React.useState('');
  const [photoCaption, setPhotoCaption] = React.useState('');

  // AI Adventure Suggestions modal
  const [aiOpen, setAiOpen] = React.useState(false);
  const [aiCat, setAiCat] = React.useState<BucketCategory>('travel');
  const [aiTime, setAiTime] = React.useState<'afternoon' | 'weekend' | 'week_trip' | 'flexible'>('weekend');
  const [aiBudget, setAiBudget] = React.useState('5000');
  const [aiInterests, setAiInterests] = React.useState('');
  const [aiBusy, setAiBusy] = React.useState(false);
  const [aiSource, setAiSource] = React.useState<string | null>(null);
  const [suggestions, setSuggestions] = React.useState<BucketSuggestion[]>([]);

  // Try hydrating from backend if user is signed in & MongoDB is connected
  React.useEffect(() => {
    void apiRequest<{ items: Array<BucketItem & { _id?: string }> }>('/bucket')
      .then((res) => {
        if (
          Array.isArray(res.items) &&
          res.items.some((x) => (x.id ?? x._id ?? '').startsWith('bk-2027-'))
        ) {
          setBucketItems(res.items.map((x) => ({ ...x, id: x.id ?? x._id ?? '' })));
          setSyncState('synced');
        }
      })
      .catch(() => setSyncState('local'));
  }, [setBucketItems]);

  const reflectItem = bucketItems.find((b) => b.id === reflectItemId) ?? null;

  const availableYears = React.useMemo(() => {
    const yrs = new Set<number>();
    bucketItems.forEach((b) => {
      if (b.targetYear) yrs.add(b.targetYear);
    });
    return Array.from(yrs).sort();
  }, [bucketItems]);

  const filtered = bucketItems.filter((item) => {
    if (catFilter !== 'all' && item.category !== catFilter) return false;
    if (statusFilter !== 'all' && item.status !== statusFilter) return false;
    if (yearFilter !== 'all' && String(item.targetYear ?? '') !== yearFilter) return false;
    return true;
  });

  const counts = {
    dreaming: bucketItems.filter((i) => i.status === 'dreaming').length,
    planned: bucketItems.filter((i) => i.status === 'planned').length,
    in_progress: bucketItems.filter((i) => i.status === 'in_progress').length,
    completed: bucketItems.filter((i) => i.status === 'completed').length,
  };

  const openCreateModal = () => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setCategory('travel');
    setStatus('dreaming');
    setTargetDate('');
    setEstimatedBudget('');
    setLocation('');
    setNotes('');
    setEditorOpen(true);
  };

  const openEditModal = (item: BucketItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setDescription(item.description ?? '');
    setCategory(item.category);
    setStatus(item.status);
    setTargetDate(item.targetDate ?? '');
    setEstimatedBudget(item.estimatedBudget !== undefined ? String(item.estimatedBudget) : '');
    setLocation(item.location ?? '');
    setNotes(item.notes ?? '');
    setEditorOpen(true);
  };

  const openReflectionModal = (item: BucketItem) => {
    setReflectItemId(item.id);
    setWhatIDid(item.reflection?.whatIDid ?? '');
    setHowIFelt(item.reflection?.howIFelt ?? '');
    setFavouriteMoment(item.reflection?.favouriteMoment ?? '');
    setWhatILearned(item.reflection?.whatILearned ?? '');
    setPhotoCaption('');
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const payload = {
      title: title.trim(),
      description: description.trim() || undefined,
      category,
      status,
      targetDate: targetDate || undefined,
      targetYear: targetDate ? Number(targetDate.slice(0, 4)) : undefined,
      estimatedBudget: estimatedBudget !== '' ? Math.max(0, Number(estimatedBudget)) : undefined,
      location: location.trim() || undefined,
      notes: notes.trim() || undefined,
    };

    if (editingId) {
      const becameComplete = updateBucketItem(editingId, payload);
      setEditorOpen(false);
      if (syncState === 'synced') {
        void apiRequest(`/bucket/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        }).catch(() => null);
      }
      if (becameComplete) {
        const updated = useLifeEditStore.getState().bucketItems.find((b) => b.id === editingId);
        if (updated) openReflectionModal(updated);
      }
    } else {
      const created = addBucketItem(payload);
      setEditorOpen(false);
      if (syncState === 'synced') {
        void apiRequest('/bucket', {
          method: 'POST',
          body: JSON.stringify(payload),
        }).catch(() => null);
      }
      if (created.status === 'completed') {
        openReflectionModal(created);
      }
    }
  };

  const handleMarkComplete = (item: BucketItem) => {
    if (item.status === 'completed') {
      openReflectionModal(item);
      return;
    }
    const becameComplete = updateBucketItem(item.id, { status: 'completed' });
    if (syncState === 'synced') {
      void apiRequest(`/bucket/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'completed' }),
      }).catch(() => null);
    }
    if (becameComplete) {
      // Offer optional reflection flow — never forced!
      openReflectionModal({ ...item, status: 'completed' });
    }
  };

  const handleDelete = (item: BucketItem) => {
    deleteBucketItem(item.id);
    if (syncState === 'synced') {
      void apiRequest(`/bucket/${item.id}`, { method: 'DELETE' }).catch(() => null);
    }
  };

  const handlePhotoUpload = async (itemId: string, fileList: FileList | null) => {
    const file = fileList?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      pushToast('Please choose an image file.', 'peach');
      return;
    }
    try {
      const dataUrl = await compressImageFile(file);
      addBucketPhoto(itemId, { dataUrl, caption: photoCaption });
      setPhotoCaption('');
    } catch {
      pushToast('Could not read that image.', 'peach');
    }
  };

  const handleSaveReflection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reflectItemId) return;
    saveBucketReflection(reflectItemId, {
      whatIDid: whatIDid.trim(),
      howIFelt: howIFelt.trim(),
      favouriteMoment: favouriteMoment.trim(),
      whatILearned: whatILearned.trim(),
    });
    if (syncState === 'synced') {
      void apiRequest(`/bucket/${reflectItemId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          reflection: {
            whatIDid: whatIDid.trim(),
            howIFelt: howIFelt.trim(),
            favouriteMoment: favouriteMoment.trim(),
            whatILearned: whatILearned.trim(),
            updatedAt: new Date().toISOString(),
          },
        }),
      }).catch(() => null);
    }
    setReflectItemId(null);
  };

  const handleFetchSuggestions = async () => {
    setAiBusy(true);
    try {
      const res = await apiRequest<{ suggestions: BucketSuggestion[]; sourceMode: string }>(
        '/ai/proposals/bucket-suggestions',
        {
          method: 'POST',
          body: JSON.stringify({
            category: aiCat,
            availableTime: aiTime,
            budgetInr: Number(aiBudget) || 0,
            interests: aiInterests.trim() || undefined,
          }),
        },
      );
      setSuggestions(res.suggestions);
      setAiSource(res.sourceMode);
    } catch {
      pushToast('Start the backend server to get AI adventure suggestions.', 'peach');
    } finally {
      setAiBusy(false);
    }
  };

  return (
    <div className="space-y-6 w-full max-w-full overflow-x-hidden">
      {/* Scrapbook Adventure Header */}
      <section className="rounded-3xl border-2 border-[var(--ink)] tone-peach p-6 sm:p-7 shadow-[var(--shadow-md)] animate-pop-in">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="cream">Experiences &amp; Adventures</Badge>
              <Badge tone={syncState === 'synced' ? 'mint' : 'sky'}>
                {syncState === 'synced' ? 'Cloud Synced' : 'Local Journal · Syncs with Atlas'}
              </Badge>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-[var(--text-primary)] tracking-tight">
              My Bucket List &amp; Scrapbook
            </h1>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Dreams are invitations, not deadlines. Collect adventures, plan softly, tuck away
              photos, and remember how life felt.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button onClick={openCreateModal}>
                <Plus className="w-4 h-4" /> Add Experience
              </Button>
              <Button variant="secondary" onClick={() => setAiOpen(true)}>
                <Sparkles className="w-4 h-4" /> AI Ideas
              </Button>
            </div>
          </div>

          <ScrapbookPassportSticker className="w-36 h-28 animate-float-slow shrink-0 self-center lg:self-auto" />
        </div>
      </section>

      {/* Top-Level Module Switcher: Scrapbook | 2027 Memory Timeline */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'scrapbook', label: 'Scrapbook & Dreams', tone: 'peach' },
            { id: 'bingo', label: '5×5 Bingo', tone: 'sky' },
            { id: 'timeline', label: '2027 Memory Timeline', tone: 'mint' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            onClick={() => setSectionTab(item.id)}
            className={cn(
              'px-4 py-2 rounded-2xl text-xs font-extrabold border-2 transition cursor-pointer',
              `tone-${item.tone}`,
              sectionTab === item.id
                ? 'border-[var(--ink)] shadow-[var(--shadow-xs)] -translate-y-0.5'
                : 'border-transparent opacity-80 hover:opacity-100',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {sectionTab === 'bingo' && (() => {
        const bingoItems = bucketItems.slice(0, 25);
        const lines: number[][] = [
          // 5 rows
          [0, 1, 2, 3, 4],
          [5, 6, 7, 8, 9],
          [10, 11, 12, 13, 14],
          [15, 16, 17, 18, 19],
          [20, 21, 22, 23, 24],
          // 5 columns
          [0, 5, 10, 15, 20],
          [1, 6, 11, 16, 21],
          [2, 7, 12, 17, 22],
          [3, 8, 13, 18, 23],
          [4, 9, 14, 19, 24],
          // 2 diagonals
          [0, 6, 12, 18, 24],
          [4, 8, 12, 16, 20],
        ];
        const completedLines = lines.filter((line) =>
          line.every((idx) => bingoItems[idx]?.status === 'completed'),
        ).length;
        const allCompleted = bingoItems.length === 25 && bingoItems.every((i) => i.status === 'completed');
        const bingoLetters = ['B', 'I', 'N', 'G', 'O'];

        return (
          <div className="space-y-4">
            <Card className="tone-cream border-2 border-[var(--ink)] p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold">2027 Bucket List Bingo (5×5)</h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Tap any square to mark it completed. Complete any row, column, or diagonal to light up BINGO!
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1">
                  {bingoLetters.map((letter, idx) => {
                    const lit = allCompleted || idx < completedLines;
                    return (
                      <span
                        key={letter}
                        className={cn(
                          'w-8 h-8 rounded-xl border-2 border-[var(--ink)] flex items-center justify-center text-sm font-extrabold transition-all',
                          lit
                            ? 'bg-[var(--primary)] text-[var(--primary-contrast)] scale-105 shadow-[var(--shadow-sm)]'
                            : 'bg-[var(--bg-surface)] text-[var(--text-muted)] opacity-50',
                        )}
                      >
                        {letter}
                      </span>
                    );
                  })}
                </div>
                {allCompleted && <Badge tone="mint">COMPLETE BINGO!</Badge>}
                <Badge tone="sky">
                  {counts.completed} / {bingoItems.length}
                </Badge>
              </div>
            </Card>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {bingoItems.map((item) => {
                const cat = BUCKET_CATEGORY_META[item.category];
                const isDone = item.status === 'completed';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleMarkComplete(item)}
                    className={cn(
                      'relative overflow-hidden rounded-2xl border-2 border-[var(--ink)] p-3 text-left flex flex-col justify-between gap-2 min-h-[110px] cursor-pointer transition-all hover:-translate-y-0.5',
                      isDone ? 'tone-mint shadow-[var(--shadow-sm)]' : `tone-${cat.tone} opacity-90`,
                    )}
                  >
                    {isDone && (
                      <svg
                        viewBox="0 0 100 100"
                        preserveAspectRatio="none"
                        className="pointer-events-none absolute inset-0 w-full h-full"
                        aria-hidden="true"
                      >
                        <line
                          x1="8"
                          y1="92"
                          x2="92"
                          y2="8"
                          stroke="var(--ink)"
                          strokeWidth="3.5"
                          strokeLinecap="round"
                          strokeOpacity="0.65"
                        />
                      </svg>
                    )}
                    <div className="relative z-10 flex items-center justify-between gap-1">
                      <span className="text-[10px] font-extrabold uppercase tracking-wide opacity-75">
                        {cat.label}
                      </span>
                      {isDone && <CheckCircle2 className="w-4 h-4 text-[var(--primary)] shrink-0" />}
                    </div>
                    <p className="relative z-10 text-xs font-extrabold leading-snug">{item.title}</p>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })()}

      {sectionTab === 'timeline' && (
        <MemoryTimelinePanel items={bucketItems} onOpenReflection={openReflectionModal} />
      )}

      {sectionTab === 'scrapbook' && (
        <>
      {/* Gentle Progress Counters (No pressure percentages!) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {(Object.keys(BUCKET_STATUS_META) as BucketStatus[]).map((st) => {
          const meta = BUCKET_STATUS_META[st];
          return (
            <button
              key={st}
              onClick={() => setStatusFilter(statusFilter === st ? 'all' : st)}
              className={cn(
                'card-surface p-3.5 text-left cursor-pointer card-surface-hover',
                `tone-${meta.tone}`,
                statusFilter === st && 'ring-2 ring-[var(--ink)]',
              )}
            >
              <p className="text-[11px] font-bold uppercase tracking-wide opacity-80">
                {meta.label}
              </p>
              <p className="text-2xl font-extrabold tabular-nums mt-0.5">{counts[st]}</p>
            </button>
          );
        })}
      </div>

      {/* Filters & View Toggle */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 w-full min-w-0">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          <button
            onClick={() => setCatFilter('all')}
            className={cn(
              'px-3 py-1.5 rounded-full text-xs font-bold border-[1.5px] cursor-pointer transition',
              catFilter === 'all'
                ? 'bg-[var(--primary)] text-[var(--primary-contrast)] border-[var(--ink)]'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
            )}
          >
            All ({bucketItems.length})
          </button>
          {(Object.keys(BUCKET_CATEGORY_META) as BucketCategory[]).map((cat) => (
            <button
              key={cat}
              onClick={() => setCatFilter(catFilter === cat ? 'all' : cat)}
              className={cn(
                'px-3 py-1.5 rounded-full text-xs font-bold border-[1.5px] cursor-pointer transition',
                catFilter === cat
                  ? `tone-${BUCKET_CATEGORY_META[cat].tone} shadow-[var(--shadow-xs)]`
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
              )}
            >
              {BUCKET_CATEGORY_META[cat].shortLabel}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <select
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            aria-label="Filter by year"
            className="h-9 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs font-bold"
          >
            <option value="all">All years</option>
            {availableYears.map((y) => (
              <option key={y} value={String(y)}>
                {y}
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] p-0.5">
            <button
              onClick={() => setView('cards')}
              className={cn(
                'px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer',
                view === 'cards' ? 'tone-cream' : 'text-[var(--text-muted)]',
              )}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Cards
            </button>
            <button
              onClick={() => setView('gallery')}
              className={cn(
                'px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer',
                view === 'gallery' ? 'tone-cream' : 'text-[var(--text-muted)]',
              )}
            >
              <ImageIcon className="w-3.5 h-3.5" /> Gallery
            </button>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Compass className="w-5 h-5" />}
          title="No adventures match those filters"
          description="Clear a filter or add a fresh dream you’d love to experience someday."
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setCatFilter('all');
                setStatusFilter('all');
                setYearFilter('all');
              }}
            >
              Show all dreams
            </Button>
          }
        />
      ) : view === 'cards' ? (
        /* Scrapbook Cards View */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 pt-2 px-0.5">
          {filtered.map((item, idx) => {
            const cat = BUCKET_CATEGORY_META[item.category];
            const st = BUCKET_STATUS_META[item.status];
            const Icon = CAT_ICON[item.category];
            const cover = item.photos[0];
            return (
              <Card
                key={item.id}
                className={cn(
                  'flex flex-col gap-3.5 p-5 card-surface-hover animate-pop-in relative border-2',
                  `tone-${cat.tone}`,
                )}
                style={{ animationDelay: `${Math.min(idx * 40, 240)}ms` }}
              >
                {/* Masking-tape accent */}
                <span
                  aria-hidden="true"
                  className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-14 h-4 rounded-sm border-[1.5px] border-[var(--ink)] tone-cream opacity-90 -rotate-2"
                />

                {cover && (
                  <div className="rounded-xl overflow-hidden border-2 border-[var(--ink)] aspect-[16/9] bg-[var(--bg-surface-muted)]">
                    <img
                      src={cover.dataUrl}
                      alt={cover.caption ?? item.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                <div className="flex items-start justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone={cat.tone}>
                      <Icon className="w-3 h-3" /> {cat.shortLabel}
                    </Badge>
                    <Badge tone={st.tone}>{st.label}</Badge>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => openEditModal(item)}
                      className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-[var(--bg-surface-muted)] cursor-pointer"
                      aria-label={`Edit ${item.title}`}
                    >
                      <Pencil className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                    </button>
                    <button
                      onClick={() => handleDelete(item)}
                      className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-[var(--pink-bg)] cursor-pointer"
                      aria-label={`Delete ${item.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                    </button>
                  </div>
                </div>

                <div>
                  <h2 className="text-base font-extrabold text-[var(--text-primary)] leading-snug">
                    {item.title}
                  </h2>
                  {item.description && (
                    <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                      {item.description}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 text-[11px] font-semibold text-[var(--text-muted)]">
                  {item.location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> {item.location}
                    </span>
                  )}
                  {(item.targetDate || item.targetYear) && (
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Calendar className="w-3 h-3" /> {item.targetDate ?? item.targetYear}
                    </span>
                  )}
                  {item.estimatedBudget !== undefined && item.estimatedBudget > 0 && (
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Wallet className="w-3 h-3" /> ₹{item.estimatedBudget.toLocaleString('en-IN')}
                    </span>
                  )}
                </div>

                {item.reflection?.favouriteMoment && (
                  <div className="rounded-xl border-[1.5px] border-[var(--ink)] tone-mint p-2.5 text-xs italic">
                    “{item.reflection.favouriteMoment}”
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 mt-auto pt-2 border-t border-[var(--border-hairline)]">
                  <select
                    value={item.status}
                    aria-label={`Status for ${item.title}`}
                    onChange={(e) => {
                      const nextStatus = e.target.value as BucketStatus;
                      const becameComplete = updateBucketItem(item.id, { status: nextStatus });
                      void apiRequest(`/bucket/${item.id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({ status: nextStatus }),
                      }).catch(() => undefined);
                      if (becameComplete) {
                        openReflectionModal({ ...item, status: 'completed' });
                      }
                    }}
                    className="h-8 px-2 rounded-lg border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-[11px] font-bold cursor-pointer"
                  >
                    <option value="dreaming">Someday</option>
                    <option value="planned">Planned</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                  <Button
                    size="sm"
                    variant={item.status === 'completed' ? 'soft' : 'primary'}
                    onClick={() => handleMarkComplete(item)}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {item.status === 'completed' ? 'Memory & Photos' : 'Mark Complete'}
                  </Button>
                  {item.photos.length > 0 && (
                    <span className="text-[11px] font-bold text-[var(--text-muted)] inline-flex items-center gap-1 tabular-nums">
                      <Camera className="w-3.5 h-3.5" /> {item.photos.length}
                    </span>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        /* Polaroid Scrapbook Gallery View */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 pt-3 pb-3 px-2 overflow-hidden">
          {filtered.map((item, idx) => {
            const cat = BUCKET_CATEGORY_META[item.category];
            const Icon = CAT_ICON[item.category];
            const photo = item.photos[0];
            return (
              <div
                key={item.id}
                onClick={() => openReflectionModal(item)}
                className={cn(
                  'bg-[var(--bg-surface)] border-2 border-[var(--ink)] rounded-lg p-3.5 pb-6 shadow-[var(--shadow-md)] cursor-pointer transition-transform duration-200 hover:rotate-0 hover:-translate-y-1',
                  POLAROID_TILTS[idx % POLAROID_TILTS.length],
                )}
              >
                <div
                  className={cn(
                    'aspect-[4/3] rounded border-[1.5px] border-[var(--ink)] overflow-hidden flex flex-col items-center justify-center p-4 text-center',
                    photo ? 'bg-[var(--bg-surface-muted)] p-0' : `tone-${cat.tone}`,
                  )}
                >
                  {photo ? (
                    <img
                      src={photo.dataUrl}
                      alt={photo.caption ?? item.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <>
                      <Icon className="w-9 h-9 mb-2 opacity-80" />
                      <span className="text-[11px] font-bold uppercase tracking-wider opacity-75">
                        {BUCKET_STATUS_META[item.status].label} · Add photo memory
                      </span>
                    </>
                  )}
                </div>
                <p className="text-sm font-extrabold text-[var(--text-primary)] mt-3 leading-snug">
                  {item.title}
                </p>
                <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                  {item.location ?? cat.label}
                  {item.targetYear ? ` · ${item.targetYear}` : ''}
                </p>
              </div>
            );
          })}
        </div>
      )}
        </>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editingId ? 'Edit Adventure' : 'Add to Your Bucket List'}
        subtitle="Dream freely — budgets, dates, and locations are all optional."
      >
        <form onSubmit={handleSaveItem} className="space-y-3.5">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Experience title (e.g., Lantern night in Hoi An)"
            className="w-full h-11 px-4 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-sm font-medium"
          />
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Why does this excite you?"
            className="w-full p-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-[var(--text-muted)] mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as BucketCategory)}
                className="w-full h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs font-semibold"
              >
                {(Object.keys(BUCKET_CATEGORY_META) as BucketCategory[]).map((c) => (
                  <option key={c} value={c}>
                    {BUCKET_CATEGORY_META[c].label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[var(--text-muted)] mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as BucketStatus)}
                className="w-full h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs font-semibold"
              >
                {(Object.keys(BUCKET_STATUS_META) as BucketStatus[]).map((s) => (
                  <option key={s} value={s}>
                    {BUCKET_STATUS_META[s].label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
            />
            <input
              type="number"
              min={0}
              value={estimatedBudget}
              onChange={(e) => setEstimatedBudget(e.target.value)}
              placeholder="Budget (₹)"
              className="h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs tabular-nums"
            />
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Location"
              className="h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
            />
          </div>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Links, packing ideas, or soft notes..."
            className="w-full p-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
          />
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="ghost" onClick={() => setEditorOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editingId ? 'Save Changes' : 'Add Experience (+20 XP)'}</Button>
          </div>
        </form>
      </Modal>

      {/* Special Optional Experience Reflection & Photo Memory Modal */}
      <Modal
        open={Boolean(reflectItem)}
        onClose={() => setReflectItemId(null)}
        title={reflectItem ? `Memory: ${reflectItem.title}` : 'Memory'}
        subtitle="Completely optional — write as little or as much as you want, or skip for now."
        maxWidthClass="max-w-xl"
      >
        {reflectItem && (
          <div className="space-y-5">
            {/* Photo Attachments */}
            <div className="space-y-2.5">
              <p className="text-xs font-extrabold text-[var(--text-primary)]">
                Photos &amp; Scrapbook Snapshots ({reflectItem.photos.length}/6)
              </p>
              {reflectItem.photos.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {reflectItem.photos.map((ph) => (
                    <div
                      key={ph.id}
                      className="relative rounded-lg border-2 border-[var(--ink)] overflow-hidden bg-[var(--bg-surface-muted)]"
                    >
                      <img
                        src={ph.dataUrl}
                        alt={ph.caption ?? 'Memory'}
                        className="w-full h-24 object-cover"
                      />
                      {ph.caption && (
                        <p className="text-[10px] font-semibold px-1.5 py-1 truncate">
                          {ph.caption}
                        </p>
                      )}
                      <button
                        type="button"
                        onClick={() => removeBucketPhoto(reflectItem.id, ph.id)}
                        className="absolute top-1 right-1 w-6 h-6 rounded-full bg-[var(--bg-surface)] border border-[var(--ink)] flex items-center justify-center cursor-pointer"
                        aria-label="Remove photo"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {reflectItem.photos.length < 6 && (
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={photoCaption}
                    onChange={(e) => setPhotoCaption(e.target.value)}
                    placeholder="Optional caption for your photo..."
                    className="flex-1 h-9 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
                  />
                  <label className="nb-btn h-9 px-3.5 rounded-xl tone-sky text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0">
                    <Camera className="w-3.5 h-3.5" /> Attach Photo
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => void handlePhotoUpload(reflectItem.id, e.target.files)}
                    />
                  </label>
                </div>
              )}
            </div>

            {/* Optional 4-Prompt Reflection Journal */}
            <form onSubmit={handleSaveReflection} className="space-y-3 border-t border-[var(--border-hairline)] pt-4">
              <div>
                <label className="block text-xs font-bold mb-1">What did I do?</label>
                <textarea
                  rows={2}
                  value={whatIDid}
                  onChange={(e) => setWhatIDid(e.target.value)}
                  className="w-full p-2.5 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">How did I feel?</label>
                <textarea
                  rows={2}
                  value={howIFelt}
                  onChange={(e) => setHowIFelt(e.target.value)}
                  className="w-full p-2.5 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">What was my favourite moment?</label>
                <textarea
                  rows={2}
                  value={favouriteMoment}
                  onChange={(e) => setFavouriteMoment(e.target.value)}
                  className="w-full p-2.5 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">What did I learn?</label>
                <textarea
                  rows={2}
                  value={whatILearned}
                  onChange={(e) => setWhatILearned(e.target.value)}
                  className="w-full p-2.5 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
                />
              </div>
              <div className="flex items-center justify-between pt-2">
                <Button type="button" variant="ghost" onClick={() => setReflectItemId(null)}>
                  Skip for now
                </Button>
                <Button type="submit">Save Reflection (+20 XP)</Button>
              </div>
            </form>
          </div>
        )}
      </Modal>

      {/* AI Adventure Ideas Modal */}
      <Modal
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        title="AI Experience Suggestions"
        subtitle="Tailored to your curiosity, available time, and rough INR budget."
        maxWidthClass="max-w-xl"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <select
              value={aiCat}
              onChange={(e) => setAiCat(e.target.value as BucketCategory)}
              className="h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs font-semibold"
            >
              {(Object.keys(BUCKET_CATEGORY_META) as BucketCategory[]).map((c) => (
                <option key={c} value={c}>
                  {BUCKET_CATEGORY_META[c].label}
                </option>
              ))}
            </select>
            <select
              value={aiTime}
              onChange={(e) =>
                setAiTime(e.target.value as 'afternoon' | 'weekend' | 'week_trip' | 'flexible')
              }
              className="h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs font-semibold"
            >
              <option value="afternoon">One afternoon</option>
              <option value="weekend">A weekend</option>
              <option value="week_trip">A week-long trip</option>
              <option value="flexible">Flexible</option>
            </select>
            <input
              type="number"
              min={0}
              value={aiBudget}
              onChange={(e) => setAiBudget(e.target.value)}
              placeholder="Max budget (₹)"
              className="h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs tabular-nums"
            />
          </div>
          <input
            type="text"
            value={aiInterests}
            onChange={(e) => setAiInterests(e.target.value)}
            placeholder="Interests (e.g., quiet beaches, crochet, dance, photography)..."
            className="w-full h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs"
          />
          <div className="flex items-center justify-between gap-2">
            {aiSource && <Badge tone="cream">Source: {aiSource}</Badge>}
            <Button onClick={() => void handleFetchSuggestions()} disabled={aiBusy} className="ml-auto">
              <Sparkles className="w-4 h-4" />
              {aiBusy ? 'Dreaming up ideas…' : 'Suggest Ideas'}
            </Button>
          </div>

          {suggestions.length > 0 && (
            <div className="space-y-2.5 pt-2 border-t border-[var(--border-hairline)]">
              {suggestions.map((idea, idx) => (
                <div
                  key={`${idea.title}-${idx}`}
                  className="rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface-muted)] p-3.5 flex items-start justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-bold text-[var(--text-primary)]">{idea.title}</p>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">{idea.description}</p>
                    <p className="text-[11px] font-semibold text-[var(--text-muted)] mt-1 tabular-nums">
                      ~₹{idea.estimatedBudget.toLocaleString('en-IN')}
                      {idea.location ? ` · ${idea.location}` : ''}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="soft"
                    onClick={() => {
                      addBucketItem({
                        title: idea.title,
                        description: idea.description,
                        category: idea.category,
                        status: 'dreaming',
                        estimatedBudget: idea.estimatedBudget,
                        location: idea.location,
                        targetYear: 2027,
                      });
                    }}
                  >
                    <Plus className="w-3.5 h-3.5" /> Save
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
