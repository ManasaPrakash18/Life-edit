import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { BRAND } from '@life-edit/shared';
import { AccountAuthCard } from '../components/settings/AccountAuthCard';
import { HeroEditorialSticker } from '../components/ui/EditorialIllustrations';

/**
 * Dedicated optional Sign In / Create Account page for future multi-tenant use.
 * Single-user personal mode does NOT require visiting this page.
 */
export function AuthPage() {
  return (
    <div className="min-h-dvh flex items-center justify-center p-4 bg-[var(--bg-canvas)]">
      <div className="w-full max-w-lg space-y-5">
        <div className="text-center space-y-2">
          <HeroEditorialSticker className="w-28 h-24 mx-auto animate-float-slow" />
          <h1 className="text-3xl font-extrabold text-[var(--text-primary)]">{BRAND.name}</h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Optional multi-user account sign-in · Single-user mode requires no login.
          </p>
        </div>

        <AccountAuthCard />

        <div className="text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--primary)] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Life Edit (No Login Needed)
          </Link>
        </div>
      </div>
    </div>
  );
}
