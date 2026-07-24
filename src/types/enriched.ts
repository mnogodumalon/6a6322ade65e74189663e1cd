import type { Bestellrunden, Einzelbestellungen } from './app';

export type EnrichedBestellrunden = Bestellrunden & {
  restaurantName: string;
};

export type EnrichedEinzelbestellungen = Einzelbestellungen & {
  bestellrundeName: string;
};
