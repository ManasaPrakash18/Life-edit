import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { DashboardPage } from './pages/DashboardPage';

const GoalsPage = lazy(() => import('./pages/GoalsPage').then((m) => ({ default: m.GoalsPage })));
const CareerPage = lazy(() => import('./pages/CareerPage').then((m) => ({ default: m.CareerPage })));
const LifeWorldPage = lazy(() =>
  import('./pages/LifeWorldPage').then((m) => ({ default: m.LifeWorldPage })),
);
const FinancePage = lazy(() => import('./pages/FinancePage').then((m) => ({ default: m.FinancePage })));
const BucketListPage = lazy(() => import('./pages/BucketListPage').then((m) => ({ default: m.BucketListPage })));
const FitnessMovementPage = lazy(() =>
  import('./pages/FitnessMovementPage').then((m) => ({ default: m.FitnessMovementPage })),
);
const LivingPage = lazy(() => import('./pages/LivingPage').then((m) => ({ default: m.LivingPage })));
const ContentStudioPage = lazy(() =>
  import('./pages/ContentStudioPage').then((m) => ({ default: m.ContentStudioPage })),
);
const FunZonePage = lazy(() => import('./pages/FunZonePage').then((m) => ({ default: m.FunZonePage })));
const TasksPage = lazy(() => import('./pages/TasksPage').then((m) => ({ default: m.TasksPage })));
const CalendarPage = lazy(() => import('./pages/CalendarPage').then((m) => ({ default: m.CalendarPage })));
const HabitsPage = lazy(() => import('./pages/HabitsPage').then((m) => ({ default: m.HabitsPage })));
const FocusRoomPage = lazy(() => import('./pages/FocusRoomPage').then((m) => ({ default: m.FocusRoomPage })));
const AiCompanionPage = lazy(() => import('./pages/AiCompanionPage').then((m) => ({ default: m.AiCompanionPage })));
const JournalPage = lazy(() => import('./pages/JournalPage').then((m) => ({ default: m.JournalPage })));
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
