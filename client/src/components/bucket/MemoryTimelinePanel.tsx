import React from 'react';
import { Calendar, MapPin, Sparkles } from 'lucide-react';
import {
  BUCKET_CATEGORY_META,
  BUCKET_STATUS_META,
  type BucketItem,
} from '@life-edit/shared';
import { Badge, Card, EmptyState } from '../ui';
import { cn } from '../../lib/utils';

interface MemoryTimelinePanelProps {
  items: BucketItem[];
  onOpenReflection: (item: BucketItem) => void;
}

export function MemoryTimelinePanel({ items, onOpenReflection }: MemoryTimelinePanelProps) {
  const ordered = React.useMemo(() => {
    return [...items].sort((a, b) => {
      const aDate = a.completedAt?.slice(0, 10) || a.targetDate || '9999-12-31';
      const bDate = b.completedAt?.slice(0, 10) || b.targetDate || '9999-12-31';
      return aDate.localeCompare(bDate);
    });
  }, [items]);

  if (ordered.length === 0) {
    return (
      <EmptyState
        icon={<Sparkles className="w-6 h-6" />}
        title="Your 2027 memory timeline is waiting"
        description="Add dreams or completed adventures in the Scrapbook tab to see your year unfold here."
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-[var(--ink)]">
        {ordered.map((item) => {
          const catMeta = BUCKET_CATEGORY_META[item.category];
          const stMeta = BUCKET_STATUS_META[item.status];
          const dateLabel = item.completedAt
            ? `Completed ${item.completedAt.slice(0, 10)}`
            : item.targetDate
              ? `Target ${item.targetDate}`
              : 'Someday in 2027';

          return (
            <div key={item.id} className="relative">
              <span
                className={cn(
                  'absolute -left-[19px] top-4 w-4 h-4 rounded-full border-2 border-[var(--ink)]',
                  item.status === 'completed' ? 'bg-[var(--primary)]' : 'bg-[var(--bg-surface)]',
                )}
              />
              <Card className={cn('p-5 space-y-3', `tone-${catMeta.tone}`)}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="cream">{catMeta.shortLabel}</Badge>
                    <Badge tone={stMeta.tone}>{stMeta.label}</Badge>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--text-secondary)]">
                    <Calendar className="w-3.5 h-3.5" /> {dateLabel}
                  </span>
                </div>

                <div>
                  <h3 className="text-lg font-extrabold">{item.title}</h3>
                  {item.location && (
                    <p className="text-xs font-semibold text-[var(--text-secondary)] flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3.5 h-3.5" /> {item.location}
                    </p>
                  )}
                  {item.description && (
                    <p className="text-xs text-[var(--text-secondary)] mt-1.5 leading-relaxed">
                      {item.description}
                    </p>
                  )}
                </div>

                {item.photos.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {item.photos.slice(0, 4).map((p) => (
                      <img
                        key={p.id}
                        src={p.dataUrl}
                        alt={p.caption ?? item.title}
                        className="w-full h-24 object-cover rounded-xl border-2 border-[var(--ink)]"
                      />
                    ))}
                  </div>
                )}

                {item.reflection?.favouriteMoment && (
                  <blockquote className="rounded-xl border border-[var(--ink)] bg-[var(--bg-surface)] px-3 py-2 text-xs italic text-[var(--text-secondary)]">
                    “{item.reflection.favouriteMoment}”
                  </blockquote>
                )}

                <div className="flex justify-end">
                  <button
                    onClick={() => onOpenReflection(item)}
                    className="text-xs font-extrabold text-[var(--primary)] hover:underline cursor-pointer"
                  >
                    {item.reflection ? 'View / Edit Memory' : 'Add Photos or Reflection'}
                  </button>
                </div>
              </Card>
            </div>
          );
        })}
      </div>
    </div>
  );
}
