import React from 'react';
import { Car, CheckCircle2, Circle, Home, Plus, ShieldAlert, Sparkles } from 'lucide-react';
import { Badge, Button, Card, SectionHeader } from '../components/ui';
import { cn, createId } from '../lib/utils';

interface ChecklistEntry {
  id: string;
  label: string;
  group: 'daily' | 'responsibility' | 'skills';
  checked: boolean;
  optionalNote?: string;
}

const INITIAL_LIVING_ITEMS: ChecklistEntry[] = [
  // Daily Living
  { id: 'dl-1', group: 'daily', label: 'Wake up on a steady rhythm', checked: false },
  { id: 'dl-2', group: 'daily', label: 'Make the bed', checked: false },
  { id: 'dl-3', group: 'daily', label: 'Maintain personal hygiene', checked: false },
  { id: 'dl-4', group: 'daily', label: 'Keep room clean & tidy', checked: false },
  { id: 'dl-5', group: 'daily', label: 'Organise belongings', checked: false },
  { id: 'dl-6', group: 'daily', label: 'Keep up with laundry', checked: false },
  { id: 'dl-7', group: 'daily', label: 'Maintain regular eating times', checked: false },
  { id: 'dl-8', group: 'daily', label: 'Keep essential supplies stocked', checked: false },
  // Personal Responsibility
  { id: 'pr-1', group: 'responsibility', label: 'Manage monthly expenses', checked: false },
  { id: 'pr-2', group: 'responsibility', label: 'Track appointments', checked: false },
  { id: 'pr-3', group: 'responsibility', label: 'Plan transportation & commute', checked: false },
  { id: 'pr-4', group: 'responsibility', label: 'Organise important documents', checked: false },
  { id: 'pr-5', group: 'responsibility', label: 'Keep emergency contacts updated', checked: false },
  { id: 'pr-6', group: 'responsibility', label: 'Handle basic errands independently', checked: false },
  { id: 'pr-7', group: 'responsibility', label: 'Maintain personal safety habits', checked: false },
  // Independent Skills (incl. optional future cooking/grocery — never in daily tasks)
  { id: 'is-1', group: 'skills', label: 'Cleaning & room upkeep', checked: false },
  { id: 'is-2', group: 'skills', label: 'Laundry care', checked: false },
  { id: 'is-3', group: 'skills', label: 'Budget management', checked: false },
  { id: 'is-4', group: 'skills', label: 'Time management', checked: false },
  { id: 'is-5', group: 'skills', label: 'Practical problem-solving', checked: false },
  { id: 'is-6', group: 'skills', label: 'Basic household maintenance', checked: false },
  { id: 'is-7', group: 'skills', label: 'Basic cooking (future skill — optional while in PG)', checked: false, optionalNote: 'Optional for later' },
  { id: 'is-8', group: 'skills', label: 'Simple grocery shopping (future skill — optional while in PG)', checked: false, optionalNote: 'Optional for later' },
];

const GROUP_META = {
  daily: { title: 'Daily Living', tone: 'cream' as const, desc: 'Steady PG habits for a peaceful room.' },
  responsibility: { title: 'Personal Responsibility', tone: 'sky' as const, desc: 'Documents, errands, safety & appointments.' },
  skills: { title: 'Independent Skills', tone: 'peach' as const, desc: 'Build confidence gradually — optional skills stay tucked here.' },
};

const STORAGE_KEY = 'life-edit-living-v1';

export function LivingPage() {
  const [items, setItems] = React.useState<ChecklistEntry[]>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      return saved ? (JSON.parse(saved) as ChecklistEntry[]) : INITIAL_LIVING_ITEMS;
    } catch {
      return INITIAL_LIVING_ITEMS;
    }
  });
  const [newLabel, setNewLabel] = React.useState('');
  const [newGroup, setNewGroup] = React.useState<'daily' | 'responsibility' | 'skills'>('daily');

  // Bengaluru 1RK/1BHK Conservative Readiness Gate
  const [hasSteadyIncome, setHasSteadyIncome] = React.useState(false);
  const [hasEmergencyFund, setHasEmergencyFund] = React.useState(false);
  const [rentFitsBudget, setRentFitsBudget] = React.useState(false);

  const readyToMove = hasSteadyIncome && hasEmergencyFund && rentFitsBudget;

  React.useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items]);

  const toggleItem = (id: string) => {
    setItems((prev) => prev.map((x) => (x.id === id ? { ...x, checked: !x.checked } : x)));
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim()) return;
    setItems((prev) => [
      ...prev,
      { id: createId('lv'), group: newGroup, label: newLabel.trim(), checked: false },
    ]);
    setNewLabel('');
  };

  const pgDate = new Date('2026-12-30T00:00:00+05:30').getTime();
  const daysUntilPg = Math.max(0, Math.ceil((pgDate - Date.now()) / (1000 * 60 * 60 * 24)));

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Phase 4 · Self-Sufficiency"
        title="Independent Living"
        description="Settle smoothly into PG life and build real-world confidence step by step — everything starts honestly unchecked."
      />

      {/* PG Move-In Milestone Banner */}
      <Card className="tone-mint border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5">
        <div className="flex items-start gap-3">
          <Home className="w-6 h-6 shrink-0 mt-0.5" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-extrabold">PG Move-In · December 30, 2026</h2>
              <Badge tone="cream">
                {daysUntilPg > 0 ? `${daysUntilPg} days away` : 'Move-in day / settled'}
              </Badge>
            </div>
            <p className="text-xs opacity-85 mt-1">
              Meals are provided by your PG right now, so cooking &amp; groceries stay tucked away
              as optional future skills instead of cluttering daily tasks.
            </p>
          </div>
        </div>
      </Card>

      {/* 3 Colour-Blocked Checklists */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {(['daily', 'responsibility', 'skills'] as const).map((groupKey) => {
          const meta = GROUP_META[groupKey];
          const groupItems = items.filter((x) => x.group === groupKey);
          const done = groupItems.filter((x) => x.checked).length;
          return (
            <Card key={groupKey} className={cn('space-y-3 border-2', `tone-${meta.tone}`)}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-extrabold">{meta.title}</h3>
                  <p className="text-[11px] opacity-80">{meta.desc}</p>
                </div>
                <Badge tone="neutral" className="tabular-nums">
                  {done}/{groupItems.length}
                </Badge>
              </div>
              <div className="space-y-2">
                {groupItems.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => toggleItem(item.id)}
                    className={cn(
                      'w-full flex items-start gap-2.5 rounded-xl border border-[var(--ink)] px-3 py-2 text-left text-xs font-semibold cursor-pointer transition',
                      item.checked
                        ? 'bg-[var(--bg-surface)]/95 line-through opacity-75'
                        : 'bg-[var(--bg-surface)]/70 hover:bg-[var(--bg-surface)]',
                    )}
                  >
                    {item.checked ? (
                      <CheckCircle2 className="w-4 h-4 text-[var(--mint-solid)] shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-4 h-4 text-[var(--text-muted)] shrink-0 mt-0.5" />
                    )}
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            </Card>
          );
        })}
      </div>

      {/* Add Custom Checklist Item */}
      <Card className="tone-sky border-2">
        <form onSubmit={handleAdd} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="Add an independent living item..."
            className="flex-1 h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs font-medium"
          />
          <select
            value={newGroup}
            onChange={(e) => setNewGroup(e.target.value as 'daily' | 'responsibility' | 'skills')}
            className="h-10 px-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--bg-surface)] text-xs font-bold"
          >
            <option value="daily">Daily Living</option>
            <option value="responsibility">Responsibility</option>
            <option value="skills">Independent Skills</option>
          </select>
          <Button type="submit" size="sm" disabled={!newLabel.trim()}>
            <Plus className="w-4 h-4" /> Add
          </Button>
        </form>
      </Card>

      {/* Bengaluru 1RK/1BHK Readiness Evaluator + 3-Year Car Horizon */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className={cn('space-y-3 border-2', readyToMove ? 'tone-mint' : 'tone-lavender')}>
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5" />
            <h2 className="text-base font-extrabold">Bengaluru 1RK / 1BHK Readiness Check</h2>
          </div>
          <p className="text-xs opacity-85">
            Never rush moving into solo accommodation before all three boxes are genuinely true.
          </p>
          <div className="space-y-2 text-xs font-semibold">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={hasSteadyIncome} onChange={(e) => setHasSteadyIncome(e.target.checked)} className="accent-[var(--primary)] w-4 h-4" />
              Confirmed steady monthly income
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={hasEmergencyFund} onChange={(e) => setHasEmergencyFund(e.target.checked)} className="accent-[var(--primary)] w-4 h-4" />
              Emergency savings fund established
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={rentFitsBudget} onChange={(e) => setRentFitsBudget(e.target.checked)} className="accent-[var(--primary)] w-4 h-4" />
              Rent + deposit + bills fit comfortably in budget
            </label>
          </div>
          <Badge tone={readyToMove ? 'mint' : 'peach'}>
            {readyToMove
              ? 'Financially ready to evaluate solo options'
              : 'Stay in PG for now — revisit in Q4 2027'}
          </Badge>
        </Card>

        <Card className="tone-cream border-2 space-y-2 flex flex-col justify-center">
          <div className="flex items-center gap-2">
            <Car className="w-5 h-5" />
            <h2 className="text-base font-extrabold">Longer-Term Note: Buying a Car</h2>
          </div>
          <p className="text-xs opacity-85 leading-relaxed">
            Intentionally parked as a <strong>~3-year horizon goal</strong> — not a 2027 priority.
            Focus this year on career, health, savings &amp; experiences.
          </p>
          <div className="pt-1">
            <Badge tone="neutral">
              <Sparkles className="w-3 h-3" /> Horizon: ~2029–2030
            </Badge>
          </div>
        </Card>
      </div>
    </div>
  );
}
