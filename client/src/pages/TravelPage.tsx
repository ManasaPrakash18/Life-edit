import { TravelPlannerPanel } from '../components/bucket/TravelPlannerPanel';
import { SectionHeader } from '../components/ui';

export function TravelPage() {
  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="2027 Adventures"
        title="Travel"
        description="Plan your 2027 trips, budgets, itineraries, and packing checklists"
      />
      <TravelPlannerPanel />
    </div>
  );
}
