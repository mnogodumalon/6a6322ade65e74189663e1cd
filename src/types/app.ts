// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export type AttachmentType = 'file' | 'note' | 'url' | 'json';
export interface Attachment {
  id: string;
  type: AttachmentType;
  label: string | null;
  value: string | null;
  active: boolean;
  createdat?: string | null;
  updatedat?: string | null;
}

export interface AttachmentInput {
  type: AttachmentType;
  label?: string;
  value: string;
  active?: boolean;
}

export interface RestaurantsGerichte {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    lieferzeit?: string;
    mindestbestellwert?: number;
    telefon?: string;
    webseite?: string;
    gericht_1_name?: string;
    gericht_1_kategorie?: LookupValue;
    gericht_1_preis?: number;
    gericht_2_name?: string;
    gericht_2_kategorie?: LookupValue;
    gericht_2_preis?: number;
    gericht_3_name?: string;
    gericht_3_kategorie?: LookupValue;
    gericht_3_preis?: number;
    gericht_4_name?: string;
    gericht_4_kategorie?: LookupValue;
    restaurant_name?: string;
    beschreibung?: string;
    gericht_4_preis?: number;
    gericht_5_name?: string;
    gericht_5_kategorie?: LookupValue;
    gericht_5_preis?: number;
    weitere_gerichte?: string;
  };
}

export interface Bestellrunden {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    titel?: string;
    restaurant?: string; // applookup -> URL zu 'RestaurantsGerichte' Record
    bestellschluss?: string; // Format: YYYY-MM-DD oder ISO String
    lieferdatum?: string; // Format: YYYY-MM-DD oder ISO String
    organisator_vorname?: string;
    organisator_nachname?: string;
    hinweise?: string;
  };
}

export interface Einzelbestellungen {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    bestellrunde?: string; // applookup -> URL zu 'Bestellrunden' Record
    vorname?: string;
    nachname?: string;
    bestellte_gerichte?: string;
    sonderwuensche?: string;
    gesamtbetrag?: number;
    zahlungsstatus?: LookupValue;
    anmerkungen?: string;
  };
}

export const APP_IDS = {
  RESTAURANTS_GERICHTE: '6a63228513eda4289665946f',
  BESTELLRUNDEN: '6a6322924f7bb5fe445735b0',
  EINZELBESTELLUNGEN: '6a6322933e1014d98f59e621',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'restaurants_&_gerichte': {
    gericht_1_kategorie: [{ key: "vorspeise", label: "Vorspeise" }, { key: "hauptgericht", label: "Hauptgericht" }, { key: "beilage", label: "Beilage" }, { key: "dessert", label: "Dessert" }, { key: "getraenk", label: "Getränk" }, { key: "sonstiges", label: "Sonstiges" }],
    gericht_2_kategorie: [{ key: "vorspeise", label: "Vorspeise" }, { key: "hauptgericht", label: "Hauptgericht" }, { key: "beilage", label: "Beilage" }, { key: "dessert", label: "Dessert" }, { key: "getraenk", label: "Getränk" }, { key: "sonstiges", label: "Sonstiges" }],
    gericht_3_kategorie: [{ key: "vorspeise", label: "Vorspeise" }, { key: "hauptgericht", label: "Hauptgericht" }, { key: "beilage", label: "Beilage" }, { key: "dessert", label: "Dessert" }, { key: "getraenk", label: "Getränk" }, { key: "sonstiges", label: "Sonstiges" }],
    gericht_4_kategorie: [{ key: "vorspeise", label: "Vorspeise" }, { key: "hauptgericht", label: "Hauptgericht" }, { key: "beilage", label: "Beilage" }, { key: "dessert", label: "Dessert" }, { key: "getraenk", label: "Getränk" }, { key: "sonstiges", label: "Sonstiges" }],
    gericht_5_kategorie: [{ key: "vorspeise", label: "Vorspeise" }, { key: "hauptgericht", label: "Hauptgericht" }, { key: "beilage", label: "Beilage" }, { key: "dessert", label: "Dessert" }, { key: "getraenk", label: "Getränk" }, { key: "sonstiges", label: "Sonstiges" }],
  },
  'einzelbestellungen': {
    zahlungsstatus: [{ key: "offen", label: "Noch nicht bezahlt" }, { key: "bar", label: "Bar bezahlt" }, { key: "ueberwiesen", label: "Überwiesen" }, { key: "sonstige", label: "Paypal / Sonstige" }],
  },
};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'restaurants_&_gerichte': {
    'lieferzeit': 'string/text',
    'mindestbestellwert': 'number',
    'telefon': 'string/tel',
    'webseite': 'string/url',
    'gericht_1_name': 'string/text',
    'gericht_1_kategorie': 'lookup/select',
    'gericht_1_preis': 'number',
    'gericht_2_name': 'string/text',
    'gericht_2_kategorie': 'lookup/select',
    'gericht_2_preis': 'number',
    'gericht_3_name': 'string/text',
    'gericht_3_kategorie': 'lookup/select',
    'gericht_3_preis': 'number',
    'gericht_4_name': 'string/text',
    'gericht_4_kategorie': 'lookup/select',
    'restaurant_name': 'string/text',
    'beschreibung': 'string/textarea',
    'gericht_4_preis': 'number',
    'gericht_5_name': 'string/text',
    'gericht_5_kategorie': 'lookup/select',
    'gericht_5_preis': 'number',
    'weitere_gerichte': 'string/textarea',
  },
  'bestellrunden': {
    'titel': 'string/text',
    'restaurant': 'applookup/select',
    'bestellschluss': 'date/datetimeminute',
    'lieferdatum': 'date/datetimeminute',
    'organisator_vorname': 'string/text',
    'organisator_nachname': 'string/text',
    'hinweise': 'string/textarea',
  },
  'einzelbestellungen': {
    'bestellrunde': 'applookup/select',
    'vorname': 'string/text',
    'nachname': 'string/text',
    'bestellte_gerichte': 'string/textarea',
    'sonderwuensche': 'string/textarea',
    'gesamtbetrag': 'number',
    'zahlungsstatus': 'lookup/radio',
    'anmerkungen': 'string/textarea',
  },
};

export const HUB_TOPOLOGY: Record<string, { field: string; entity: string }[]> = {
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateRestaurantsGerichte = StripLookup<RestaurantsGerichte['fields']>;
export type CreateBestellrunden = StripLookup<Bestellrunden['fields']>;
export type CreateEinzelbestellungen = StripLookup<Einzelbestellungen['fields']>;