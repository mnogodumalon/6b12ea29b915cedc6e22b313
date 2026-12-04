/**
 * widgets/JoinQr.tsx — the plan's public pages as BOUND QR codes and links.
 *
 * @since 2026-11-26 (a QR view asked for its page by an entity the page has no link to and
 *        read „noch nicht veröffentlicht“ over a published page)
 *
 * GENERATED FROM THE PLAN — one component and one hook per public page, already tied to
 * its page. Place it; never name an entity or a slug, never call PublicPageQr or
 * usePublicPageLink yourself for a page listed here:
 *   <ProgrammQr recordId={<id of the veranstaltungen record>} size="34vh" />   → #/public/programm?…=<that record>
 *   <AnmeldungQr recordId={<id of the veranstaltungen record>} size="34vh" />   → #/public/anmeldung?…=<that record>
 * Every component takes the QR's own props (size, showLink, linkClassName …).
 */
import { PublicPageQr, usePublicPageLink, type PublicPageQrProps } from '@/components/widgets/PublicPageQr';

type QrProps = Omit<PublicPageQrProps, 'entity' | 'recordId' | 'page'>;
type ForRecord = QrProps & { recordId: string | null | undefined };

/** „programm“ for ONE veranstaltungen record — Programmübersicht für alle Besucher: alle Programmpunkte aller Veranstaltungen mit Uhrzeit, Titel und Ort, mit Suche, Filter nach Sparte der Veranstaltung und e */
export function ProgrammQr({ recordId, ...qr }: ForRecord) {
  return <PublicPageQr entity="veranstaltungen" recordId={recordId} page="programm" {...qr} />;
}
export function useProgrammLink(recordId: string | null | undefined) {
  return usePublicPageLink('veranstaltungen', recordId, 'programm');
}

/** „anmeldung“ for ONE veranstaltungen record — Anmeldelink je Veranstaltung: Besucher sehen die Veranstaltung mit ihren Programmpunkten und den noch freien Plätzen (ohne Daten anderer Gäste) und melden sich  */
export function AnmeldungQr({ recordId, ...qr }: ForRecord) {
  return <PublicPageQr entity="veranstaltungen" recordId={recordId} page="anmeldung" {...qr} />;
}
export function useAnmeldungLink(recordId: string | null | undefined) {
  return usePublicPageLink('veranstaltungen', recordId, 'anmeldung');
}
