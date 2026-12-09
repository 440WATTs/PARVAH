import { useEffect } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import {
  Bell, CalendarClock, ClipboardList, CloudUpload, Ellipsis, FileText, Footprints, HeartPulse, House, LayoutDashboard, LifeBuoy,
  LogOut, Pill, Settings, ShieldCheck, UserPlus, UserRound, Users, Volume2, VolumeX, Wifi, WifiOff, type LucideIcon,
} from 'lucide-react';
import { useApp } from '../../store/app';
import { pendingRecords } from '../../store/selectors';
import { usePrefs } from '../../store/prefs';
import { useLang, useNow, useOnline, useSpeechState } from '../../lib/hooks';
import { fmtRelative } from '../../lib/time';
import { speech } from '../../services/speech';
import { cx, IconButton, Logo } from '../ui';
import { LanguageSelector, Menu, MenuItem } from './Menu';
import type { AppNotification, Role } from '../../types';

interface NavItem { key: string; to: string; icon: LucideIcon; mobile?: boolean; end?: boolean }

export const NAV: Record<Role, NavItem[]> = {
  senior: [
    { key: 'home', to: '/senior', icon: House, mobile: true, end: true },
    { key: 'health', to: '/senior/health', icon: HeartPulse, mobile: true },
    { key: 'medicines', to: '/senior/medicines', icon: Pill, mobile: true },
    { key: 'appointments', to: '/senior/appointments', icon: CalendarClock },
    { key: 'circle', to: '/senior/circle', icon: Users, mobile: true },
    { key: 'more', to: '/senior/more', icon: Ellipsis, mobile: true },
  ],
  family: [
    { key: 'overview', to: '/family', icon: LayoutDashboard, mobile: true, end: true },
    { key: 'safety', to: '/family/safety', icon: ShieldCheck, mobile: true },
    { key: 'health', to: '/family/health', icon: HeartPulse, mobile: true },
    { key: 'careCircle', to: '/family/circle', icon: Users, mobile: true },
    { key: 'reports', to: '/family/reports', icon: FileText, mobile: true },
    { key: 'settings', to: '/settings', icon: Settings },
  ],
  volunteer: [
    { key: 'home', to: '/volunteer', icon: House, mobile: true, end: true },
    { key: 'visitRequests', to: '/volunteer/requests', icon: ClipboardList, mobile: true },
    { key: 'myVisits', to: '/volunteer/visits', icon: Footprints, mobile: true },
    { key: 'profile', to: '/volunteer/profile', icon: UserRound, mobile: true },
    { key: 'help', to: '/help', icon: LifeBuoy, mobile: true },
  ],
};

export const HOME: Record<Role, string> = { senior: '/senior', family: '/family', volunteer: '/volunteer' };

function readPage(lang: ReturnType<typeof useLang>, rate: number) {
  const main = document.getElementById('main');
  if (main) speech.speak(main.innerText.replace(/\s+\n/g, '\n'), lang, rate);
}

function SyncChip() {
  const { t } = useTranslation();
  const online = useOnline();
  const queue = useApp((s) => pendingRecords(s).length);
  const syncing = useApp((s) => s.syncing);
  const navigate = useNavigate();
  const Icon = syncing ? CloudUpload : online ? Wifi : WifiOff;
  const label = syncing ? t('shell.syncing') : online ? t('shell.online') : t('shell.offline');
  return (
    <button
      type="button"
      onClick={() => navigate('/settings#connection')}
      className={cx('inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full border-2 px-3 text-base font-bold transition-base', online ? 'border-success/40 bg-success-light text-success' : 'border-warning/50 bg-warning-light text-warning')}
    >
      <Icon className="size-5" aria-hidden />
      <span>{label}</span>
      {queue > 0 && <span className="hidden sm:inline">· {t('shell.pendingCount', { count: queue })}</span>}
    </button>
  );
}

export function notificationText(t: TFunction, n: AppNotification) {
  return t(`notif.${n.kind}`, { name: n.params.name || t('common.someone') });
}

function Notifications({ role }: { role: Role }) {
  const { t } = useTranslation();
  const lang = useLang();
  const now = useNow();
  const all = useApp((s) => s.notifications);
  const markRead = useApp((s) => s.markNotificationsRead);
  const mine = all.filter((n) => n.audience === role);
  const unread = mine.filter((n) => !n.read).length;
  return (
    <Menu label={t('shell.notifications')} icon={Bell} badge={unread} panelClass="w-[min(26rem,calc(100vw-1.5rem))]">
      {() => {
        if (unread) setTimeout(() => markRead(role), 1500);
        return (
          <div>
            <p className="px-3 pb-2 pt-1 text-xl font-bold">{t('shell.notifications')}</p>
            {mine.length === 0 ? (
              <p className="px-3 pb-3 text-ink-2">{t('shell.noNotifications')}</p>
            ) : (
              <ul className="max-h-96 overflow-y-auto">
                {mine.slice(0, 20).map((n) => (
                  <li key={n.id} className={cx('rounded-lg px-3 py-3', !n.read && 'bg-primary-light')}>
                    <p className="text-lg font-bold leading-snug">{notificationText(t, n)}</p>
                    <p className="text-base text-ink-2">{fmtRelative(n.at, lang, now)}</p>
                  </li>
                ))}
              </ul>
            )}
            <p className="border-t border-line px-3 pt-2 text-base text-ink-2">{t('shell.inAppOnly')}</p>
          </div>
        );
      }}
    </Menu>
  );
}

function ProfileMenu({ role }: { role: Role }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const lang = useLang();
  const rate = usePrefs((s) => s.speechRate);
  const roles = useApp((s) => s.roles);
  const session = useApp((s) => s.session);
  const setActiveRole = useApp((s) => s.setActiveRole);
  const signOut = useApp((s) => s.signOut);
  const speaking = useSpeechState() !== 'idle';
  return (
    <Menu label={t('shell.account')} icon={UserRound}>
      {(close) => (
        <div>
          {session?.phone && <p className="px-3 pb-2 pt-1 text-base text-ink-2">{session.countryCode} {session.phone}</p>}
          <p className="px-3 pb-1 pt-1 text-sm font-bold uppercase tracking-wide text-ink-2">{t('shell.switchWorkspace')}</p>
          {roles.map((r) => (
            <MenuItem key={r} active={r === role} onClick={() => { setActiveRole(r); navigate(HOME[r]); close(); }}>
              {t(`shell.workspace.${r}`)}
            </MenuItem>
          ))}
          <MenuItem icon={UserPlus} onClick={() => { navigate('/roles'); close(); }}>{t('shell.addRole')}</MenuItem>
          <div className="my-2 border-t border-line" />
          <MenuItem icon={speaking ? VolumeX : Volume2} onClick={() => { if (speaking) speech.stop(); else readPage(lang, rate); close(); }}>
            {speaking ? t('shell.stopReading') : t('shell.readPage')}
          </MenuItem>
          <MenuItem icon={LifeBuoy} onClick={() => { navigate('/help'); close(); }}>{t('nav.help')}</MenuItem>
          <MenuItem icon={Settings} onClick={() => { navigate('/settings'); close(); }}>{t('nav.settings')}</MenuItem>
          <MenuItem icon={LogOut} onClick={() => { speech.stop(); signOut(); navigate('/welcome'); close(); }}>{t('shell.signOut')}</MenuItem>
        </div>
      )}
    </Menu>
  );
}

export function AppShell() {
  const { t } = useTranslation();
  const role = useApp((s) => s.activeRole) ?? 'senior';
  const navigate = useNavigate();
  const location = useLocation();
  const lang = useLang();
  const rate = usePrefs((s) => s.speechRate);
  const speaking = useSpeechState() !== 'idle';
  const items = NAV[role];
  const mobileItems = items.filter((i) => i.mobile);
  useEffect(() => {
    if (!location.hash) window.scrollTo(0, 0);
  }, [location.pathname, location.hash]);

  return (
    <div className="min-h-dvh lg:flex">
      <a href="#main" className="sr-only-focusable fixed left-3 top-3 z-50 rounded-xl bg-primary px-5 py-3 text-lg font-bold text-white">
        {t('nav.skipToContent')}
      </a>

      {/* Desktop sidebar */}
      <aside className="no-print sticky top-0 hidden h-dvh w-72 shrink-0 flex-col border-r border-line bg-surface lg:flex">
        <div className="px-6 pb-4 pt-6">
          <button type="button" onClick={() => navigate(HOME[role])} className="cursor-pointer rounded-xl" title={t('nav.home')}>
            <Logo />
            <span className="sr-only">, {t('nav.home')}</span>
          </button>
          <p className="mt-4 inline-flex rounded-full bg-primary-light px-3 py-1 text-base font-bold text-primary-dark">{t(`shell.workspace.${role}`)}</p>
        </div>
        <nav aria-label={t('nav.main')} className="flex-1 overflow-y-auto px-3">
          <ul className="space-y-1">
            {items.map((i) => (
              <li key={i.key}>
                <NavLink
                  to={i.to}
                  end={i.end}
                  className={({ isActive }) => cx('flex min-h-14 items-center gap-4 rounded-xl px-4 text-lg font-bold transition-base', isActive ? 'bg-primary text-white' : 'text-ink hover:bg-primary-light')}
                >
                  <i.icon className="size-6 shrink-0" aria-hidden />
                  {t(`nav.${i.key}`)}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="space-y-2 border-t border-line p-4">
          <NavLink to="/help" className={({ isActive }) => cx('flex min-h-12 items-center gap-3 rounded-xl px-4 text-lg font-bold', isActive ? 'bg-primary-light text-primary-dark' : 'text-ink hover:bg-primary-light')}>
            <LifeBuoy className="size-6" aria-hidden /> {t('nav.help')}
          </NavLink>
          {role !== 'family' && (
            <NavLink to="/settings" className={({ isActive }) => cx('flex min-h-12 items-center gap-3 rounded-xl px-4 text-lg font-bold', isActive ? 'bg-primary-light text-primary-dark' : 'text-ink hover:bg-primary-light')}>
              <Settings className="size-6" aria-hidden /> {t('nav.settings')}
            </NavLink>
          )}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="no-print sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
          <div className="mx-auto flex h-18 max-w-6xl items-center gap-1 px-2 sm:gap-2 sm:px-6">
            <button type="button" onClick={() => navigate(HOME[role])} className="mr-auto cursor-pointer rounded-xl lg:hidden" title={t('nav.home')}>
              {/* With large text on a phone, the icons need the room more than the wordmark does. */}
              <Logo size="sm" wordmarkClassName="max-sm:in-data-[text=large]:hidden max-sm:in-data-[text=xl]:hidden" />
              <span className="sr-only">, {t('nav.home')}</span>
            </button>
            <div className="mr-auto hidden lg:block" />
            <div className="hidden sm:block"><SyncChip /></div>
            <LanguageSelector compact />
            {/* Below sm these two live in the account menu, so the bar fits a 320px screen. */}
            <div className="hidden sm:contents">
              <IconButton
                label={speaking ? t('shell.stopReading') : t('shell.readPage')}
                icon={speaking ? VolumeX : Volume2}
                onClick={() => (speaking ? speech.stop() : readPage(lang, rate))}
              />
            </div>
            <Notifications role={role} />
            <div className="hidden sm:contents">
              <IconButton label={t('nav.help')} icon={LifeBuoy} onClick={() => navigate('/help')} className={cx(location.pathname === '/help' && 'bg-primary-light')} />
            </div>
            <ProfileMenu role={role} />
          </div>
          <div className="border-t border-line px-3 py-2 sm:hidden"><SyncChip /></div>
        </header>

        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 pb-36 pt-6 outline-none sm:px-6 lg:pb-16 lg:pt-10">
          <Outlet />
        </main>
      </div>

      {/* Mobile bottom navigation. Labels use px: five items share the width, so they cannot grow with the text-size setting (icons still do). */}
      <nav aria-label={t('nav.main')} className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
        <ul className="mx-auto flex max-w-xl">
          {mobileItems.map((i) => (
            <li key={i.key} className="min-w-0 flex-1">
              <NavLink
                to={i.to}
                end={i.end}
                className={({ isActive }) => cx('flex min-h-[4.5rem] flex-col items-center justify-center gap-1 px-0.5 text-center text-[14px] font-bold leading-tight transition-base min-[360px]:text-[15px]', isActive ? 'text-primary' : 'text-ink-2')}
              >
                {({ isActive }) => (
                  <>
                    <span className={cx('inline-flex h-8 w-14 items-center justify-center rounded-full', isActive && 'bg-primary-light')}>
                      <i.icon className="size-6" aria-hidden />
                    </span>
                    <span className="w-full whitespace-nowrap">{t(`nav.short.${i.key}`)}</span>
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
