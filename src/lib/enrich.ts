import type { EnrichedBestellrunden, EnrichedEinzelbestellungen } from '@/types/enriched';
import type { Bestellrunden, Einzelbestellungen, RestaurantsGerichte } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => String(r.fields[f] ?? '')).join(' ').trim();
}

interface BestellrundenMaps {
  restaurantsGerichteMap: Map<string, RestaurantsGerichte>;
}

export function enrichBestellrunden(
  bestellrunden: Bestellrunden[],
  maps: BestellrundenMaps
): EnrichedBestellrunden[] {
  return bestellrunden.map(r => ({
    ...r,
    restaurantName: resolveDisplay(r.fields.restaurant, maps.restaurantsGerichteMap, 'lieferzeit'),
  }));
}

interface EinzelbestellungenMaps {
  bestellrundenMap: Map<string, Bestellrunden>;
}

export function enrichEinzelbestellungen(
  einzelbestellungen: Einzelbestellungen[],
  maps: EinzelbestellungenMaps
): EnrichedEinzelbestellungen[] {
  return einzelbestellungen.map(r => ({
    ...r,
    bestellrundeName: resolveDisplay(r.fields.bestellrunde, maps.bestellrundenMap, 'titel'),
  }));
}
