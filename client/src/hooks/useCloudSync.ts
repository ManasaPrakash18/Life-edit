import React from 'react';
import { apiRequest } from '../lib/apiClient';
import { useLifeEditStore } from '../stores/useLifeEditStore';
import { useLifeWorldStore } from '../stores/useLifeWorldStore';

const LOCAL_TS_KEY = 'life-edit-local-updated-at';

/**
 * Mirrors Tasks, Goals, Habits, CalendarEvents, CoachingConfig, XP, Rewards,
 * Stickers, Coins, Virtual Companion & 2027 Yearbook Memories to MongoDB Atlas
 * so MacBook ↔ iPhone ↔ iPad stay in sync automatically without losing rapid ticks.
 */
export function useCloudSync() {
  const hydratedRef = React.useRef(false);
  const timerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    let active = true;
    void apiRequest<{
      synced: boolean;
      clientUpdatedAt?: string | null;
      payload: {
        lifeEdit?: Record<string, unknown>;
        world?: Record<string, unknown>;
      } | null;
    }>('/sync/state')
      .then((res) => {
        if (!active || !res.synced) return;
        hydratedRef.current = true;

        const localTs = window.localStorage.getItem(LOCAL_TS_KEY) ?? '';
        const remoteTs = res.clientUpdatedAt ?? '';
        const shouldPullRemote = !localTs || (remoteTs && remoteTs >= localTs);

        if (shouldPullRemote) {
          if (res.payload?.world) {
            useLifeWorldStore.getState().hydrateWorld(res.payload.world);
          }
          if (res.payload?.lifeEdit) {
            useLifeEditStore.setState(
              res.payload.lifeEdit as Partial<ReturnType<typeof useLifeEditStore.getState>>,
            );
          }
        }
      })
      .catch(() => {
        hydratedRef.current = false;
      });

    const pushDebounced = () => {
      const nowIso = new Date().toISOString();
      try {
        window.localStorage.setItem(LOCAL_TS_KEY, nowIso);
      } catch {
        // ignore
      }
      if (!hydratedRef.current) return;
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        const le = useLifeEditStore.getState();
        const wr = useLifeWorldStore.getState();
        void apiRequest('/sync/state', {
          method: 'PUT',
          body: JSON.stringify({
            clientUpdatedAt: nowIso,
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
                journalArchive: wr.journalArchive,
                syncTasksToGoogle: wr.syncTasksToGoogle,
              },
            },
          }),
        }).catch(() => null);
      }, 400);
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
