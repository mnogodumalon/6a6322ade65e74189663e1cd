import type { Einzelbestellungen, Bestellrunden } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';

export interface EinzelbestellungenDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Einzelbestellungen;
  /** N:1-Ziel „Bestellrunden": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  bestellrundenList: Bestellrunden[];
  /** Klick auf die Bestellrunden-Relation → overlay.push auf dessen Detail. */
  onOpenBestellrunden?: (record: Bestellrunden) => void;
}

export function EinzelbestellungenDetails({
  record,
  bestellrundenList,
  onOpenBestellrunden,
}: EinzelbestellungenDetailsProps) {
  const bestellrundeTarget = bestellrundenList.find(r => r.record_id === extractRecordId(record.fields.bestellrunde));
  return (
    <>
      <RecordSection title="Details" cols={2}>
        <RecordField label="Vorname" value={record.fields.vorname} format="text" />
        <RecordField label="Nachname" value={record.fields.nachname} format="text" />
        <RecordField label="Bestellte Gerichte" value={record.fields.bestellte_gerichte} format="longtext" className="md:col-span-2" />
        <RecordField label="Sonderwünsche" value={record.fields.sonderwuensche} format="longtext" className="md:col-span-2" />
        <RecordField label="Gesamtbetrag (€)" value={record.fields.gesamtbetrag} format="text" />
        <RecordField label="Zahlungsstatus" value={record.fields.zahlungsstatus} format="pill" />
        <RecordField label="Weitere Anmerkungen" value={record.fields.anmerkungen} format="longtext" className="md:col-span-2" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title="Verknüpft" cols={1}>
        <RecordRelation
          label="Bestellrunde"
          name={bestellrundeTarget?.fields.titel ?? '—'}
          meta={[bestellrundeTarget?.fields.organisator_vorname, bestellrundeTarget?.fields.organisator_nachname].filter(Boolean).join(' · ') || undefined}
          onClick={bestellrundeTarget && onOpenBestellrunden ? () => onOpenBestellrunden!(bestellrundeTarget!) : undefined}
        />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.EINZELBESTELLUNGEN} recordId={record.record_id} />
    </>
  );
}
