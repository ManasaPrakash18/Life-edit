import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { DashboardPage } from './pages/DashboardPage';
import { TasksPage } from './pages/TasksPage';
import { CalendarPage } from './pages/CalendarPage';
import { HabitsPage } from './pages/HabitsPage';
import { FocusRoomPage } from './pages/FocusRoomPage';
import { AiCompanionPage } from './pages/AiCompanionPage';
import { GoalsPage } from './pages/GoalsPage';
import { JournalPage } from './pages/JournalPage';

const CareerPage = lazy(() => import('./pages/CareerPage').then((m) => ({ default: m.CareerPage })));
const LifeWorldPage = lazy(() =>
  import('./pages/LifeWorldPage').then((m) => ({ default: m.LifeWorldPage })),
);
const FinancePage = lazy(() => import('./pages/FinancePage').then((m) => ({ default: m.FinancePage })));
const BucketListPage = lazy(() => import('./pages/BucketListPage').then((m) => ({ default: m.BucketListPage })));
const TravelPage = lazy(() => import('./pages/TravelPage').then((m) => ({ default: m.TravelPage })));
const FitnessMovementPage = lazy(() =>
  import('./pages/FitnessMovementPage').then((m) => ({ default: m.FitnessMovementPage })),
);
const LivingPage = lazy(() => import('./pages/LivingPage').then((m) => ({ default: m.LivingPage })));
const ContentStudioPage = lazy(() =>
  import('./pages/ContentStudioPage').then((m) => ({ default: m.ContentStudioPage })),
);
const FunZonePage = lazy(() => import('./pages/FunZonePage').then((m) => ({ default: m.FunZonePage })));
const InsightsPage = lazy(() => import('./pages/InsightsPage').then((m) => ({ default: m.InsightsPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const AuthPage = lazy(() => import('./pages/AuthPage').then((m) => ({ default: m.AuthPage })));

function RouteFallback() {
  return (
    <div className="py-12 text-center text-xs font-semibold text-[var(--text-muted)]">
      Loading view…
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/auth"
          element={
            <Suspense fallback={<RouteFallback />}>
              <AuthPage />
            </Suspense>
          }
        />
        <Route element={<AppShell />}>
          <Route index element={<DashboardPage />} />
          <Route
            path="goals"
            element={
              <Suspense fallback={<RouteFallback />}>
                <GoalsPage />
              </Suspense>
            }
          />
          <Route
            path="world"
            element={
              <Suspense fallback={<RouteFallback />}>
                <LifeWorldPage />
              </Suspense>
            }
          />
          <Route
            path="career"
            element={
              <Suspense fallback={<RouteFallback />}>
                <CareerPage />
              </Suspense>
            }
          />
          <Route
            path="finance"
            element={
              <Suspense fallback={<RouteFallback />}>
                <FinancePage />
              </Suspense>
            }
          />
          <Route
            path="bucket"
            element={
              <Suspense fallback={<RouteFallback />}>
                <BucketListPage />
              </Suspense>
            }
          />
          <Route
            path="travel"
            element={
              <Suspense fallback={<RouteFallback />}>
                <TravelPage />
              </Suspense>
            }
          />
          <Route
            path="workouts"
            element={<Navigate to="/fitness" replace />}
          />
          <Route
            path="fitness"
            element={
              <Suspense fallback={<RouteFallback />}>
                <FitnessMovementPage />
              </Suspense>
            }
          />
          <Route
            path="living"
            element={
              <Suspense fallback={<RouteFallback />}>
                <LivingPage />
              </Suspense>
            }
          />
          <Route
            path="content"
            element={
              <Suspense fallback={<RouteFallback />}>
                <ContentStudioPage />
              </Suspense>
            }
          />
          <Route
            path="fun"
            element={
              <Suspense fallback={<RouteFallback />}>
                <FunZonePage />
              </Suspense>
            }
          />
          <Route
            path="tasks"
            element={
              <Suspense fallback={<RouteFallback />}>
                <TasksPage />
              </Suspense>
            }
          />
          <Route
            path="calendar"
            element={
              <Suspense fallback={<RouteFallback />}>
                <CalendarPage />
              </Suspense>
            }
          />
          <Route
            path="habits"
            element={
              <Suspense fallback={<RouteFallback />}>
                <HabitsPage />
              </Suspense>
            }
          />
          <Route
            path="focus"
            element={
              <Suspense fallback={<RouteFallback />}>
                <FocusRoomPage />
              </Suspense>
            }
          />
          <Route
            path="ai"
            element={
              <Suspense fallback={<RouteFallback />}>
                <AiCompanionPage />
              </Suspense>
            }
          />
          <Route
            path="journal"
            element={
              <Suspense fallback={<RouteFallback />}>
                <JournalPage />
              </Suspense>
            }
          />
          <Route
            path="insights"
            element={
              <Suspense fallback={<RouteFallback />}>
                <InsightsPage />
              </Suspense>
            }
          />
          <Route
            path="settings"
            element={
              <Suspense fallback={<RouteFallback />}>
                <SettingsPage />
              </Suspense>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
