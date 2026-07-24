import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { LivingAppsService, extractRecordId } from '@/services/livingAppsService';
import type { Bestellrunden, RestaurantsGerichte } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { Button } from '@/components/ui/button';
import { IconArrowLeft, IconTrash } from '@tabler/icons-react';
import {
  RecordView, RecordHeader, RecordKeyFacts, RecordSection, RecordField,
  RecordAttachments, RecordViewSkeleton, RecordViewEmpty,
} from '@/components/widgets/RecordView';
import { BestellrundenDialog } from '@/components/dialogs/BestellrundenDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { formEnhancements } from '@/config/form-enhancements/Bestellrunden';
import { evalComputed } from '@/config/form-enhancements/types';

export default function BestellrundenDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [record, setRecord] = useState<Bestellrunden | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [restaurantsGerichteList, setRestaurantsGerichteList] = useState<RestaurantsGerichte[]>([]);

  useEffect(() => { loadData(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [id]);

  async function loadData() {
    setLoading(true);
    try {
      const [mainData, restaurantsGerichteData] = await Promise.all([
        LivingAppsService.getBestellrunden(),
        LivingAppsService.getRestaurantsGerichte(),
      ]);
      setRestaurantsGerichteList(restaurantsGerichteData);
      setRecord(mainData.find(r => r.record_id === id) ?? null);
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdate(fields: Bestellrunden['fields']) {
    if (!record) return;
    await LivingAppsService.updateBestellrundenEntry(record.record_id, fields);
    await loadData();
    setEditing(false);
  }

  async function handleDelete() {
    if (!record) return;
    await LivingAppsService.deleteBestellrundenEntry(record.record_id);
    setDeleteOpen(false);
    navigate('/bestellrunden');
  }

  function getRestaurantsGerichteDisplayName(url?: unknown) {
    if (!url) return '—';
    const refId = extractRecordId(url);
    return restaurantsGerichteList.find(r => r.record_id === refId)?.fields.lieferzeit ?? '—';
  }

  if (loading) {
    return <RecordViewSkeleton />;
  }

  if (!record) {
    return (
      <RecordViewEmpty
        title="Eintrag nicht gefunden"
        action={
          <Button variant="ghost" onClick={() => navigate('/bestellrunden')}>
            <IconArrowLeft className="h-4 w-4 mr-1.5" />
            Zurück
          </Button>
        }
      />
    );
  }

  return (
    <RecordView
      onBack={() => navigate('/bestellrunden')}
      onEdit={() => setEditing(true)}
      backLabel="Zurück"
      editLabel="Bearbeiten"
    >
      <RecordHeader title={record.fields.titel ?? 'Bestellrunden'} />

      {(() => {
        const lookupLists: Record<string, unknown> = {
          restaurant: restaurantsGerichteList,
        };
        const fmtComputed = (k: string, n: number) =>
          /(?:kosten|preis|betrag|gesamt|netto|brutto|summe|mwst|rabatt|anzahlung|umsatz|saldo)/i.test(k)
            ? n.toLocaleString('de-DE', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2 })
            : n.toLocaleString('de-DE', { maximumFractionDigits: 2 });
        const computedFacts = Object.entries(formEnhancements.computed)
          .map(([key, formula]) => {
            const v = evalComputed(formula, record!.fields as Record<string, unknown>, { lookupLists });
            return v != null
              ? { label: key.charAt(0).toUpperCase() + key.slice(1).replace(/_/g, ' '), value: fmtComputed(key, v) }
              : null;
          })
          .filter((f): f is { label: string; value: string } => f !== null);
        return computedFacts.length > 0 ? <RecordKeyFacts items={computedFacts} /> : null;
      })()}

      <RecordSection title="Details" cols={2}>
        <RecordField label="Titel der Bestellrunde" value={record.fields.titel} format="text" />
        <RecordField label="Restaurant" value={getRestaurantsGerichteDisplayName(record.fields.restaurant)} format="text" />
        <RecordField label="Bestellschluss" value={record.fields.bestellschluss} format="datetime" />
        <RecordField label="Voraussichtliche Lieferzeit" value={record.fields.lieferdatum} format="datetime" />
        <RecordField label="Vorname des Organisators" value={record.fields.organisator_vorname} format="text" />
        <RecordField label="Nachname des Organisators" value={record.fields.organisator_nachname} format="text" />
        <RecordField label="Hinweise für die Gruppe" value={record.fields.hinweise} format="longtext" className="md:col-span-2" />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.BESTELLRUNDEN} recordId={record.record_id} />

      <div className="flex justify-end pt-2">
        <Button variant="ghost" onClick={() => setDeleteOpen(true)} className="text-destructive hover:text-destructive">
          <IconTrash className="h-4 w-4 mr-1.5" />
          Löschen
        </Button>
      </div>

      <BestellrundenDialog
        open={editing}
        onClose={() => setEditing(false)}
        onSubmit={handleUpdate}
        defaultValues={record.fields}
        recordId={record.record_id}
        restaurantsGerichteList={restaurantsGerichteList}
        enablePhotoScan={AI_PHOTO_SCAN['Bestellrunden']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Bestellrunden']}
      />

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Bestellrunden löschen"
        description="Soll dieser Eintrag wirklich gelöscht werden? Diese Aktion kann nicht rückgängig gemacht werden."
      />
    </RecordView>
  );
}
