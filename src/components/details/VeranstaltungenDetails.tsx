import type { Veranstaltungen, Programmpunkte, Anmeldungen } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { SatelliteSection } from '@/components/SatelliteSection';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf, displayPart } from '@/lib/journey/rules';

export interface VeranstaltungenDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Veranstaltungen;
  /** 1:N „Programmpunkte" (veranstaltung): VOLLE Liste — der Block filtert auf diesen Record. */
  programmpunkteList: Programmpunkte[];
  /** Zeilen-Klick → overlay.push auf das Programmpunkte-Detail (nie der Edit-Dialog). */
  onOpenProgrammpunkte: (record: Programmpunkte) => void;
  /** Kontextuelles „+": öffnet den Programmpunkte-Dialog mit diesem Record vorgesetzt. */
  onAddProgrammpunkte?: () => void;
  /** 1:N „Anmeldungen" (veranstaltung): VOLLE Liste — der Block filtert auf diesen Record. */
  anmeldungenList: Anmeldungen[];
  /** Zeilen-Klick → overlay.push auf das Anmeldungen-Detail (nie der Edit-Dialog). */
  onOpenAnmeldungen: (record: Anmeldungen) => void;
  /** Kontextuelles „+": öffnet den Anmeldungen-Dialog mit diesem Record vorgesetzt. */
  onAddAnmeldungen?: () => void;
}

export function VeranstaltungenDetails({
  record,
  programmpunkteList,
  onOpenProgrammpunkte,
  onAddProgrammpunkte,
  anmeldungenList,
  onOpenAnmeldungen,
  onAddAnmeldungen,
}: VeranstaltungenDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('veranstaltungen', 'titel')} value={record.fields.titel} format="text" />
        <RecordField label={fieldLabel('veranstaltungen', 'sparte')} value={record.fields.sparte} format="pill" />
        <RecordField label={fieldLabel('veranstaltungen', 'datum')} value={record.fields.datum} format="date" />
        <RecordField label={fieldLabel('veranstaltungen', 'beschreibung')} value={record.fields.beschreibung} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('veranstaltungen', 'veranstaltungsort')} value={record.fields.veranstaltungsort} format="text" />
        <RecordField label={fieldLabel('veranstaltungen', 'max_plaetze')} value={record.fields.max_plaetze} format="text" />
      </RecordSection>

      <SatelliteSection
        title={appLabel('programmpunkte')}
        items={programmpunkteList.filter(r => extractRecordId(r.fields.veranstaltung) === record.record_id)}
        map={r => ({ name: displayNameOf('programmpunkte', r.fields as Record<string, unknown>) || appLabel('programmpunkte'), meta: displayPart(r.fields.beginn) })}
        onOpen={onOpenProgrammpunkte}
        onAdd={onAddProgrammpunkte}
        getKey={r => r.record_id}
      />

      <SatelliteSection
        title={appLabel('anmeldungen')}
        items={anmeldungenList.filter(r => extractRecordId(r.fields.veranstaltung) === record.record_id)}
        map={r => ({ name: displayNameOf('anmeldungen', r.fields as Record<string, unknown>) || appLabel('anmeldungen'), meta: undefined })}
        onOpen={onOpenAnmeldungen}
        onAdd={onAddAnmeldungen}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.VERANSTALTUNGEN} recordId={record.record_id} readOnly={!perms.canWrite('veranstaltungen')} />
    </>
  );
}
