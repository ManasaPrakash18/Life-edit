import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { playUnlockPop } from '../lib/uiSounds';

export interface WorldSticker {
  id: string;
  title: string;
  description: string;
  tone: 'lavender' | 'pink' | 'peach' | 'mint' | 'sky' | 'cream';
  symbol: 'sprout' | 'star' | 'coffee' | 'heart' | 'compass' | 'book' | 'spark' | 'sun';
  category: 'growth' | 'rest' | 'career' | 'boundary' | 'joy' | 'milestone';
}

export const ALL_2027_STICKERS: WorldSticker[] = [
  { id: 'stk-first-open', title: 'New Chapter', description: 'Stepped into your 2027 Life Edit world.', tone: 'cream', symbol: 'sun', category: 'milestone' },
  { id: 'stk-morning-start', title: 'Soft Morning', description: 'Completed a 60-second Morning Start check-in.', tone: 'peach', symbol: 'coffee', category: 'growth' },
  { id: 'stk-just-start', title: 'Friction Breaker', description: 'Used the 5-minute Can’t Start launcher.', tone: 'lavender', symbol: 'spark', category: 'growth' },
  { id: 'stk-dsa-1', title: 'Pattern Explorer', description: 'Logged an honest DSA reflection.', tone: 'sky', symbol: 'star', category: 'career' },
  { id: 'stk-rest-day', title: 'Rest Protected', description: 'Honored a rest day or gentle pause without guilt.', tone: 'mint', symbol: 'heart', category: 'rest' },
  { id: 'stk-boundary', title: 'Quiet Boundary', description: 'Protected your peace or said no kindly.', tone: 'pink', symbol: 'heart', category: 'boundary' },
  { id: 'stk-reading', title: 'Page Turner', description: 'Made time for a book or learning note.', tone: 'cream', symbol: 'book', category: 'growth' },
  { id: 'stk-adventure', title: 'Passport Dream', description: 'Saved or planned a 2027 experience.', tone: 'sky', symbol: 'compass', category: 'joy' },
  { id: 'stk-reward', title: 'Self-Treat Earned', description: 'Redeemed a real-life reward from your shop.', tone: 'peach', symbol: 'coffee', category: 'joy' },
  { id: 'stk-companion', title: 'Cozy Bloom', description: 'Watched your calm companion sprout new leaves.', tone: 'mint', symbol: 'sprout', category: 'growth' },
];

export interface ExperienceReward {
  id: string;
  title: string;
  description: string;
  costCoins: number;
  tone: 'lavender' | 'pink' | 'peach' | 'mint' | 'sky' | 'cream';
  redeemedCount: number;
}

export const INITIAL_SHOP_REWARDS: ExperienceReward[] = [
  { id: 'rw-cafe', title: 'Solo Café Date', description: 'Coffee, pastry & zero guilt for an hour.', costCoins: 60, tone: 'peach', redeemedCount: 0 },
  { id: 'rw-book', title: 'Buy a New Book', description: 'Pick one paperback you have been eyeing.', costCoins: 90, tone: 'cream', redeemedCount: 0 },
  { id: 'rw-movie', title: 'Cozy Movie Night', description: 'Favourite film, snacks & phone away.', costCoins: 50, tone: 'pink', redeemedCount: 0 },
  { id: 'rw-crochet', title: 'New Crochet Yarn', description: 'Fresh colours for your next project.', costCoins: 80, tone: 'lavender', redeemedCount: 0 },
  { id: 'rw-daytrip', title: 'Local Day Trip', description: 'Unplug somewhere sunny for a day.', costCoins: 180, tone: 'sky', redeemedCount: 0 },
  { id: 'rw-shopping', title: 'Little Shopping Treat', description: 'Something practical or joyful just for you.', costCoins: 140, tone: 'mint', redeemedCount: 0 },
];

export type YearbookCategory =
  | 'skill'
  | 'project'
  | 'experience'
  | 'money'
  | 'boundary'
  | 'new_try'
  | 'happy_memory';

export interface YearbookMemory {
  id: string;
  title: string;
  date: string;
  category: YearbookCategory;
  note: string;
  isStarred?: boolean;
}

export interface CompanionDecor {
  id: string;
  label: string;
  unlockCoins: number;
}

export const COMPANION_DECORS: CompanionDecor[] = [
  { id: 'dec-mug', label: 'Warm Ceramic Mug', unlockCoins: 20 },
  { id: 'dec-lamp', label: 'Soft Desk Lamp', unlockCoins: 60 },
  { id: 'dec-books', label: 'Mini Book Stack', unlockCoins: 110 },
  { id: 'dec-fairy', label: 'Cozy Fairy Lights', unlockCoins: 170 },
  { id: 'dec-window', label: 'Sunlit Garden Window', unlockCoins: 240 },
];

export interface SavedJournalSnapshot {
  id: string;
  kind: 'daily' | 'weekly' | 'monthly';
  dateKey: string;
  mood?: string;
  summary: string;
  aiConsented: boolean;
  createdAt: string;
}

interface LifeWorldState {
  coins: number;
  lifetimeCoins: number;
  unlockedStickerIds: string[];
  shopRewards: ExperienceReward[];
  unlockedDecorIds: string[];
  memories: YearbookMemory[];
  journalArchive: SavedJournalSnapshot[];
  syncTasksToGoogle: boolean;
  addCoins: (amount: number) => void;
  unlockSticker: (id: string) => void;
  redeemReward: (id: string) => boolean;
  addCustomReward: (title: string, description: string, costCoins: number) => void;
  toggleDecor: (id: string) => void;
  addMemory: (memory: Omit<YearbookMemory, 'id'>) => void;
  deleteMemory: (id: string) => void;
  saveJournalSnapshot: (entry: Omit<SavedJournalSnapshot, 'id' | 'createdAt'>) => void;
  setSyncTasksToGoogle: (val: boolean) => void;
  hydrateWorld: (partial: Partial<LifeWorldState>) => void;
}

export const useLifeWorldStore = create<LifeWorldState>()(
  persist(
    (set, get) => ({
      coins: 0,
      lifetimeCoins: 0,
      unlockedStickerIds: ['stk-first-open'],
      shopRewards: INITIAL_SHOP_REWARDS,
      unlockedDecorIds: [],
      memories: [],
      journalArchive: [],
      syncTasksToGoogle: false,

      addCoins: (amount) => {
        if (amount <= 0) return;
        set((s) => ({
          coins: s.coins + amount,
          lifetimeCoins: s.lifetimeCoins + amount,
        }));
      },

      unlockSticker: (id) => {
        const exists = get().unlockedStickerIds.includes(id);
        if (exists) return;
        playUnlockPop();
        set((s) => ({
          unlockedStickerIds: [...s.unlockedStickerIds, id],
          coins: s.coins + 15,
          lifetimeCoins: s.lifetimeCoins + 15,
        }));
      },

      redeemReward: (id) => {
        const rw = get().shopRewards.find((r) => r.id === id);
        if (!rw || get().coins < rw.costCoins) return false;
        playUnlockPop();
        set((s) => ({
          coins: s.coins - rw.costCoins,
          shopRewards: s.shopRewards.map((r) =>
            r.id === id ? { ...r, redeemedCount: r.redeemedCount + 1 } : r,
          ),
          unlockedStickerIds: s.unlockedStickerIds.includes('stk-reward')
            ? s.unlockedStickerIds
            : [...s.unlockedStickerIds, 'stk-reward'],
        }));
        return true;
      },

      addCustomReward: (title, description, costCoins) => {
        set((s) => ({
          shopRewards: [
            ...s.shopRewards,
            {
              id: `rw-${Date.now()}`,
              title: title.trim(),
              description: description.trim() || 'A real-life treat earned with care.',
              costCoins: Math.max(10, Math.round(costCoins)),
              tone: 'peach',
              redeemedCount: 0,
            },
          ],
        }));
      },

      toggleDecor: (id) => {
        set((s) => ({
          unlockedDecorIds: s.unlockedDecorIds.includes(id)
            ? s.unlockedDecorIds.filter((x) => x !== id)
            : [...s.unlockedDecorIds, id],
        }));
      },

      addMemory: (memory) => {
        playUnlockPop();
        set((s) => ({
          memories: [{ id: `mem-${Date.now()}`, ...memory }, ...s.memories],
          coins: s.coins + 10,
          lifetimeCoins: s.lifetimeCoins + 10,
        }));
      },

      deleteMemory: (id) => {
        set((s) => ({ memories: s.memories.filter((m) => m.id !== id) }));
      },

      saveJournalSnapshot: (entry) => {
        playUnlockPop();
        set((s) => ({
          journalArchive: [
            { id: `jr-${Date.now()}`, ...entry, createdAt: new Date().toISOString() },
            ...s.journalArchive,
          ],
        }));
      },

      setSyncTasksToGoogle: (val) => set({ syncTasksToGoogle: val }),

      hydrateWorld: (partial) => set((s) => ({ ...s, ...partial })),
    }),
    { name: 'life-edit-world-v1' },
  ),
);
