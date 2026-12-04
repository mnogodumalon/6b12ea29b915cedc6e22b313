/**
 * useAnmeldungPage — the workings of the public page „anmeldung“, generated from the plan.
 *
 * Anmeldelink je Veranstaltung: Besucher sehen die Veranstaltung mit ihren Programmpunkten und den noch freien Plätzen (ohne Daten anderer Gäste) und melden sich mit Vorname, Nachname, E-Mail und Anzahl Personen an. Die Plätze sind begrenzt.
 *
 * A surface draws what this returns and nothing else: it loads no config, makes no port,
 * reads no link and sends nothing itself.
 *
 *   const page = useAnmeldungPage();
 *   switch (page.state) { case 'open': …; case 'sent': …; case 'empty': …; … }
 *
 * States: loading · unavailable (not published, or it could not be read — `retry`) ·
 * missing-link (opened without its record, or the record is gone) · empty (nothing to answer
 * right now) · open (the visitor makes the entry) · sent (just sent — `entry.another()`).
 */
import { useEffect, useMemo, useState } from 'react';
import { fieldText, type JourneyRecord } from '@/lib/journey';
import { usePublicEntry, type PublicEntryView } from '@/lib/journey/usePublicEntry';
import type { EntityKey } from '@/lib/journey/rules';
import { usePublicPage, type PublicPageBase } from '@/lib/journey/usePublicPage';
import { ENTRIES } from '@/config/entries';

export const AnmeldungSlug = 'anmeldung';

export type AnmeldungState = 'loading' | 'unavailable' | 'missing-link' | 'empty' | 'open' | 'sent';
export type AnmeldungFactKey = 'sparte' | 'datum' | 'veranstaltungsort' | 'beschreibung' | 'max_plaetze';

export interface AnmeldungFact {
  key: AnmeldungFactKey;
  /** the field's label in the structure */
  label: string;
  /** the value as text (dates and choices formatted); never empty — an empty field is no fact */
  text: string;
}

export interface AnmeldungPage {
  state: AnmeldungState;
  /** the link record's name (its „titel“), else the page's own title */
  heading: string;
  /** the page's sentence under the heading (the owner's words, Seitenverwaltung) */
  lead: string;
  /** what the page says about its link record, in the plan's order; only filled fields */
  facts: AnmeldungFact[];
  fact(key: AnmeldungFactKey): string;
  /** the link record, once read */
  record: JourneyRecord | null;
  /** the entry: the shown record, the visitor's input and send, what was sent, the entries so far */
  entry: PublicEntryView;
  retry(): void;
  base: PublicPageBase;
}

const FACTS: Array<{ key: AnmeldungFactKey; label: string }> = [  { key: 'sparte', label: "Sparte" },  { key: 'datum', label: "Datum" },  { key: 'veranstaltungsort', label: "Veranstaltungsort" },  { key: 'beschreibung', label: "Beschreibung" },  { key: 'max_plaetze', label: "Maximale Anzahl Plätze" },];
const HEAD: EntityKey | null = 'veranstaltungen' as EntityKey;
/** the design's steps: the visitor fields each step asks — [] = one card (checked against the page before the code) */
const STEPS: string[][] = [];
/** the design's last step „Alles richtig?“ before the send */
const REVIEW = false;

export function useAnmeldungPage(): AnmeldungPage {
  const base = usePublicPage(AnmeldungSlug);
  const entry = usePublicEntry({ port: base.port, spec: ENTRIES[AnmeldungSlug], linkedId: base.linkedId, draftKey: AnmeldungSlug, steps: STEPS, review: REVIEW });
  // the link record: read by its id (through a record's door the parent has no collection)
  const [record, setRecord] = useState<JourneyRecord | null>(null);
  const [head, setHead] = useState<'loading' | 'ok' | 'gone' | 'error'>(HEAD ? 'loading' : 'ok');
  const [round, setRound] = useState(0);
  useEffect(() => {
    let alive = true;
    if (!HEAD || !base.port || !base.linkedId) return;
    setHead('loading');
    base.port.get(HEAD, base.linkedId)
      .then(r => { if (alive) { setRecord(r); setHead(r ? 'ok' : 'gone'); } })
      .catch(() => { if (alive) setHead('error'); });
    return () => { alive = false; };
  }, [base.port, base.linkedId, round]);
  const facts = useMemo(
    () => (record ? FACTS.map(f => ({ ...f, text: fieldText(record, f.key) })).filter(f => f.text) : []),
    [record],
  );
  const state: AnmeldungState = base.status === 'loading' ? 'loading'
    : base.status === 'unavailable' ? 'unavailable'
      : base.status === 'missing-link' ? 'missing-link'
        : head === 'loading' ? 'loading'
          : head === 'error' ? 'unavailable'
            : head === 'gone' ? 'missing-link'
              : entry.status === 'loading' ? 'loading'
                : entry.status === 'error' ? 'unavailable'
                  : entry.status === 'done' ? 'sent'
                    : entry.status === 'empty' ? 'empty' : 'open';
  return {
    state,
    heading: (record ? fieldText(record, 'titel') : '') || base.title,
    lead: base.description,
    facts,
    fact: key => facts.find(f => f.key === key)?.text ?? '',
    record,
    entry,
    retry: () => { setRound(n => n + 1); entry.reload(); },
    base,
  };
}
