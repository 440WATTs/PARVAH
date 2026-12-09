import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useApp } from './store/app';
import { usePrefs, useUi } from './store/prefs';
import { AppShell, HOME } from './components/layout/AppShell';
import { LoadingState } from './components/ui';
import { ConfirmHost, ToastHost } from './components/ui/Dialog';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import type { Role } from './types';

const Welcome = lazy(() => import('./pages/auth/Welcome'));
const Verify = lazy(() => import('./pages/auth/Verify'));
const RoleSelect = lazy(() => import('./pages/auth/RoleSelect'));
const Onboarding = lazy(() => import('./pages/onboarding/Onboarding'));
const FamilySetup = lazy(() => import('./pages/family/FamilySetup'));
const VolunteerSetup = lazy(() => import('./pages/volunteer/VolunteerSetup'));
const SeniorHome = lazy(() => import('./pages/senior/Home'));
const Medicines = lazy(() => import('./pages/senior/Medicines'));
const Appointments = lazy(() => import('./pages/senior/Appointments'));
const HealthDiary = lazy(() => import('./pages/senior/HealthDiary'));
const Circle = lazy(() => import('./pages/senior/Circle'));
const Doctors = lazy(() => import('./pages/senior/Doctors'));
const More = lazy(() => import('./pages/senior/More'));
const Profile = lazy(() => import('./pages/senior/Profile'));
const FamilyOverview = lazy(() => import('./pages/family/Overview'));
const FamilySafety = lazy(() => import('./pages/family/Safety'));
const FamilyHealth = lazy(() => import('./pages/family/Health'));
const FamilyCircle = lazy(() => import('./pages/family/CareCircle'));
const FamilyReports = lazy(() => import('./pages/family/Reports'));
const VolunteerHome = lazy(() => import('./pages/volunteer/Home'));
const VisitRequests = lazy(() => import('./pages/volunteer/Requests'));
const MyVisits = lazy(() => import('./pages/volunteer/Visits'));
const VisitDetail = lazy(() => import('./pages/volunteer/VisitDetail'));
const VolunteerProfile = lazy(() => import('./pages/volunteer/Profile'));
const Schemes = lazy(() => import('./pages/shared/Schemes'));
const Voice = lazy(() => import('./pages/shared/Voice'));
const Help = lazy(() => import('./pages/shared/Help'));
const Settings = lazy(() => import('./pages/shared/Settings'));

/** Apply display preferences to <html> so CSS tokens respond everywhere. */
function usePrefsOnDocument() {
  const p = usePrefs();
  useEffect(() => {
    const h = document.documentElement;
    h.lang = p.language;
    h.dataset.text = p.textSize;
    h.dataset.contrast = p.contrast;
    h.dataset.motion = p.motion;
    h.dataset.spacing = p.spacing;
    h.dataset.focus = p.focus;
  }, [p.language, p.textSize, p.contrast, p.motion, p.spacing, p.focus]);
}

function useRuntime() {
  const setNetwork = useUi((s) => s.setNetwork);
  useEffect(() => {
    const on = () => {
      setNetwork(true);
      void useApp.getState().flushQueue();
    };
    const off = () => setNetwork(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    const id = setInterval(() => useApp.getState().tick(), 10_000);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
      clearInterval(id);
    };
  }, [setNetwork]);
}

function useHydrated() {
  const [ok, setOk] = useState(() => useApp.persist.hasHydrated());
  useEffect(() => {
    const unsub = useApp.persist.onFinishHydration(() => {
      setOk(true);
      useApp.getState().tick();
      void useApp.getState().flushQueue();
    });
    if (useApp.persist.hasHydrated()) setOk(true);
    return unsub;
  }, []);
  return ok;
}

function RequireSession({ children }: { children: ReactNode }) {
  const session = useApp((s) => s.session);
  return session ? <>{children}</> : <Navigate to="/welcome" replace />;
}

/** Opens a role's workspace only if this person holds that role. */
function RoleGate({ role, children }: { role: Role; children: ReactNode }) {
  const roles = useApp((s) => s.roles);
  const active = useApp((s) => s.activeRole);
  const setActive = useApp((s) => s.setActiveRole);
  const allowed = roles.includes(role);
  useEffect(() => {
    if (allowed && active !== role) setActive(role);
  }, [allowed, active, role, setActive]);
  return allowed ? <>{children}</> : <Navigate to="/roles" replace />;
}

function RequireRole({ children }: { children: ReactNode }) {
  const active = useApp((s) => s.activeRole);
  return active ? <>{children}</> : <Navigate to="/roles" replace />;
}

function Root() {
  const session = useApp((s) => s.session);
  const active = useApp((s) => s.activeRole);
  if (!session) return <Navigate to="/welcome" replace />;
  return <Navigate to={active ? HOME[active] : '/roles'} replace />;
}

export default function App() {
  usePrefsOnDocument();
  useRuntime();
  const hydrated = useHydrated();
  if (!hydrated) return <LoadingState />;
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <ErrorBoundary>
        <Suspense fallback={<LoadingState />}>
          <Routes>
            <Route path="/" element={<Root />} />
            <Route path="/welcome" element={<Welcome />} />
            <Route path="/verify" element={<Verify />} />
            <Route path="/roles" element={<RequireSession><RoleSelect /></RequireSession>} />
            <Route path="/onboarding/:step" element={<RequireSession><RoleGate role="senior"><Onboarding /></RoleGate></RequireSession>} />
            <Route path="/setup/family" element={<RequireSession><RoleGate role="family"><FamilySetup /></RoleGate></RequireSession>} />
            <Route path="/setup/volunteer" element={<RequireSession><RoleGate role="volunteer"><VolunteerSetup /></RoleGate></RequireSession>} />
            <Route element={<RequireSession><RequireRole><AppShell /></RequireRole></RequireSession>}>
              <Route path="/senior" element={<RoleGate role="senior"><SeniorHome /></RoleGate>} />
              <Route path="/senior/medicines" element={<RoleGate role="senior"><Medicines /></RoleGate>} />
              <Route path="/senior/appointments" element={<RoleGate role="senior"><Appointments /></RoleGate>} />
              <Route path="/senior/health" element={<RoleGate role="senior"><HealthDiary /></RoleGate>} />
              <Route path="/senior/circle" element={<RoleGate role="senior"><Circle /></RoleGate>} />
              <Route path="/senior/doctors" element={<RoleGate role="senior"><Doctors /></RoleGate>} />
              <Route path="/senior/more" element={<RoleGate role="senior"><More /></RoleGate>} />
              <Route path="/senior/profile" element={<RoleGate role="senior"><Profile /></RoleGate>} />
              <Route path="/family" element={<RoleGate role="family"><FamilyOverview /></RoleGate>} />
              <Route path="/family/safety" element={<RoleGate role="family"><FamilySafety /></RoleGate>} />
              <Route path="/family/health" element={<RoleGate role="family"><FamilyHealth /></RoleGate>} />
              <Route path="/family/circle" element={<RoleGate role="family"><FamilyCircle /></RoleGate>} />
              <Route path="/family/reports" element={<RoleGate role="family"><FamilyReports /></RoleGate>} />
              <Route path="/volunteer" element={<RoleGate role="volunteer"><VolunteerHome /></RoleGate>} />
              <Route path="/volunteer/requests" element={<RoleGate role="volunteer"><VisitRequests /></RoleGate>} />
              <Route path="/volunteer/visits" element={<RoleGate role="volunteer"><MyVisits /></RoleGate>} />
              <Route path="/volunteer/visits/:id" element={<RoleGate role="volunteer"><VisitDetail /></RoleGate>} />
              <Route path="/volunteer/profile" element={<RoleGate role="volunteer"><VolunteerProfile /></RoleGate>} />
              <Route path="/schemes" element={<Schemes />} />
              <Route path="/voice" element={<Voice />} />
              <Route path="/help" element={<Help />} />
              <Route path="/settings" element={<Settings />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
      <ToastHost />
      <ConfirmHost />
    </BrowserRouter>
  );
}
