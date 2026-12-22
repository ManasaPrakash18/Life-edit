import React from 'react';
import { apiRequest } from '../lib/apiClient';
import { useLifeEditStore } from '../stores/useLifeEditStore';
import { useLifeWorldStore } from '../stores/useLifeWorldStore';

/**
 * Mirrors Tasks, Goals, Habits, CalendarEvents, CoachingConfig, XP, Rewards,
 * Stickers, Coins, Virtual Companion & 2027 Yearbook Memories to MongoDB Atlas
 * so MacBook ↔ iPhone ↔ iPad stay in sync automatically.
 */
export function useCloudSync() {
  const hydratedRef = React.useRef(false);
  const timerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    let active = true;
    void apiRequest<{
      synced: boolean;
      payload: {
        lifeEdit?: Record<string, unknown>;
        world?: Record<string, unknown>;
      } | null;
    }>('/sync/state')
      .then((res) => {
        if (!active || !res.synced) return;
        hydratedRef.current = true;
        if (res.payload?.world) {
          useLifeWorldStore.getState().hydrateWorld(res.payload.world);
        }
        // Only pull core tasks/goals/habits if remote has content and local wasn't heavily customized
        if (res.payload?.lifeEdit) {
          const remote = res.payload.lifeEdit;
          const localCount = useLifeEditStore.getState().xpEvents.length;
          const remoteXp = Array.isArray(remote.xpEvents) ? remote.xpEvents.length : 0;
          if (remoteXp > localCount) {
            useLifeEditStore.setState(remote as Partial<ReturnType<typeof useLifeEditStore.getState>>);
          }
        }
      })
      .catch(() => {
        hydratedRef.current = false;
      });

    const pushDebounced = () => {
      if (!hydratedRef.current) return;
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        const le = useLifeEditStore.getState();
        const wr = useLifeWorldStore.getState();
        void apiRequest('/sync/state', {
          method: 'PUT',
          body: JSON.stringify({
            clientUpdatedAt: new Date().toISOString(),
            payload: {
              lifeEdit: {
                goals: le.goals,
                tasks: le.tasks,
                habits: le.habits,
                calendarEvents: le.calendarEvents,
                coachingConfig: le.coachingConfig,
                xpEvents: le.xpEvents,
                rewards: le.rewards,
                bucketItems: le.bucketItems,
                focusHistory: le.focusHistory,
              },
              world: {
                coins: wr.coins,
                lifetimeCoins: wr.lifetimeCoins,
                unlockedStickerIds: wr.unlockedStickerIds,
                shopRewards: wr.shopRewards,
                unlockedDecorIds: wr.unlockedDecorIds,
                memories: wr.memories,
                syncTasksToGoogle: wr.syncTasksToGoogle,
              },
            },
          }),
        }).catch(() => null);
      }, 2200);
    };

    const unsub1 = useLifeEditStore.subscribe(pushDebounced);
    const unsub2 = useLifeWorldStore.subscribe(pushDebounced);

    return () => {
      active = false;
      unsub1();
      unsub2();
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);
}
