/**
 * Anmeldung erfassen — 3-Schritt-Wizard für telefonisch/persönlich eingegangene Anmeldungen.
 * Steps: 1) Kommende Veranstaltung wählen → 2) Name, E-Mail, Personenzahl (mit Live-Platzanzeige) → 3) Prüfen & speichern.
 * Reads: veranstaltungen (Pick), anmeldungen (belegte Plätze, über flow.port). Writes: anmeldungen (über den Flow-Hook).
 * Check vor dem Schreiben: genug freie Plätze.
 * Composes: IntentWizardShell, EntitySelectStep, Bound, StepNav, BudgetTracker, SummaryStep, SuccessStep.
 */
import { useRef, useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { BudgetTracker } from '@/components/blocks/BudgetTracker';
import { fieldText, fieldNumber, fieldDate, refFilter, todayIso, useLiveList } from '@/lib/journey';
import { useAnmeldungErfassenFlow } from '@/lib/journey/flows/AnmeldungErfassen';
import type { AnmeldungErfassenFlow } from '@/lib/journey/flows/AnmeldungErfassen';
import { tx } from '@/i18n';

export default function AnmeldungErfassenPage() {
  const [step, setStep] = useState(1);
  const flowRef = useRef<AnmeldungErfassenFlow | null>(null);

  const flow = useAnmeldungErfassenFlow({
    steps: { veranstaltung: 1, vorname: 2, nachname: 2, email: 2, anzahl_personen: 2 },
    items: {
      veranstaltung: r => ({
        id: r.id,
        title: fieldText(r, 'titel'),
        subtitle: [fieldDate(r, 'datum'), fieldNumber(r, 'max_plaetze') != null ? tx`${fieldNumber(r, 'max_plaetze')} Plätze` : '']
          .filter(Boolean).join(' · '),
      }),
    },
    where: {
      veranstaltung: r => (fieldDate(r, 'datum') ?? '') >= todayIso(),
    },
    check: async ctx => {
      const f = flowRef.current?.forms.anmeldungen;
      const eventId = f?.get('veranstaltung') as string | undefined;
      if (!f || !eventId) return null;
      const wanted = Number(f.get('anzahl_personen')) || 0;
      const event = await ctx.port.get('veranstaltungen', eventId);
      const max = event ? fieldNumber(event, 'max_plaetze') : null;
      if (max == null) return null;
      const existing = await ctx.port.list('anmeldungen', { filter: refFilter('veranstaltung', eventId), limit: 1000 });
      const taken = existing.reduce((sum, a) => sum + (fieldNumber(a, 'anzahl_personen') ?? 0), 0);
      return taken + wanted > max ? tx('Für diese Veranstaltung sind nicht mehr genug Plätze frei.') : null;
    },
  });
  flowRef.current = flow;

  const form = flow.forms.anmeldungen;
  const eventId = (form.get('veranstaltung') as string | undefined) || '';
  const event = eventId ? flow.picks.veranstaltung.recordOf(eventId) : undefined;
  const eventTitle = eventId ? (flow.picks.veranstaltung.labelOf(eventId) ?? '') : '';
  const max = event ? fieldNumber(event, 'max_plaetze') ?? 0 : 0;

  const existing = useLiveList(flow.port, 'anmeldungen', {
    intervalMs: 0,
    enabled: Boolean(eventId),
    list: { filter: eventId ? refFilter('veranstaltung', eventId) : undefined, limit: 1000 },
  });
  const taken = eventId
    ? existing.records.reduce((sum, a) => sum + (fieldNumber(a, 'anzahl_personen') ?? 0), 0)
    : 0;
  const free = Math.max(0, max - taken);
  const wanted = Number(form.get('anzahl_personen')) || 0;
  const tooMany = existing.loaded && max > 0 && wanted > free;

  const capacity = max > 0 && existing.loaded ? (
    <div className="space-y-2">
      <BudgetTracker format="count" unit={tx('Plätze')} budget={max} booked={taken}
        label={tx`Auslastung: ${eventTitle}`} />
      {tooMany && (
        <p className="text-sm text-destructive">
          {tx`Nur noch ${free} Plätze frei — du hast ${wanted} Personen eingegeben.`}
        </p>
      )}
    </div>
  ) : null;

  return (
    <IntentWizardShell
      title={tx('Anmeldung erfassen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Trage eine telefonische oder persönliche Anmeldung für eine Veranstaltung mit freien Plätzen ein.'),
        needs: [tx('Name und E-Mail der Person'), tx('Anzahl der Personen')],
      }}
    >
      <WizardStep label={tx('Veranstaltung')} description={tx('Für welche kommende Veranstaltung meldet sich die Person an?')}>
        <EntitySelectStep {...flow.picks.veranstaltung.select} {...flow.pick('veranstaltung')}
          searchPlaceholder={tx('Titel der Veranstaltung …')} avatar="none" />
      </WizardStep>

      <WizardStep label={tx('Teilnehmer')} description={tx('Wer kommt und mit wie vielen Personen?')} needs={['veranstaltung']}>
        <div className="space-y-4">
          {capacity}
          <Bound form={form} name="vorname" />
          <Bound form={form} name="nachname" />
          <Bound form={form} name="email" />
          <Bound form={form} name="anzahl_personen" />
          <StepNav
            onBack={() => setStep(1)}
            onNext={() => {
              if (!flow.validateStep(2)) return false;
              if (tooMany) return tx('Für diese Veranstaltung sind nicht mehr genug Plätze frei.');
              return true;
            }}
            nextStepLabel={tx('Prüfen')}
          />
        </div>
      </WizardStep>

      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep forms={flow.formList} submit={flow.submit}
            whatHappensNext={tx('Vor dem Speichern werden die freien Plätze noch einmal geprüft.')}>
            {capacity}
          </SummaryStep>
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep result={flow.submit.result} forms={flow.formList} submit={flow.submit}
          next={[
            { label: tx('Veranstaltung anlegen'), href: '#/intents/veranstaltung-anlegen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]} />
      )}
    </IntentWizardShell>
  );
}
