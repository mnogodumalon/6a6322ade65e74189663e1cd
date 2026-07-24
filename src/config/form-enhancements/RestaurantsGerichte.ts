// Auto-generated. Per-entity form-enhancements config for "Restaurants & Gerichte".
// The sandbox sub-agent (Step 0) may overwrite this file with a richer config.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: [
    'restaurant_name',
    'lieferzeit',
    'mindestbestellwert',
    'telefon',
    'webseite',
    'gericht_1_name',
    'gericht_1_kategorie',
    'gericht_1_preis',
    'gericht_2_name',
    'gericht_2_kategorie',
    'gericht_2_preis',
    'gericht_3_name',
    'gericht_3_kategorie',
    'gericht_3_preis',
    'gericht_4_name',
    'gericht_4_kategorie',
    'gericht_4_preis',
    'gericht_5_name',
    'gericht_5_kategorie',
    'gericht_5_preis',
    'beschreibung',
    'weitere_gerichte',
  ],
  defaults: {},
  computed: {},
};

// Build-time-populated field dependencies for MODUS-2 arrow functions in
// `computed`. The sub-agent leaves this empty; scripts/parse-formulas.mjs
// fills it after Step 0 by regex-extracting ctx.* calls from each function
// body. The dialog feeds these into classifyComputed so MODUS-2 entries get
// inline anchors instead of always landing in the aggregate section.
export const computedDeps: Record<string, string[]> = {};

// Build-time-populated applookup (ownKey → lookupKey) pairs found in MODUS-2
// arrow functions. Filled by scripts/parse-formulas.mjs from regex matches
// on `ctx.applookup('x','y')` and `ctx.applookupAny('x','y')`. The dialog
// merges this with MODUS-1 refs extracted at render time, so every numeric
// field the formula pulls from a selected lookup is surfaced as an inline
// hint next to the lookup combobox.
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
