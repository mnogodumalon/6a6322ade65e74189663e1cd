import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { LivingAppsService, extractRecordId } from '@/services/livingAppsService';
import type { RestaurantsGerichte } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { Button } from '@/components/ui/button';
import { IconArrowLeft, IconTrash } from '@tabler/icons-react';
import {
  RecordView, RecordHeader, RecordKeyFacts, RecordSection, RecordField,
  RecordAttachments, RecordViewSkeleton, RecordViewEmpty,
} from '@/components/widgets/RecordView';
import { RestaurantsGerichteDialog } from '@/components/dialogs/RestaurantsGerichteDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { formEnhancements } from '@/config/form-enhancements/RestaurantsGerichte';
import { evalComputed } from '@/config/form-enhancements/types';

export default function RestaurantsGerichteDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [record, setRecord] = useState<RestaurantsGerichte | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => { loadData(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [id]);

  async function loadData() {
    setLoading(true);
    try {
      const list = await LivingAppsService.getRestaurantsGerichte();
      setRecord(list.find(r => r.record_id === id) ?? null);
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdate(fields: RestaurantsGerichte['fields']) {
    if (!record) return;
    await LivingAppsService.updateRestaurantsGerichteEntry(record.record_id, fields);
    await loadData();
    setEditing(false);
  }

  async function handleDelete() {
    if (!record) return;
    await LivingAppsService.deleteRestaurantsGerichteEntry(record.record_id);
    setDeleteOpen(false);
    navigate('/restaurants-&-gerichte');
  }

  if (loading) {
    return <RecordViewSkeleton />;
  }

  if (!record) {
    return (
      <RecordViewEmpty
        title="Eintrag nicht gefunden"
        action={
          <Button variant="ghost" onClick={() => navigate('/restaurants-&-gerichte')}>
            <IconArrowLeft className="h-4 w-4 mr-1.5" />
            Zurück
          </Button>
        }
      />
    );
  }

  return (
    <RecordView
      onBack={() => navigate('/restaurants-&-gerichte')}
      onEdit={() => setEditing(true)}
      backLabel="Zurück"
      editLabel="Bearbeiten"
    >
      <RecordHeader title={record.fields.lieferzeit ?? 'Restaurants & Gerichte'} />

      {(() => {
        const lookupLists: Record<string, unknown> = {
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

      <RecordAttachments appId={APP_IDS.RESTAURANTS_GERICHTE} recordId={record.record_id} />

      <div className="flex justify-end pt-2">
        <Button variant="ghost" onClick={() => setDeleteOpen(true)} className="text-destructive hover:text-destructive">
          <IconTrash className="h-4 w-4 mr-1.5" />
          Löschen
        </Button>
      </div>

      <RestaurantsGerichteDialog
        open={editing}
        onClose={() => setEditing(false)}
        onSubmit={handleUpdate}
        defaultValues={record.fields}
        recordId={record.record_id}
        enablePhotoScan={AI_PHOTO_SCAN['RestaurantsGerichte']}
        enablePhotoLocation={AI_PHOTO_LOCATION['RestaurantsGerichte']}
      />

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Restaurants & Gerichte löschen"
        description="Soll dieser Eintrag wirklich gelöscht werden? Diese Aktion kann nicht rückgängig gemacht werden."
      />
    </RecordView>
  );
}
