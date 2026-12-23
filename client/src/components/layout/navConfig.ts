import React from 'react';
import {
  BarChart3,
  BookOpen,
  Briefcase,
  Calendar,
  CheckSquare,
  Compass,
  Flame,
  Headphones,
  HeartPulse,
  Home,
  KeyRound,
  Map,
  Plane,
  Settings,
  Sparkles,
  Smile,
  Target,
  Video,
  Wallet,
} from 'lucide-react';

export type NavTone = 'lavender' | 'pink' | 'peach' | 'mint' | 'sky' | 'cream';
export type NavGroup = 'core' | 'life_areas' | 'system';

export interface NavItem {
  to: string;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: NavTone;
  group: NavGroup;
  mobilePrimary?: boolean;
}

/**
 * Intentionally grouped so the desktop sidebar stays calm and ADHD-friendly:
 * 8 everyday core tabs visible by default, with Life Areas inside a collapsible drawer.
 */
export const NAV_ITEMS: NavItem[] = [
  // Core Daily (visible by default)
  { to: '/', label: 'Dashboard', shortLabel: 'Today', icon: Home, tone: 'lavender', group: 'core', mobilePrimary: true },
  { to: '/tasks', label: 'Tasks', shortLabel: 'Tasks', icon: CheckSquare, tone: 'sky', group: 'core', mobilePrimary: true },
  { to: '/calendar', label: 'Calendar', shortLabel: 'Calendar', icon: Calendar, tone: 'peach', group: 'core' },
  { to: '/focus', label: 'Focus Room', shortLabel: 'Focus', icon: Headphones, tone: 'sky', group: 'core', mobilePrimary: true },
  { to: '/habits', label: 'Habits', shortLabel: 'Habits', icon: Flame, tone: 'pink', group: 'core' },
  { to: '/goals', label: 'Goals', shortLabel: 'Goals', icon: Target, tone: 'cream', group: 'core' },
  { to: '/ai', label: 'AI Companion', shortLabel: 'AI', icon: Sparkles, tone: 'lavender', group: 'core', mobilePrimary: true },
  { to: '/journal', label: 'Journal', shortLabel: 'Journal', icon: BookOpen, tone: 'pink', group: 'core' },

  // Life Areas (collapsible drawer — separate Fitness & Fun preserved!)
  { to: '/world', label: 'Achievements', shortLabel: 'Awards', icon: Map, tone: 'mint', group: 'life_areas' },
  { to: '/career', label: 'Career OS', shortLabel: 'Career', icon: Briefcase, tone: 'lavender', group: 'life_areas' },
  { to: '/finance', label: 'Finance', shortLabel: 'Finance', icon: Wallet, tone: 'sky', group: 'life_areas' },
  { to: '/bucket', label: 'Bucket List', shortLabel: 'Bucket', icon: Compass, tone: 'peach', group: 'life_areas' },
  { to: '/travel', label: 'Travel', shortLabel: 'Travel', icon: Plane, tone: 'sky', group: 'life_areas' },
  { to: '/fitness', label: 'Fitness', shortLabel: 'Fitness', icon: HeartPulse, tone: 'mint', group: 'life_areas' },
  { to: '/living', label: 'Living', shortLabel: 'Living', icon: KeyRound, tone: 'cream', group: 'life_areas' },
  { to: '/content', label: 'Content Studio', shortLabel: 'Content', icon: Video, tone: 'peach', group: 'life_areas' },
  { to: '/fun', label: 'Fun', shortLabel: 'Fun', icon: Smile, tone: 'pink', group: 'life_areas' },
  { to: '/insights', label: 'Insights', shortLabel: 'Insights', icon: BarChart3, tone: 'cream', group: 'life_areas' },

  // System (footer icon on desktop, grouped in More drawer on mobile)
  { to: '/settings', label: 'Settings', shortLabel: 'Settings', icon: Settings, tone: 'cream', group: 'system' },
];
