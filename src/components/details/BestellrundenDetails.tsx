import type { Bestellrunden, RestaurantsGerichte, Einzelbestellungen } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { SatelliteSection } from '@/components/SatelliteSection';

export interface BestellrundenDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Bestellrunden;
  /** N:1-Ziel „RestaurantsGerichte": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  restaurantsGerichteList: RestaurantsGerichte[];
  /** Klick auf die RestaurantsGerichte-Relation → overlay.push auf dessen Detail. */
  onOpenRestaurantsGerichte?: (record: RestaurantsGerichte) => void;
  /** 1:N „Einzelbestellungen": VOLLE Liste — der Block filtert auf diesen Record. */
  einzelbestellungenList: Einzelbestellungen[];
  /** Zeilen-Klick → overlay.push auf das Einzelbestellungen-Detail (nie der Edit-Dialog). */
  onOpenEinzelbestellungen: (record: Einzelbestellungen) => void;
  /** Kontextuelles „+": öffnet den Einzelbestellungen-Dialog mit diesem Record vorgesetzt. */
  onAddEinzelbestellungen: () => void;
}

export function BestellrundenDetails({
  record,
  restaurantsGerichteList,
  onOpenRestaurantsGerichte,
  einzelbestellungenList,
  onOpenEinzelbestellungen,
  onAddEinzelbestellungen,
}: BestellrundenDetailsProps) {
  const restaurantTarget = restaurantsGerichteList.find(r => r.record_id === extractRecordId(record.fields.restaurant));
  return (
    <>
      <RecordSection title="Details" cols={2}>
        <RecordField label="Titel der Bestellrunde" value={record.fields.titel} format="text" />
        <RecordField label="Bestellschluss" value={record.fields.bestellschluss} format="datetime" />
        <RecordField label="Voraussichtliche Lieferzeit" value={record.fields.lieferdatum} format="datetime" />
        <RecordField label="Vorname des Organisators" value={record.fields.organisator_vorname} format="text" />
        <RecordField label="Nachname des Organisators" value={record.fields.organisator_nachname} format="text" />
        <RecordField label="Hinweise für die Gruppe" value={record.fields.hinweise} format="longtext" className="md:col-span-2" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title="Verknüpft" cols={1}>
        <RecordRelation
          label="Restaurant"
          name={restaurantTarget?.fields.lieferzeit ?? '—'}
          meta={[restaurantTarget?.fields.telefon].filter(Boolean).join(' · ') || undefined}
          onClick={restaurantTarget && onOpenRestaurantsGerichte ? () => onOpenRestaurantsGerichte!(restaurantTarget!) : undefined}
        />
      </RecordSection>

      <SatelliteSection
        title="Einzelbestellungen"
        items={einzelbestellungenList.filter(r => extractRecordId(r.fields.bestellrunde) === record.record_id)}
        map={r => ({ name: r.fields.vorname ?? 'Einzelbestellungen', meta: undefined })}
        onOpen={onOpenEinzelbestellungen}
        onAdd={onAddEinzelbestellungen}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.BESTELLRUNDEN} recordId={record.record_id} />
    </>
  );
}
