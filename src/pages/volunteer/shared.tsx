import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Check, ChevronRight, Footprints, Lock, MapPin, Phone, X } from 'lucide-react';
import { Badge, Button, btn, Card, cx } from '../../components/ui';
import { confirmAction } from '../../components/ui/Dialog';
import { telHref } from '../../services/emergency';
import { useApp } from '../../store/app';
import { useUi } from '../../store/prefs';
import { hasConsent } from '../../store/selectors';
import { useLang, useOnline, useSeniorName } from '../../lib/hooks';
import { fmtRelative } from '../../lib/time';
import type { VisitRecord } from '../../types';

export const PRIORITY_TONE = { urgent: 'error', high: 'warning', routine: 'neutral' } as const;

/** Visits addressed to this device's volunteer profile only */
export const useMyVisits = () => {
  const myId = useApp((s) => s.myVolunteerId);
  const visits = useApp((s) => s.visits);
  return visits.filter((v) => v.volunteerId === myId);
};

/** Only the minimum a volunteer needs: never health records. */
export function useVisitInfo() {
  const name = useSeniorName();
  const s = useApp();
  const showLoc = hasConsent(s, 'volunteerLocation');
  const familyPhone = s.family?.phone || s.contacts.find((c) => c.id === s.safety.primaryContactId)?.phone || '';
  return {
    name,
    village: showLoc ? s.senior.village : '',
    landmark: showLoc ? s.senior.address : '',
    ward: s.senior.ward,
    mobility: hasConsent(s, 'volunteerMobility') ? s.senior.mobilityNeeds : '',
    familyPhone,
    showLoc,
  };
}

export function VisitRequestCard({ v, compact }: { v: VisitRecord; compact?: boolean }) {
  const { t } = useTranslation();
  const lang = useLang();
  const online = useOnline();
  const navigate = useNavigate();
  const info = useVisitInfo();
  const accept = useApp((s) => s.acceptVisit);
  const decline = useApp((s) => s.declineVisit);
  const toast = useUi((s) => s.toast);
  const open = v.status === 'assigned';
  return (
    <Card as="li" className={cx(v.priority === 'urgent' && open && 'border-2 border-error')}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-2xl font-bold">{t('volunteer.visitFor', { name: info.name })}</p>
          <p className="text-lg text-ink-2">{fmtRelative(v.assignedAt, lang)}{v.assignedBy && ` · ${t('volunteer.requestedBy', { name: v.assignedBy })}`}</p>
        </div>
        <Badge tone={PRIORITY_TONE[v.priority]}>{t(`incident.priorities.${v.priority}`)}</Badge>
      </div>
      <dl className="mt-4 grid gap-3 rounded-xl bg-bg p-4 sm:grid-cols-2">
        <div><dt className="text-sm font-bold uppercase tracking-wide text-ink-2">{t('incident.reason')}</dt><dd className="text-lg">{v.reason}</dd></div>
        <div>
          <dt className="text-sm font-bold uppercase tracking-wide text-ink-2">{t('volunteer.village')} · {t('volunteer.landmark')}</dt>
          <dd className="flex items-start gap-1 text-lg">
            {info.showLoc ? <><MapPin className="mt-1 size-5 shrink-0" aria-hidden />{[info.village, info.landmark].filter(Boolean).join(' · ') || t('incident.locationUnknown')}</> : <><Lock className="mt-1 size-5 shrink-0" aria-hidden />{t('volunteer.notShared')}</>}
          </dd>
        </div>
        {info.mobility && <div className="sm:col-span-2"><dt className="text-sm font-bold uppercase tracking-wide text-ink-2">{t('volunteer.mobilityNeeds')}</dt><dd className="text-lg">{info.mobility}</dd></div>}
      </dl>
      {!compact && <p className="mt-3 flex items-center gap-2 text-base text-ink-2"><Lock className="size-4" aria-hidden />{t('volunteer.minimum')}</p>}
      <div className="mt-4 flex flex-wrap gap-3">
        {open ? (
          <>
            <Button icon={Check} disabled={!online} onClick={() => { accept(v.id); toast(t('volunteer.accepted')); navigate(`/volunteer/visits/${v.id}`); }}>{t('volunteer.accept')}</Button>
            <Button variant="ghost" icon={X} disabled={!online}
              onClick={async () => { if (await confirmAction({ title: t('volunteer.declineConfirm'), confirmLabel: t('volunteer.decline') })) { decline(v.id); toast(t('volunteer.declined'), 'info'); } }}>
              {t('volunteer.decline')}
            </Button>
          </>
        ) : (
          <Link to={`/volunteer/visits/${v.id}`} className={btn('primary', 'md')}><Footprints className="size-6" aria-hidden />{t('volunteer.open')}<ChevronRight className="size-5" aria-hidden /></Link>
        )}
        {info.familyPhone && <a href={telHref(info.familyPhone)} className={btn('secondary', 'md')}><Phone className="size-6" aria-hidden />{t('volunteer.contactFamily')}</a>}
      </div>
      {!online && open && <p className="mt-3 text-base text-warning">{t('common.offlineAction')}</p>}
    </Card>
  );
}
