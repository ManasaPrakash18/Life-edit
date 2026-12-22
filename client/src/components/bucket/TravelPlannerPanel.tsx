import React from 'react';
import { Link } from 'react-router-dom';
import {
  CheckSquare,
  Compass,
  Globe,
  MapPin,
  Plane,
  Plus,
  ShieldCheck,
  Square,
  Trash2,
  Wallet,
} from 'lucide-react';
import {
  INITIAL_TRAVEL_WISHLIST,
  TRAVEL_CHECKLIST_GROUP_META,
  type FinanceProfile,
  type TravelChecklistGroup,
  type TravelTrip,
  type TravelTripStatus,
} from '@life-edit/shared';
import { apiRequest } from '../../lib/apiClient';
import { useLifeEditStore } from '../../stores/useLifeEditStore';
import { Badge, Button, Card } from '../ui';
import { cn } from '../../lib/utils';

const STATUS_META: Record<
  TravelTripStatus,
  { label: string; tone: 'cream' | 'sky' | 'peach' | 'mint' }
> = {
  wishlist: { label: 'Wishlist', tone: 'cream' },
  researching: { label: 'Researching', tone: 'sky' },
  booked: { label: 'Booked', tone: 'peach' },
  completed: { label: 'Completed', tone: 'mint' },
};

const formatInr = (value: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.max(0, value || 0));

export function TravelPlannerPanel() {
  const pushToast = useLifeEditStore((s) => s.pushToast);

  const [trips, setTrips] = React.useState<TravelTrip[]>([]);
  const [syncState, setSyncState] = React.useState<'synced' | 'local'>('local');
  const [travelFundCurrent, setTravelFundCurrent] = React.useState(0);
  const [selectedTripId, setSelectedTripId] = React.useState<string | null>(null);

  // Add trip form
  const [showAdd, setShowAdd] = React.useState(false);
  const [destination, setDestination] = React.useState('');
  const [country, setCountry] = React.useState('India');
  const [datesLabel, setDatesLabel] = React.useState('');
  const [estimatedBudget, setEstimatedBudget] = React.useState('0');
  const [isInternational, setIsInternational] = React.useState(false);

  // Itinerary & checklist add inputs
  const [dayLabel, setDayLabel] = React.useState('Day 1');
  const [dayTitle, setDayTitle] = React.useState('');
  const [checklistGroup, setChecklistGroup] = React.useState<TravelChecklistGroup>('packing');
  const [checklistText, setChecklistText] = React.useState('');

  React.useEffect(() => {
    void apiRequest<{ synced: boolean; trips: TravelTrip[] }>('/travel/trips')
      .then((res) => {
        setTrips(res.trips);
        setSyncState(res.synced ? 'synced' : 'local');
        if (res.trips[0]) setSelectedTripId(res.trips[0].id);
      })
      .catch(() => {
        const local = INITIAL_TRAVEL_WISHLIST.map((t) => ({
          ...t,
          createdAt: new Date().toISOString(),
        }));
        setTrips(local);
        setSelectedTripId(local[0]?.id ?? null);
        setSyncState('local');
      });

    void apiRequest<{ profile: FinanceProfile }>('/finance/overview')
      .then((res) => setTravelFundCurrent(res.profile.travelFundCurrent ?? 0))
      .catch(() => setTravelFundCurrent(0));
  }, []);

  const selectedTrip = trips.find((t) => t.id === selectedTripId) ?? trips[0] ?? null;

  const persistTripPatch = async (tripId: string, patch: Partial<TravelTrip>) => {
    setTrips((prev) => prev.map((t) => (t.id === tripId ? { ...t, ...patch } : t)));
    if (syncState === 'synced') {
      await apiRequest(`/travel/trips/${tripId}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      }).catch(() => null);
    }
  };

  const handleAddTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!destination.trim()) return;
    const payload = {
      destination: destination.trim(),
      country: country.trim() || 'India',
      datesLabel: datesLabel.trim() || undefined,
      estimatedBudgetInr: Math.max(0, Number(estimatedBudget) || 0),
      allocatedBudgetInr: 0,
      status: 'wishlist' as TravelTripStatus,
      isInternational,
      itinerary: [],
      checklists: [],
    };

    if (syncState === 'synced') {
      try {
        const res = await apiRequest<{ trip: TravelTrip }>('/travel/trips', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setTrips((prev) => [...prev, res.trip]);
        setSelectedTripId(res.trip.id);
      } catch {
        const fallback: TravelTrip = {
          id: `trip-${Date.now()}`,
          ...payload,
          createdAt: new Date().toISOString(),
        };
        setTrips((prev) => [...prev, fallback]);
        setSelectedTripId(fallback.id);
      }
    } else {
      const fallback: TravelTrip = {
        id: `trip-${Date.now()}`,
        ...payload,
        createdAt: new Date().toISOString(),
      };
      setTrips((prev) => [...prev, fallback]);
      setSelectedTripId(fallback.id);
    }

    setDestination('');
    setDatesLabel('');
    setEstimatedBudget('0');
    setShowAdd(false);
    pushToast('Destination added to wishlist.', 'sky');
  };

  const handleDeleteTrip = async (id: string) => {
    setTrips((prev) => prev.filter((t) => t.id !== id));
    if (selectedTripId === id) setSelectedTripId(null);
    if (syncState === 'synced') {
      await apiRequest(`/travel/trips/${id}`, { method: 'DELETE' }).catch(() => null);
    }
    pushToast('Trip removed.', 'cream');
  };

  const handleAddDay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTrip || !dayTitle.trim()) return;
    const nextItinerary = [
      ...selectedTrip.itinerary,
      {
        id: `day-${Date.now()}`,
        dayLabel: dayLabel.trim() || `Day ${selectedTrip.itinerary.length + 1}`,
        title: dayTitle.trim(),
      },
    ];
    await persistTripPatch(selectedTrip.id, { itinerary: nextItinerary });
    setDayLabel(`Day ${nextItinerary.length + 1}`);
    setDayTitle('');
  };

  const handleRemoveDay = async (dayId: string) => {
    if (!selectedTrip) return;
    await persistTripPatch(selectedTrip.id, {
      itinerary: selectedTrip.itinerary.filter((d) => d.id !== dayId),
    });
  };

  const handleAddChecklist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTrip || !checklistText.trim()) return;
    const nextList = [
      ...selectedTrip.checklists,
      {
        id: `chk-${Date.now()}`,
        group: checklistGroup,
        text: checklistText.trim(),
        done: false,
      },
    ];
    await persistTripPatch(selectedTrip.id, { checklists: nextList });
    setChecklistText('');
  };

  const handleToggleChecklist = async (itemId: string) => {
    if (!selectedTrip) return;
    const nextList = selectedTrip.checklists.map((c) =>
      c.id === itemId ? { ...c, done: !c.done } : c,
    );
    await persistTripPatch(selectedTrip.id, { checklists: nextList });
  };

  const handleDeleteChecklist = async (itemId: string) => {
    if (!selectedTrip) return;
    await persistTripPatch(selectedTrip.id, {
      checklists: selectedTrip.checklists.filter((c) => c.id !== itemId),
    });
  };

  return (
    <div className="space-y-5 w-full max-w-full overflow-x-hidden">
      {/* Travel Fund Readiness Banner */}
      <Card className="tone-mint p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Wallet className="w-5 h-5 shrink-0 mt-0.5 text-[var(--text-primary)]" />
          <div className="space-y-1">
            <p className="text-sm font-extrabold">
              Current Travel Fund: {formatInr(travelFundCurrent)}
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              Check your actual savings in Finance before booking flights or confirming international
              travel.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <Link to="/finance">
            <Button variant="secondary" size="sm">
              Update Travel Fund
            </Button>
          </Link>
          <Button size="sm" onClick={() => setShowAdd((v) => !v)}>
            <Plus className="w-4 h-4" /> Add Trip
          </Button>
        </div>
      </Card>

      {showAdd && (
        <Card className="tone-cream p-5">
          <form onSubmit={handleAddTrip} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input
              type="text"
              placeholder="Destination (e.g., Gokarna)"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              className="rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-semibold"
              required
            />
            <input
              type="text"
              placeholder="Country"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-semibold"
            />
            <input
              type="text"
              placeholder="Dates (optional)"
              value={datesLabel}
              onChange={(e) => setDatesLabel(e.target.value)}
              className="rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] px-3 py-2 text-sm"
            />
            <input
              type="number"
              min="0"
              placeholder="Estimated ₹"
              value={estimatedBudget}
              onChange={(e) => setEstimatedBudget(e.target.value)}
              className="rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-semibold"
            />
            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-1.5 text-xs font-bold shrink-0">
                <input
                  type="checkbox"
                  checked={isInternational}
                  onChange={(e) => setIsInternational(e.target.checked)}
                />
                Intl
              </label>
              <Button type="submit" size="sm" className="flex-1">
                Save
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Wishlist Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {trips.map((trip) => {
          const active = selectedTrip?.id === trip.id;
          const st = STATUS_META[trip.status];
          return (
            <button
              key={trip.id}
              onClick={() => setSelectedTripId(trip.id)}
              className={cn(
                'card-surface p-4 text-left space-y-2 cursor-pointer card-surface-hover',
                trip.isInternational ? 'tone-sky' : 'tone-peach',
                active && 'ring-2 ring-[var(--ink)] -translate-y-0.5',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <Badge tone={st.tone}>{st.label}</Badge>
                {trip.isInternational ? (
                  <Globe className="w-4 h-4 text-[var(--text-primary)]" />
                ) : (
                  <Compass className="w-4 h-4 text-[var(--text-primary)]" />
                )}
              </div>
              <h3 className="text-lg font-extrabold">{trip.destination}</h3>
              <p className="text-xs font-semibold text-[var(--text-secondary)] flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" /> {trip.country}
                {trip.datesLabel ? ` · ${trip.datesLabel}` : ''}
              </p>
              <p className="text-xs font-extrabold tabular-nums">
                Est. Budget: {trip.estimatedBudgetInr > 0 ? formatInr(trip.estimatedBudgetInr) : 'TBD (research)'}
              </p>
            </button>
          );
        })}
      </div>

      {/* Selected Trip Workspace */}
      {selectedTrip && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Details & Budget */}
          <Card className="lg:col-span-5 tone-cream p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-xl font-extrabold flex items-center gap-2">
                  <Plane className="w-5 h-5" /> {selectedTrip.destination}
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">{selectedTrip.country}</p>
              </div>
              <button
                onClick={() => void handleDeleteTrip(selectedTrip.id)}
                className="p-2 rounded-xl border border-[var(--border-subtle)] hover:bg-[var(--bg-surface-muted)] text-[var(--text-muted)] cursor-pointer"
                aria-label="Delete trip"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(['wishlist', 'researching', 'booked', 'completed'] as TravelTripStatus[]).map(
                (st) => (
                  <button
                    key={st}
                    onClick={() => void persistTripPatch(selectedTrip.id, { status: st })}
                    className={cn(
                      'px-3 py-1 rounded-full text-[11px] font-extrabold border-[1.5px] cursor-pointer transition capitalize',
                      selectedTrip.status === st
                        ? 'bg-[var(--primary)] text-[var(--primary-contrast)] border-[var(--ink)]'
                        : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
                    )}
                  >
                    {st}
                  </button>
                ),
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs font-bold space-y-1">
                <span>Estimated Budget (₹)</span>
                <input
                  type="number"
                  min="0"
                  value={selectedTrip.estimatedBudgetInr}
                  onChange={(e) =>
                    void persistTripPatch(selectedTrip.id, {
                      estimatedBudgetInr: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm font-semibold"
                />
              </label>
              <label className="text-xs font-bold space-y-1">
                <span>Dates (tentative)</span>
                <input
                  type="text"
                  value={selectedTrip.datesLabel ?? ''}
                  onChange={(e) =>
                    void persistTripPatch(selectedTrip.id, { datesLabel: e.target.value })
                  }
                  placeholder="e.g., Sep 2027"
                  className="w-full rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm"
                />
              </label>
            </div>

            <label className="text-xs font-bold space-y-1 block">
              <span>Notes &amp; Research</span>
              <textarea
                rows={3}
                value={selectedTrip.notes ?? ''}
                onChange={(e) => void persistTripPatch(selectedTrip.id, { notes: e.target.value })}
                placeholder="Flight tips, safe areas, visa notes, cafes to try…"
                className="w-full rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] p-3 text-xs leading-relaxed"
              />
            </label>

            {/* Itinerary Builder */}
            <div className="space-y-2 pt-2 border-t-2 border-[var(--border-subtle)]">
              <h3 className="text-sm font-extrabold">Itinerary Builder</h3>
              <form onSubmit={handleAddDay} className="flex gap-2">
                <input
                  type="text"
                  value={dayLabel}
                  onChange={(e) => setDayLabel(e.target.value)}
                  className="w-20 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] px-2 py-1.5 text-xs font-bold"
                />
                <input
                  type="text"
                  placeholder="Plan for this day"
                  value={dayTitle}
                  onChange={(e) => setDayTitle(e.target.value)}
                  className="flex-1 min-w-0 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs"
                />
                <Button type="submit" size="sm">
                  Add
                </Button>
              </form>
              {selectedTrip.itinerary.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">No itinerary days yet.</p>
              ) : (
                <ul className="space-y-1.5">
                  {selectedTrip.itinerary.map((d) => (
                    <li
                      key={d.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[var(--ink)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
                    >
                      <span>
                        <strong>{d.dayLabel}:</strong> {d.title}
                      </span>
                      <button
                        onClick={() => void handleRemoveDay(d.id)}
                        className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                        aria-label="Remove day"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Card>

          {/* 5 Checklists */}
          <Card className="lg:col-span-7 tone-lavender p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-extrabold flex items-center gap-2">
                <ShieldCheck className="w-4.5 h-4.5" /> Travel Prep Checklists
              </h2>
              <Badge tone="cream">
                {selectedTrip.checklists.filter((c) => c.done).length}/
                {selectedTrip.checklists.length} done
              </Badge>
            </div>

            <form onSubmit={handleAddChecklist} className="flex flex-col sm:flex-row gap-2">
              <select
                value={checklistGroup}
                onChange={(e) => setChecklistGroup(e.target.value as TravelChecklistGroup)}
                className="rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-bold"
              >
                {(Object.keys(TRAVEL_CHECKLIST_GROUP_META) as TravelChecklistGroup[]).map((g) => (
                  <option key={g} value={g}>
                    {TRAVEL_CHECKLIST_GROUP_META[g].label}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Add checklist item…"
                value={checklistText}
                onChange={(e) => setChecklistText(e.target.value)}
                className="flex-1 min-w-0 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
              />
              <Button type="submit" size="sm">
                <Plus className="w-3.5 h-3.5" /> Add
              </Button>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(Object.keys(TRAVEL_CHECKLIST_GROUP_META) as TravelChecklistGroup[]).map((group) => {
                const meta = TRAVEL_CHECKLIST_GROUP_META[group];
                const items = selectedTrip.checklists.filter((c) => c.group === group);
                return (
                  <div
                    key={group}
                    className={cn('rounded-2xl border-2 border-[var(--ink)] p-3.5 space-y-2', `tone-${meta.tone}`)}
                  >
                    <p className="text-xs font-extrabold uppercase tracking-wide">{meta.label}</p>
                    {items.length === 0 ? (
                      <p className="text-[11px] text-[var(--text-secondary)]">Nothing added yet.</p>
                    ) : (
                      <ul className="space-y-1.5">
                        {items.map((item) => (
                          <li key={item.id} className="flex items-start justify-between gap-2 text-xs">
                            <button
                              onClick={() => void handleToggleChecklist(item.id)}
                              className="flex items-start gap-2 text-left cursor-pointer"
                            >
                              {item.done ? (
                                <CheckSquare className="w-4 h-4 shrink-0 text-[var(--primary)]" />
                              ) : (
                                <Square className="w-4 h-4 shrink-0 text-[var(--text-secondary)]" />
                              )}
                              <span className={cn(item.done && 'line-through opacity-60')}>
                                {item.text}
                              </span>
                            </button>
                            <button
                              onClick={() => void handleDeleteChecklist(item.id)}
                              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
                              aria-label="Delete checklist item"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
