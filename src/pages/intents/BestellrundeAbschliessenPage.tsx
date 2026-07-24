import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Bestellrunden, Einzelbestellungen } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';
import { extractRecordId } from '@/services/livingAppsService';
import { useDashboardData } from '@/hooks/useDashboardData';
import { IntentWizardShell } from '@/components/IntentWizardShell';
import { EntitySelectStep } from '@/components/EntitySelectStep';
import { BudgetTracker } from '@/components/BudgetTracker';
import { StatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import {
  IconShoppingCart,
  IconCheck,
  IconAlertTriangle,
  IconChevronLeft,
  IconCircleCheck,
} from '@tabler/icons-react';

const ZAHLUNGSSTATUS_OPTIONS = [
  { key: 'offen', label: 'Offen' },
  { key: 'bar', label: 'Bar' },
  { key: 'ueberwiesen', label: 'Überwiesen' },
  { key: 'sonstige', label: 'Paypal' },
] as const;

type ZahlungsstatusKey = 'offen' | 'bar' | 'ueberwiesen' | 'sonstige';

function formatDateTime(value: string | undefined): string {
  if (!value) return '—';
  const s = value.slice(0, 10);
  const parts = s.split('-');
  if (parts.length !== 3) return s;
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

function formatCurrency(value: number | undefined): string {
  if (value == null) return '—';
  return value.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
}

export default function BestellrundeAbschliessenPage() {
  const [searchParams] = useSearchParams();
  const { bestellrunden, einzelbestellungen, restaurantsGerichteMap, loading, error, fetchAll } =
    useDashboardData();

  // Step state — initialized from URL ?step=N
  const initialStep = Math.max(1, Math.min(3, parseInt(searchParams.get('step') ?? '1', 10)));
  const [currentStep, setCurrentStep] = useState(initialStep);

  // Selected Bestellrunde — initialized from URL ?bestellrundeId=xxx
  const initialBestellrundeId = searchParams.get('bestellrundeId') ?? null;
  const [selectedBestellrundeId, setSelectedBestellrundeId] = useState<string | null>(
    initialBestellrundeId
  );

  // Local copy of Einzelbestellungen for optimistic updates
  const [localBestellungen, setLocalBestellungen] = useState<Einzelbestellungen[]>([]);
  const [updatingIds, setUpdatingIds] = useState<Set<string>>(new Set());

  // Sync local copy whenever the fetched data changes
  useEffect(() => {
    setLocalBestellungen(einzelbestellungen);
  }, [einzelbestellungen]);

  // If bestellrundeId is in URL and we have data, jump to step 2 once loaded
  useEffect(() => {
    if (!loading && initialBestellrundeId && selectedBestellrundeId && currentStep === 1) {
      setCurrentStep(2);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

  // Derived: Einzelbestellungen for selected Bestellrunde
  const bestellungenFuerRunde = useMemo(() => {
    if (!selectedBestellrundeId) return [];
    return localBestellungen.filter(
      (eb) => extractRecordId(eb.fields.bestellrunde) === selectedBestellrundeId
    );
  }, [localBestellungen, selectedBestellrundeId]);

  // Summary stats
  const totalCount = bestellungenFuerRunde.length;
  const totalSum = useMemo(
    () => bestellungenFuerRunde.reduce((acc, eb) => acc + (eb.fields.gesamtbetrag ?? 0), 0),
    [bestellungenFuerRunde]
  );
  const paidCount = useMemo(
    () => bestellungenFuerRunde.filter((eb) => eb.fields.zahlungsstatus?.key !== 'offen').length,
    [bestellungenFuerRunde]
  );
  const paidSum = useMemo(
    () =>
      bestellungenFuerRunde
        .filter((eb) => eb.fields.zahlungsstatus?.key !== 'offen')
        .reduce((acc, eb) => acc + (eb.fields.gesamtbetrag ?? 0), 0),
    [bestellungenFuerRunde]
  );
  const offenSum = totalSum - paidSum;
  const allPaid = totalCount > 0 && paidCount === totalCount;

  const selectedBestellrunde: Bestellrunden | undefined = bestellrunden.find(
    (b) => b.record_id === selectedBestellrundeId
  );

  const restaurantName = useMemo(() => {
    if (!selectedBestellrunde?.fields.restaurant) return '—';
    const id = extractRecordId(selectedBestellrunde.fields.restaurant);
    if (!id) return '—';
    return restaurantsGerichteMap.get(id)?.fields.restaurant_name ?? '—';
  }, [selectedBestellrunde, restaurantsGerichteMap]);

  // Handle step 1 selection
  const handleSelectBestellrunde = (id: string) => {
    setSelectedBestellrundeId(id);
    setCurrentStep(2);
  };

  // Handle inline status update (optimistic)
  const handleStatusUpdate = async (record: Einzelbestellungen, newStatus: ZahlungsstatusKey) => {
    const id = record.record_id;
    // Optimistic update
    setLocalBestellungen((prev) =>
      prev.map((eb) =>
        eb.record_id === id
          ? {
              ...eb,
              fields: {
                ...eb.fields,
                zahlungsstatus: {
                  key: newStatus,
                  label:
                    ZAHLUNGSSTATUS_OPTIONS.find((o) => o.key === newStatus)?.label ?? newStatus,
                },
              },
            }
          : eb
      )
    );
    setUpdatingIds((prev) => new Set(prev).add(id));
    try {
      await LivingAppsService.updateEinzelbestellungenEntry(id, { zahlungsstatus: newStatus });
      await fetchAll();
    } catch {
      // Revert on error
      await fetchAll();
    } finally {
      setUpdatingIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  };

  // Reset wizard
  const handleReset = () => {
    setSelectedBestellrundeId(null);
    setCurrentStep(1);
  };

  const steps = [
    { label: 'Bestellrunde' },
    { label: 'Zahlungen' },
    { label: 'Abschluss' },
  ];

  return (
    <IntentWizardShell
      title="Bestellrunde abschließen"
      subtitle="Zahlungsstatus prüfen und Bestellrunde abschließen"
      steps={steps}
      currentStep={currentStep}
      onStepChange={setCurrentStep}
      loading={loading}
      error={error}
      onRetry={fetchAll}
    >
      {/* ── Step 1: Bestellrunde auswählen ── */}
      {currentStep === 1 && (
        <div className="space-y-4">
          <div className="rounded-2xl border bg-card p-5">
            <h2 className="text-base font-semibold mb-1">Welche Bestellrunde möchtest du abschließen?</h2>
            <p className="text-sm text-muted-foreground mb-4">
              Wähle eine Bestellrunde aus, um den Zahlungsstatus der Teilnehmer zu prüfen.
            </p>
            <EntitySelectStep
              items={bestellrunden.map((b) => ({
                id: b.record_id,
                title: b.fields.titel ?? '(kein Titel)',
                subtitle: `Org: ${b.fields.organisator_vorname ?? ''} ${b.fields.organisator_nachname ?? ''}`.trim().replace(/^Org:\s*$/, 'Kein Organisator'),
                icon: <IconShoppingCart size={20} className="text-primary" />,
                stats: [
                  {
                    label: 'Lieferdatum',
                    value: b.fields.lieferdatum ? formatDateTime(b.fields.lieferdatum) : '—',
                  },
                  {
                    label: 'Bestellschluss',
                    value: b.fields.bestellschluss ? formatDateTime(b.fields.bestellschluss) : '—',
                  },
                ],
              }))}
              onSelect={handleSelectBestellrunde}
              searchPlaceholder="Bestellrunde suchen..."
              emptyIcon={<IconShoppingCart size={36} />}
              emptyText="Keine Bestellrunden gefunden."
            />
          </div>
        </div>
      )}

      {/* ── Step 2: Zahlungsstatus prüfen ── */}
      {currentStep === 2 && selectedBestellrunde && (
        <div className="space-y-4">
          {/* Context header */}
          <div className="rounded-2xl border bg-card p-5">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground mb-0.5">Bestellrunde</p>
                <h2 className="text-base font-semibold truncate">
                  {selectedBestellrunde.fields.titel ?? '(kein Titel)'}
                </h2>
                <p className="text-sm text-muted-foreground mt-0.5">
                  {selectedBestellrunde.fields.organisator_vorname}{' '}
                  {selectedBestellrunde.fields.organisator_nachname}
                  {selectedBestellrunde.fields.lieferdatum && (
                    <> &middot; Lieferung: {formatDateTime(selectedBestellrunde.fields.lieferdatum)}</>
                  )}
                </p>
              </div>
              <div className="flex gap-4 text-sm shrink-0">
                <div className="text-center">
                  <p className="text-2xl font-bold text-foreground">{totalCount}</p>
                  <p className="text-xs text-muted-foreground">Bestellungen</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-foreground">{formatCurrency(totalSum)}</p>
                  <p className="text-xs text-muted-foreground">Gesamtsumme</p>
                </div>
              </div>
            </div>
          </div>

          {/* Payment progress */}
          <BudgetTracker
            budget={totalCount}
            booked={paidCount}
            label={`Bezahlt: ${paidCount} von ${totalCount}`}
            showRemaining={false}
          />

          {/* Running totals */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border bg-card p-4">
              <p className="text-xs text-muted-foreground mb-1">Bezahlt</p>
              <p className="text-lg font-bold text-green-600">{formatCurrency(paidSum)}</p>
            </div>
            <div className="rounded-xl border bg-card p-4">
              <p className="text-xs text-muted-foreground mb-1">Ausstehend</p>
              <p className="text-lg font-bold text-amber-600">{formatCurrency(offenSum)}</p>
            </div>
          </div>

          {/* Individual orders */}
          {bestellungenFuerRunde.length === 0 ? (
            <div className="rounded-2xl border bg-card p-8 text-center text-muted-foreground">
              <IconShoppingCart size={36} className="mx-auto mb-3 opacity-30" />
              <p className="text-sm">Keine Einzelbestellungen für diese Bestellrunde gefunden.</p>
            </div>
          ) : (
            <div className="rounded-2xl border bg-card overflow-hidden">
              <div className="px-5 py-3 border-b bg-secondary/40">
                <p className="text-sm font-semibold">Einzelbestellungen</p>
              </div>
              <div className="divide-y">
                {bestellungenFuerRunde.map((eb) => {
                  const currentKey = (eb.fields.zahlungsstatus?.key ?? 'offen') as ZahlungsstatusKey;
                  const isUpdating = updatingIds.has(eb.record_id);
                  return (
                    <div key={eb.record_id} className="p-4 space-y-3">
                      {/* Name + amount + status */}
                      <div className="flex items-start justify-between gap-3 flex-wrap">
                        <div className="min-w-0">
                          <p className="font-medium text-sm truncate">
                            {eb.fields.vorname} {eb.fields.nachname}
                          </p>
                          {eb.fields.bestellte_gerichte && (
                            <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                              {eb.fields.bestellte_gerichte}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-sm font-semibold">
                            {formatCurrency(eb.fields.gesamtbetrag)}
                          </span>
                          <StatusBadge
                            statusKey={currentKey}
                            label={eb.fields.zahlungsstatus?.label ?? 'Offen'}
                          />
                        </div>
                      </div>
                      {/* Inline status selector */}
                      <div className="flex gap-2 flex-wrap">
                        {ZAHLUNGSSTATUS_OPTIONS.map((opt) => {
                          const isActive = currentKey === opt.key;
                          return (
                            <button
                              key={opt.key}
                              disabled={isUpdating}
                              onClick={() => handleStatusUpdate(eb, opt.key)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                                isActive
                                  ? opt.key === 'offen'
                                    ? 'bg-amber-100 text-amber-700 border-amber-300'
                                    : 'bg-green-100 text-green-700 border-green-300'
                                  : 'bg-card text-muted-foreground border-border hover:bg-accent'
                              } ${isUpdating ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                            >
                              {isActive && !isUpdating && (
                                <IconCheck size={11} stroke={2.5} className="inline mr-1 -mt-0.5" />
                              )}
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Navigation */}
          <div className="flex items-center justify-between gap-3 pt-2">
            <Button
              variant="outline"
              onClick={() => setCurrentStep(1)}
              className="gap-2"
            >
              <IconChevronLeft size={16} stroke={2} />
              Zurück
            </Button>
            <div className="flex gap-3">
              {!allPaid && (
                <Button
                  variant="outline"
                  onClick={() => setCurrentStep(3)}
                  className="text-amber-700 border-amber-300 hover:bg-amber-50"
                >
                  <IconAlertTriangle size={16} stroke={2} className="mr-2" />
                  Trotzdem fortfahren
                </Button>
              )}
              <Button
                onClick={() => setCurrentStep(3)}
                disabled={!allPaid && false}
                className={allPaid ? '' : 'opacity-70'}
              >
                <IconCheck size={16} stroke={2} className="mr-2" />
                {allPaid ? 'Abschließen' : 'Weiter'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── Step 3: Abschluss & Zusammenfassung ── */}
      {currentStep === 3 && selectedBestellrunde && (
        <div className="space-y-5">
          {/* Success banner */}
          <div className="rounded-2xl border border-green-200 bg-green-50 p-6 text-center">
            <div className="w-14 h-14 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-3">
              <IconCircleCheck size={32} stroke={1.5} className="text-green-600" />
            </div>
            <h2 className="text-lg font-bold text-green-800 mb-1">Bestellrunde abgeschlossen!</h2>
            <p className="text-sm text-green-700">
              Alle Zahlungen wurden geprüft und die Runde ist bereit zum Abschließen.
            </p>
          </div>

          {/* Summary card */}
          <div className="rounded-2xl border bg-card overflow-hidden">
            <div className="px-5 py-4 border-b bg-secondary/40">
              <p className="text-sm font-semibold">Zusammenfassung</p>
            </div>
            <div className="p-5 space-y-3">
              <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                <span className="text-muted-foreground">Bestellrunde</span>
                <span className="font-medium truncate">
                  {selectedBestellrunde.fields.titel ?? '(kein Titel)'}
                </span>

                <span className="text-muted-foreground">Restaurant</span>
                <span className="font-medium truncate">{restaurantName}</span>

                <span className="text-muted-foreground">Lieferdatum</span>
                <span className="font-medium">
                  {formatDateTime(selectedBestellrunde.fields.lieferdatum)}
                </span>

                <span className="text-muted-foreground">Bestellschluss</span>
                <span className="font-medium">
                  {formatDateTime(selectedBestellrunde.fields.bestellschluss)}
                </span>

                <span className="text-muted-foreground">Anzahl Bestellungen</span>
                <span className="font-medium">{totalCount}</span>

                <span className="text-muted-foreground">Gesamtsumme</span>
                <span className="font-bold text-foreground">{formatCurrency(totalSum)}</span>

                <span className="text-muted-foreground">Bezahlt</span>
                <span className="font-medium text-green-600">{formatCurrency(paidSum)}</span>

                <span className="text-muted-foreground">Ausstehend</span>
                <span className={`font-medium ${offenSum > 0 ? 'text-amber-600' : 'text-muted-foreground'}`}>
                  {formatCurrency(offenSum)}
                </span>
              </div>
            </div>
          </div>

          {/* Individual orders list */}
          {bestellungenFuerRunde.length > 0 && (
            <div className="rounded-2xl border bg-card overflow-hidden">
              <div className="px-5 py-3 border-b bg-secondary/40">
                <p className="text-sm font-semibold">Einzelne Bestellungen</p>
              </div>
              <div className="divide-y">
                {bestellungenFuerRunde.map((eb) => {
                  const statusKey = eb.fields.zahlungsstatus?.key ?? 'offen';
                  return (
                    <div
                      key={eb.record_id}
                      className="flex items-center justify-between gap-3 px-5 py-3 flex-wrap"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-sm truncate">
                          {eb.fields.vorname} {eb.fields.nachname}
                        </p>
                        {eb.fields.bestellte_gerichte && (
                          <p className="text-xs text-muted-foreground line-clamp-1">
                            {eb.fields.bestellte_gerichte}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-sm font-semibold">
                          {formatCurrency(eb.fields.gesamtbetrag)}
                        </span>
                        <StatusBadge
                          statusKey={statusKey}
                          label={eb.fields.zahlungsstatus?.label ?? 'Offen'}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Button
              variant="outline"
              onClick={() => setCurrentStep(2)}
              className="gap-2 sm:w-auto w-full"
            >
              <IconChevronLeft size={16} stroke={2} />
              Zurück zu Zahlungen
            </Button>
            <div className="flex gap-3 flex-1 justify-end">
              <Button variant="outline" onClick={handleReset} className="gap-2">
                <IconShoppingCart size={16} stroke={2} />
                Neue Bestellrunde
              </Button>
              <a href="#/">
                <Button className="gap-2">
                  <IconCheck size={16} stroke={2} />
                  Zurück zum Dashboard
                </Button>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Fallback if no bestellrunde selected but step > 1 */}
      {currentStep > 1 && !selectedBestellrunde && !loading && (
        <div className="rounded-2xl border bg-card p-8 text-center text-muted-foreground">
          <p className="text-sm mb-3">Keine Bestellrunde ausgewählt. Bitte gehe zurück zu Schritt 1.</p>
          <Button variant="outline" onClick={() => setCurrentStep(1)}>
            <IconChevronLeft size={16} stroke={2} className="mr-2" />
            Zurück zu Schritt 1
          </Button>
        </div>
      )}
    </IntentWizardShell>
  );
}
