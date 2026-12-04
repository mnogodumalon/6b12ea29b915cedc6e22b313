import { useMemo, useState } from 'react';
import { format, parseISO, addDays } from 'date-fns';
import { IconAlertTriangle, IconCalendarEvent, IconMapPin, IconPlus, IconUsers, IconListDetails } from '@tabler/icons-react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import type { EnrichedProgrammpunkte } from '@/types/enriched';
import type { Veranstaltungen } from '@/types/app';
import { LOOKUP_OPTIONS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import { lookupKey } from '@/lib/formatters';
import { tx, appLabel, dateFnsLocale } from '@/i18n';
import { countOf } from '@/config/plan';
import { useClock, gruss, namen } from '@/lib/polish';
import { DashboardGrid } from '@/components/DashboardGrid';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { WorkList } from '@/components/WorkList';
import { HeroBanner } from '@/components/HeroBanner';
import { MapWidget, type MapMarker } from '@/components/widgets/MapWidget';
import { RecordDoorLink } from '@/components/widgets/RecordDoorLink';
import { Button } from '@/components/ui/button';

type Filter = 'all' | 'upcoming' | 'nearly' | 'full';

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const { veranstaltungen, programmpunkte, anmeldungen } = data;
  const crud = useEntityCrud(data);
  const enrichedProgrammpunkte = crud.enriched.programmpunkte as EnrichedProgrammpunkte[];
  const clock = useClock();
  const [filter, setFilter] = useState<Filter>('upcoming');
  const [sparte, setSparte] = useState<string | null>(null);

  const todayKey = format(clock, 'yyyy-MM-dd');
  const locale = dateFnsLocale();

  // Anmeldungen je Veranstaltung (Summe der Personen) und Programmpunkte je Veranstaltung
  const regs = useMemo(() => {
    const m = new Map<string, number>();
    for (const a of anmeldungen) {
      const id = extractRecordId(a.fields.veranstaltung);
      if (id) m.set(id, (m.get(id) ?? 0) + (a.fields.anzahl_personen ?? 0));
    }
    return m;
  }, [anmeldungen]);
  const punkteCount = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of programmpunkte) {
      const id = extractRecordId(p.fields.veranstaltung);
      if (id) m.set(id, (m.get(id) ?? 0) + 1);
    }
    return m;
  }, [programmpunkte]);

  const info = (v: Veranstaltungen) => {
    const max = v.fields.max_plaetze ?? 0;
    const used = regs.get(v.record_id) ?? 0;
    const ratio = max > 0 ? used / max : 0;
    return { max, used, ratio, free: Math.max(0, max - used), full: max > 0 && used >= max, nearly: max > 0 && ratio >= 0.8 && used < max };
  };

  const sorted = useMemo(
    () => [...veranstaltungen].sort((a, b) => (a.fields.datum ?? '9999').localeCompare(b.fields.datum ?? '9999')),
    [veranstaltungen],
  );
  const upcoming = sorted.filter(v => (v.fields.datum ?? '') >= todayKey);
  const nearly = upcoming.filter(v => info(v).nearly);
  const full = upcoming.filter(v => info(v).full);
  const overbooked = veranstaltungen.filter(v => { const i = info(v); return i.max > 0 && i.used > i.max; });
  const totalPersons = [...regs.values()].reduce((s, n) => s + n, 0);
  const totalSeats = veranstaltungen.reduce((s, v) => s + (v.fields.max_plaetze ?? 0), 0);

  const shown = sorted.filter(v => {
    if (sparte && lookupKey(v.fields.sparte) !== sparte) return false;
    if (filter === 'upcoming') return (v.fields.datum ?? '') >= todayKey;
    if (filter === 'nearly') return info(v).nearly;
    if (filter === 'full') return info(v).full;
    return true;
  });

  const fmtDay = (d?: string) => (d ? format(parseISO(d), 'EEE, dd.MM.', { locale }) : '—');

  // Programmpunkte der nächsten 3 Tage
  const nowKey = format(clock, "yyyy-MM-dd'T'HH:mm");
  const horizonKey = format(addDays(clock, 3), 'yyyy-MM-dd') + 'T23:59';
  const nextPunkte = enrichedProgrammpunkte
    .filter(p => (p.fields.beginn ?? '') >= nowKey && (p.fields.beginn ?? '') <= horizonKey)
    .sort((a, b) => (a.fields.beginn ?? '').localeCompare(b.fields.beginn ?? ''));
  const nextPunkteAll = enrichedProgrammpunkte
    .filter(p => (p.fields.beginn ?? '') >= nowKey)
    .sort((a, b) => (a.fields.beginn ?? '').localeCompare(b.fields.beginn ?? ''));

  const markers: MapMarker[] = enrichedProgrammpunkte.flatMap(p => {
    const g = p.fields.spielort;
    if (!g) return [];
    return [{
      id: `pp:${p.record_id}`,
      lat: g.lat,
      long: g.long,
      title: p.fields.programmtitel ?? p.veranstaltungName,
      subtitle: [p.veranstaltungName, p.fields.ortsname].filter(Boolean).join(' · '),
    }];
  });

  const next = upcoming[0];
  const context = next
    ? tx`Als Nächstes: ${next.fields.titel ?? ''} am ${fmtDay(next.fields.datum)}${nearly.length > 0 ? ` — ${namen(nearly.map(v => v.fields.titel ?? ''))}` : ''}.`
    : tx`Aktuell stehen keine kommenden Veranstaltungen an.`;

  const secondLineFor = (v: Veranstaltungen) => {
    const i = info(v);
    return (
      <>
        <span className={i.full ? 'font-medium text-destructive' : 'font-medium text-amber-600'}>
          {i.full ? tx('Ausgebucht') : tx`Noch ${i.free} Plätze`}
        </span>
        <span className="text-muted-foreground"> · {fmtDay(v.fields.datum)}</span>
      </>
    );
  };

  const nearlyOrFull = upcoming.filter(v => info(v).nearly || info(v).full);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{gruss(clock)}</h1>
          <p className="text-sm text-muted-foreground">{context}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild>
            <a href="#/intents/veranstaltung-anlegen"><IconPlus size={16} className="shrink-0" />{tx('Veranstaltung anlegen')}</a>
          </Button>
          <Button asChild variant="outline">
            <a href="#/intents/anmeldung-erfassen"><IconUsers size={16} className="shrink-0" />{tx('Anmeldung erfassen')}</a>
          </Button>
        </div>
      </div>

      {/* layout: grid variant wide — the event board needs the full width */}
      <DashboardGrid
        variant="wide"
        hero={overbooked.length > 0 ? (
          <HeroBanner
            icon={<IconAlertTriangle size={18} />}
            action={{ label: tx('Veranstaltung öffnen'), onClick: () => crud.veranstaltungen.openDetail(overbooked[0]) }}
          >
            <b>{namen(overbooked.map(v => v.fields.titel ?? ''))}</b> {tx('hat mehr Anmeldungen als Plätze.')}
          </HeroBanner>
        ) : undefined}
        kpis={
          <StatStrip>
            <StatStripItem
              title={tx('Kommende Veranstaltungen')}
              value={upcoming.length}
              icon={<IconCalendarEvent size={18} className="text-muted-foreground" />}
              onClick={() => setFilter(f => (f === 'upcoming' ? 'all' : 'upcoming'))}
              active={filter === 'upcoming'}
            />
            <StatStripItem
              title={tx('Angemeldete Personen')}
              value={totalSeats > 0 ? `${totalPersons} / ${totalSeats}` : totalPersons}
              icon={<IconUsers size={18} className="text-muted-foreground" />}
            />
            <StatStripItem
              title={tx('Fast ausgebucht')}
              value={nearly.length}
              tone={nearly.length > 0 ? 'warning' : 'default'}
              onClick={() => setFilter(f => (f === 'nearly' ? 'all' : 'nearly'))}
              active={filter === 'nearly'}
            />
            <StatStripItem
              title={tx('Ausgebucht')}
              value={full.length}
              tone={full.length > 0 ? 'destructive' : 'default'}
              onClick={() => setFilter(f => (f === 'full' ? 'all' : 'full'))}
              active={filter === 'full'}
            />
          </StatStrip>
        }
        primary={
          // Widget rejected: CalendarWidget — it shows time only; this board must show
          // seat occupancy and the per-event signup link/QR on every card.
          <section className="rounded-[27px] bg-card p-5 shadow-lg overflow-hidden space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                {countOf('veranstaltungen', shown.length, appLabel('veranstaltungen'))}
              </h2>
              <div className="flex flex-wrap gap-1.5">
                <Button size="sm" variant={sparte === null ? 'default' : 'outline'} onClick={() => setSparte(null)}>{tx('Alle Sparten')}</Button>
                {(LOOKUP_OPTIONS['veranstaltungen']?.sparte ?? []).map(o => (
                  <Button key={o.key} size="sm" variant={sparte === o.key ? 'default' : 'outline'} onClick={() => setSparte(s => (s === o.key ? null : o.key))}>
                    {o.label}
                  </Button>
                ))}
              </div>
            </div>
            {shown.length === 0 ? (
              <div className="py-10 text-center text-sm text-muted-foreground">
                {tx('Keine Veranstaltungen für diese Auswahl.')}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                {shown.map(v => {
                  const i = info(v);
                  const pct = Math.min(100, Math.round(i.ratio * 100));
                  return (
                    <div key={v.record_id} className="min-w-0 overflow-hidden rounded-2xl border border-border p-4 space-y-3">
                      <button type="button" className="block w-full min-w-0 text-left" onClick={() => crud.veranstaltungen.openDetail(v)}>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <span className="font-medium text-primary">{v.fields.sparte?.label ?? '—'}</span>
                          <span>· {fmtDay(v.fields.datum)}</span>
                        </div>
                        <div className="truncate text-base font-semibold">{v.fields.titel}</div>
                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                          {v.fields.veranstaltungsort && (
                            <span className="flex min-w-0 items-center gap-1"><IconMapPin size={14} className="shrink-0" /><span className="truncate">{v.fields.veranstaltungsort}</span></span>
                          )}
                          <span className="flex shrink-0 items-center gap-1"><IconListDetails size={14} className="shrink-0" />{countOf('programmpunkte', punkteCount.get(v.record_id) ?? 0, appLabel('programmpunkte'))}</span>
                        </div>
                      </button>
                      <div>
                        <div className="mb-1 flex items-center justify-between text-xs">
                          <span className="text-muted-foreground">{tx`${i.used} von ${i.max} Plätzen belegt`}</span>
                          <span className={i.full ? 'font-medium text-destructive' : i.nearly ? 'font-medium text-amber-600' : 'text-muted-foreground'}>
                            {i.full ? tx('Ausgebucht') : tx`${i.free} frei`}
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-muted">
                          <div className={`h-full rounded-full ${i.full ? 'bg-destructive' : i.nearly ? 'bg-amber-500' : 'bg-primary'}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                      <RecordDoorLink page="anmeldung" recordId={v.record_id} qr />
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        }
        aside={
          <>
            <WorkList
              title={tx('Fast ausgebucht')}
              icon={<IconAlertTriangle size={16} />}
              items={nearlyOrFull.map(v => ({
                id: v.record_id,
                title: v.fields.titel ?? '',
                secondLine: secondLineFor(v),
              }))}
              onItemClick={id => { const r = veranstaltungen.find(x => x.record_id === id); if (r) crud.veranstaltungen.openDetail(r); }}
              empty={{ text: next ? tx`Alles entspannt — nächste Veranstaltung: ${next.fields.titel ?? ''}` : tx('Noch keine Veranstaltungen angelegt.') }}
            />
            <WorkList
              title={tx('Programm der nächsten Tage')}
              icon={<IconCalendarEvent size={16} />}
              items={nextPunkte.map(p => ({
                id: p.record_id,
                title: p.fields.programmtitel ?? '',
                secondLine: (
                  <span className="text-muted-foreground">
                    {p.fields.beginn ? format(parseISO(p.fields.beginn), 'EEE HH:mm', { locale }) : '—'} · {p.fields.ortsname} · {p.veranstaltungName}
                  </span>
                ),
              }))}
              onItemClick={id => { const r = programmpunkte.find(x => x.record_id === id); if (r) crud.programmpunkte.openDetail(r); }}
              empty={{ text: nextPunkteAll[0]
                ? tx`Nächster Programmpunkt: ${nextPunkteAll[0].fields.programmtitel ?? ''} (${fmtDay(nextPunkteAll[0].fields.beginn?.slice(0, 10))})`
                : tx('Keine kommenden Programmpunkte.') }}
            />
            <MapWidget
              markers={markers}
              onMarkerClick={m => {
                const r = programmpunkte.find(x => `pp:${x.record_id}` === m.id);
                if (r) crud.programmpunkte.openDetail(r);
              }}
            />
          </>
        }
      />
      {crud.surfaces}
    </div>
  );
}
