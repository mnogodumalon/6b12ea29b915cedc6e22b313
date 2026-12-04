/**
 * useProgrammPage — the workings of the public list page „programm“, generated from the plan.
 *
 * Programmübersicht für alle Besucher: alle Programmpunkte aller Veranstaltungen mit Uhrzeit, Titel und Ort, mit Suche, Filter nach Sparte der Veranstaltung und einer Karte der Spielorte.
 *
 * A surface draws what this returns and nothing else: it loads no config, makes no port and
 * reads nothing itself.
 *
 * States: loading · unavailable (not published, or the list could not be read — `retry`) · ready.
 */
import { usePublicList, type PublicListView } from '@/lib/journey/usePublicList';
import { usePublicPage, type PublicPageBase } from '@/lib/journey/usePublicPage';
import { useCounters, type Counters } from '@/lib/journey/useCounters';
import { LISTS } from '@/config/lists';
import { PAGES } from '@/config/pages';
import { LIST_DESIGNS } from '@/config/designs';

export const ProgrammSlug = 'programm';

export interface ProgrammPage {
  state: 'loading' | 'unavailable' | 'ready';
  /** the page's own title (Seitenverwaltung) */
  heading: string;
  lead: string;
  list: PublicListView;
  /** the display counters per listed record („noch 7 frei“) — empty without a count source */
  counters: Counters;
  retry(): void;
  base: PublicPageBase;
}

export function useProgrammPage(): ProgrammPage {
  const base = usePublicPage(ProgrammSlug);
  const design = LIST_DESIGNS[ProgrammSlug];
  const list = usePublicList({ port: base.port, spec: LISTS[ProgrammSlug], search: design.search, filters: design.filters, linkedId: base.linkedId });
  const counters = useCounters(base.port, PAGES[ProgrammSlug]);
  const state = base.status === 'loading' || base.status === 'missing-link' ? (base.status === 'loading' ? 'loading' : 'unavailable')
    : base.status === 'unavailable' ? 'unavailable'
      : list.status === 'loading' ? 'loading'
        : list.status === 'error' ? 'unavailable' : 'ready';
  return { state, heading: base.title, lead: base.description, list, counters, retry: () => { list.reload(); counters.reload(); }, base };
}
