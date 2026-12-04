/**
 * Veranstaltung anlegen — 3-Schritt-Wizard.
 * Steps: 1) Veranstaltung erfassen → 2) Programmpunkte erfassen → 3) Prüfen & anlegen.
 * Reads: — (keine Auswahl nötig). Writes: veranstaltungen, programmpunkte (mehrere pro Lauf).
 * Composes: IntentWizardShell, Bound, ListEntries, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { Bound } from '@/components/blocks/Bound';
import { ListEntries } from '@/components/blocks/ListEntries';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { useVeranstaltungAnlegenFlow } from '@/lib/journey/flows/VeranstaltungAnlegen';
import { tx } from '@/i18n';

export default function VeranstaltungAnlegenPage() {
  const [step, setStep] = useState(1);
  const flow = useVeranstaltungAnlegenFlow({
    steps: {
      titel: 1, sparte: 1, datum: 1, beschreibung: 1, veranstaltungsort: 1, max_plaetze: 1,
      beginn: 2, programmtitel: 2, ortsname: 2, spielort: 2, programmbeschreibung: 2,
    },
  });

  return (
    <IntentWizardShell
      title={tx('Veranstaltung anlegen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Lege eine neue Veranstaltung an und erfasse gleich ihr Programm.'),
        needs: [tx('Titel, Sparte und Datum'), tx('Uhrzeiten und Orte der Programmpunkte')],
      }}
    >
      <WizardStep label={tx('Veranstaltung')} description={tx('Gib die Eckdaten der Veranstaltung ein.')}>
        <div className="space-y-4">
          <Bound form={flow.forms.veranstaltungen} name="titel" />
          <Bound form={flow.forms.veranstaltungen} name="sparte" />
          <Bound form={flow.forms.veranstaltungen} name="datum" />
          <Bound form={flow.forms.veranstaltungen} name="veranstaltungsort" />
          <Bound form={flow.forms.veranstaltungen} name="max_plaetze" />
          <Bound form={flow.forms.veranstaltungen} name="beschreibung" rows={3} />
          <StepNav
            hideBack
            onNext={() => flow.validateStep(1)}
            nextStepLabel={tx('Programmpunkte')}
          />
        </div>
      </WizardStep>
      <WizardStep label={tx('Programm')} description={tx('Füge die Programmpunkte mit Uhrzeit, Titel und Ort hinzu.')}>
        <div className="space-y-4">
          <ListEntries list={flow.lists.programmpunkte} addLabel={tx('Programmpunkt hinzufügen')}>
            <Bound form={flow.forms.programmpunkte} name="beginn" />
            <Bound form={flow.forms.programmpunkte} name="programmtitel" />
            <Bound form={flow.forms.programmpunkte} name="ortsname" />
            <Bound form={flow.forms.programmpunkte} name="spielort" />
            <Bound form={flow.forms.programmpunkte} name="programmbeschreibung" rows={3} />
          </ListEntries>
          <StepNav
            onBack={() => setStep(1)}
            onNext={() => flow.validateStep(2)}
            nextStepLabel={tx('Prüfen')}
          />
        </div>
      </WizardStep>
      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            whatHappensNext={tx('Die Veranstaltung und alle Programmpunkte werden gemeinsam angelegt.')}
          />
        )}
      </WizardStep>
      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          next={[
            { label: tx('Anmeldung erfassen'), href: '#/intents/anmeldung-erfassen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
