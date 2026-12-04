import type { Anmeldungen, Programmpunkte } from './app';

export type EnrichedProgrammpunkte = Programmpunkte & {
  veranstaltungName: string;
};

export type EnrichedAnmeldungen = Anmeldungen & {
  veranstaltungName: string;
};
