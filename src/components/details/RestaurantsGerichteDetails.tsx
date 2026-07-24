import type { RestaurantsGerichte, Bestellrunden } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { SatelliteSection } from '@/components/SatelliteSection';

export interface RestaurantsGerichteDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: RestaurantsGerichte;
  /** 1:N „Bestellrunden": VOLLE Liste — der Block filtert auf diesen Record. */
  bestellrundenList: Bestellrunden[];
  /** Zeilen-Klick → overlay.push auf das Bestellrunden-Detail (nie der Edit-Dialog). */
  onOpenBestellrunden: (record: Bestellrunden) => void;
  /** Kontextuelles „+": öffnet den Bestellrunden-Dialog mit diesem Record vorgesetzt. */
  onAddBestellrunden: () => void;
}

export function RestaurantsGerichteDetails({
  record,
  bestellrundenList,
  onOpenBestellrunden,
  onAddBestellrunden,
}: RestaurantsGerichteDetailsProps) {
  return (
    <>
      <RecordSection title="Details" cols={2}>
        <RecordField label="Lieferzeit (in Minuten)" value={record.fields.lieferzeit} format="text" />
        <RecordField label="Mindestbestellwert (€)" value={record.fields.mindestbestellwert} format="text" />
        <RecordField label="Telefonnummer" value={record.fields.telefon} format="text" />
        <RecordField label="Webseite" value={record.fields.webseite} format="url" />
        <RecordField label="Gericht 1 – Name" value={record.fields.gericht_1_name} format="text" />
        <RecordField label="Gericht 1 – Kategorie" value={record.fields.gericht_1_kategorie} format="pill" />
        <RecordField label="Gericht 1 – Preis (€)" value={record.fields.gericht_1_preis} format="text" />
        <RecordField label="Gericht 2 – Name" value={record.fields.gericht_2_name} format="text" />
        <RecordField label="Gericht 2 – Kategorie" value={record.fields.gericht_2_kategorie} format="pill" />
        <RecordField label="Gericht 2 – Preis (€)" value={record.fields.gericht_2_preis} format="text" />
        <RecordField label="Gericht 3 – Name" value={record.fields.gericht_3_name} format="text" />
        <RecordField label="Gericht 3 – Kategorie" value={record.fields.gericht_3_kategorie} format="pill" />
        <RecordField label="Gericht 3 – Preis (€)" value={record.fields.gericht_3_preis} format="text" />
        <RecordField label="Gericht 4 – Name" value={record.fields.gericht_4_name} format="text" />
        <RecordField label="Gericht 4 – Kategorie" value={record.fields.gericht_4_kategorie} format="pill" />
        <RecordField label="Restaurantname" value={record.fields.restaurant_name} format="text" />
        <RecordField label="Beschreibung" value={record.fields.beschreibung} format="longtext" className="md:col-span-2" />
        <RecordField label="Gericht 4 – Preis (€)" value={record.fields.gericht_4_preis} format="text" />
        <RecordField label="Gericht 5 – Name" value={record.fields.gericht_5_name} format="text" />
        <RecordField label="Gericht 5 – Kategorie" value={record.fields.gericht_5_kategorie} format="pill" />
        <RecordField label="Gericht 5 – Preis (€)" value={record.fields.gericht_5_preis} format="text" />
        <RecordField label="Weitere Gerichte (Freitext)" value={record.fields.weitere_gerichte} format="longtext" className="md:col-span-2" />
      </RecordSection>

      <SatelliteSection
        title="Bestellrunden"
        items={bestellrundenList.filter(r => extractRecordId(r.fields.restaurant) === record.record_id)}
        map={r => ({ name: r.fields.titel ?? 'Bestellrunden', meta: r.fields.bestellschluss })}
        onOpen={onOpenBestellrunden}
        onAdd={onAddBestellrunden}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.RESTAURANTS_GERICHTE} recordId={record.record_id} />
    </>
  );
}
