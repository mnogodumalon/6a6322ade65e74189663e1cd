import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { IntentWizardShell } from '@/components/IntentWizardShell';
import { EntitySelectStep } from '@/components/EntitySelectStep';
import { BudgetTracker } from '@/components/BudgetTracker';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useDashboardData } from '@/hooks/useDashboardData';
import { LivingAppsService, createRecordUrl, extractRecordId } from '@/services/livingAppsService';
import { APP_IDS } from '@/types/app';
import type { RestaurantsGerichte, Bestellrunden } from '@/types/app';
import {
  IconToolsKitchen2,
  IconChefHat,
  IconPlus,
  IconTrash,
  IconCircleCheck,
  IconArrowRight,
  IconClock,
  IconCurrencyEuro,
} from '@tabler/icons-react';

// ─── Types ───────────────────────────────────────────────────────────────────

interface OrderRow {
  id: string;
  vorname: string;
  nachname: string;
  bestellte_gerichte: string;
  sonderwuensche: string;
  gesamtbetrag: string;
  zahlungsstatus: 'offen' | 'bar' | 'ueberwiesen' | 'sonstige';
  submitting: boolean;
  submitted: boolean;
}

const ZAHLUNGSSTATUS_LABELS: Record<string, string> = {
  offen: 'Noch nicht bezahlt',
  bar: 'Bar bezahlt',
  ueberwiesen: 'Überwiesen',
  sonstige: 'Paypal / Sonstige',
};

function newRow(): OrderRow {
  return {
    id: crypto.randomUUID(),
    vorname: '',
    nachname: '',
    bestellte_gerichte: '',
    sonderwuensche: '',
    gesamtbetrag: '',
    zahlungsstatus: 'offen',
    submitting: false,
    submitted: false,
  };
}

// ─── Dish Panel ───────────────────────────────────────────────────────────────

function DishPanel({ restaurant }: { restaurant: RestaurantsGerichte }) {
  const dishes = [
    { name: restaurant.fields.gericht_1_name, preis: restaurant.fields.gericht_1_preis },
    { name: restaurant.fields.gericht_2_name, preis: restaurant.fields.gericht_2_preis },
    { name: restaurant.fields.gericht_3_name, preis: restaurant.fields.gericht_3_preis },
    { name: restaurant.fields.gericht_4_name, preis: restaurant.fields.gericht_4_preis },
    { name: restaurant.fields.gericht_5_name, preis: restaurant.fields.gericht_5_preis },
  ].filter(d => d.name);

  if (dishes.length === 0) {
    return (
      <div className="rounded-xl border bg-secondary/50 p-4 text-sm text-muted-foreground flex items-center gap-2">
        <IconToolsKitchen2 size={16} />
        Keine Gerichte hinterlegt
      </div>
    );
  }

  return (
    <div className="rounded-xl border bg-secondary/50 p-4 space-y-2">
      <div className="flex items-center gap-2 mb-3">
        <IconChefHat size={16} className="text-primary" />
        <span className="text-sm font-semibold">Speisekarte</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {dishes.map((d, i) => (
          <div key={i} className="flex items-center justify-between bg-card rounded-lg px-3 py-2 text-sm border">
            <span className="truncate min-w-0 mr-2">{d.name}</span>
            {d.preis != null && (
              <span className="shrink-0 font-semibold text-primary">
                €{d.preis.toFixed(2)}
              </span>
            )}
          </div>
        ))}
      </div>
      {restaurant.fields.weitere_gerichte && (
        <p className="text-xs text-muted-foreground pt-1">
          Weitere: {restaurant.fields.weitere_gerichte}
        </p>
      )}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function BestellrundeStartenPage() {
  const [searchParams] = useSearchParams();
  const { restaurantsGerichte, bestellrunden, loading, error, fetchAll } = useDashboardData();

  // Step state — initialized from URL param
  const urlStep = parseInt(searchParams.get('step') ?? '1', 10);
  const [step, setStep] = useState<number>(isNaN(urlStep) || urlStep < 1 || urlStep > 4 ? 1 : urlStep);

  // Selection state
  const [selectedRestaurant, setSelectedRestaurant] = useState<RestaurantsGerichte | null>(null);
  const [createdBestellrunde, setCreatedBestellrunde] = useState<Bestellrunden | null>(null);

  // Step 2 form fields
  const [formTitel, setFormTitel] = useState('');
  const [formBestellschluss, setFormBestellschluss] = useState('');
  const [formLieferdatum, setFormLieferdatum] = useState('');
  const [formOrgVorname, setFormOrgVorname] = useState('');
  const [formOrgNachname, setFormOrgNachname] = useState('');
  const [formHinweise, setFormHinweise] = useState('');
  const [step2Submitting, setStep2Submitting] = useState(false);
  const [step2Error, setStep2Error] = useState<string | null>(null);

  // Step 3 order rows
  const [orderRows, setOrderRows] = useState<OrderRow[]>([newRow()]);
  const [done, setDone] = useState(false);

  // Deep-link: ?bestellrundeId=xxx jumps to step 3 with a pre-existing round
  useEffect(() => {
    const bestellrundeId = searchParams.get('bestellrundeId');
    if (!bestellrundeId || loading) return;

    const runde = bestellrunden.find(r => r.record_id === bestellrundeId);
    if (!runde) return;

    // Find the linked restaurant
    const restaurantId = extractRecordId(runde.fields.restaurant);
    const restaurant = restaurantId
      ? restaurantsGerichte.find(r => r.record_id === restaurantId) ?? null
      : null;

    setCreatedBestellrunde(runde);
    setSelectedRestaurant(restaurant);
    setStep(3);
  // Only run when data loads for the first time
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

  // Running totals for step 3
  const totalBestellungen = useMemo(
    () => orderRows.filter(r => r.submitted).length,
    [orderRows]
  );
  const totalBetrag = useMemo(
    () =>
      orderRows
        .filter(r => r.submitted)
        .reduce((sum, r) => sum + (parseFloat(r.gesamtbetrag) || 0), 0),
    [orderRows]
  );
  // Also count live (not yet submitted) betrag
  const liveBetrag = useMemo(
    () =>
      orderRows.reduce((sum, r) => sum + (parseFloat(r.gesamtbetrag) || 0), 0),
    [orderRows]
  );

  // ── Step 2 submit ──────────────────────────────────────────────────────────

  const handleStep2Submit = async () => {
    if (!selectedRestaurant) return;
    if (!formTitel || !formBestellschluss || !formLieferdatum || !formOrgVorname || !formOrgNachname) {
      setStep2Error('Bitte alle Pflichtfelder ausfüllen.');
      return;
    }
    setStep2Submitting(true);
    setStep2Error(null);
    try {
      await LivingAppsService.createBestellrundenEntry({
        titel: formTitel,
        restaurant: createRecordUrl(APP_IDS.RESTAURANTS_GERICHTE, selectedRestaurant.record_id),
        bestellschluss: formBestellschluss,
        lieferdatum: formLieferdatum,
        organisator_vorname: formOrgVorname,
        organisator_nachname: formOrgNachname,
        hinweise: formHinweise || undefined,
      });
      await fetchAll();
      // Find the newly created round by title + restaurant (most recent)
      const fresh = await LivingAppsService.getBestellrunden();
      const matching = fresh
        .filter(
          r =>
            r.fields.titel === formTitel &&
            extractRecordId(r.fields.restaurant) === selectedRestaurant.record_id
        )
        .sort((a, b) => (b.createdat > a.createdat ? 1 : -1));
      if (matching.length > 0) {
        setCreatedBestellrunde(matching[0]);
      }
      setStep(3);
    } catch (err) {
      setStep2Error(err instanceof Error ? err.message : 'Fehler beim Anlegen der Bestellrunde');
    } finally {
      setStep2Submitting(false);
    }
  };

  // ── Step 3 row helpers ─────────────────────────────────────────────────────

  const updateRow = (id: string, patch: Partial<OrderRow>) => {
    setOrderRows(rows => rows.map(r => (r.id === id ? { ...r, ...patch } : r)));
  };

  const removeRow = (id: string) => {
    setOrderRows(rows => rows.filter(r => r.id !== id));
  };

  const submitRow = async (row: OrderRow) => {
    if (!createdBestellrunde) return;
    if (!row.vorname || !row.nachname || !row.bestellte_gerichte) return;
    updateRow(row.id, { submitting: true });
    try {
      await LivingAppsService.createEinzelbestellungenEntry({
        bestellrunde: createRecordUrl(APP_IDS.BESTELLRUNDEN, createdBestellrunde.record_id),
        vorname: row.vorname,
        nachname: row.nachname,
        bestellte_gerichte: row.bestellte_gerichte,
        sonderwuensche: row.sonderwuensche || undefined,
        gesamtbetrag: row.gesamtbetrag ? parseFloat(row.gesamtbetrag) : undefined,
        zahlungsstatus: row.zahlungsstatus,
      });
      updateRow(row.id, { submitting: false, submitted: true });
    } catch (err) {
      updateRow(row.id, { submitting: false });
      alert(err instanceof Error ? err.message : 'Fehler beim Speichern der Bestellung');
    }
  };

  const handleFinish = () => {
    setDone(true);
    setStep(4);
  };

  const handleReset = () => {
    setSelectedRestaurant(null);
    setCreatedBestellrunde(null);
    setFormTitel('');
    setFormBestellschluss('');
    setFormLieferdatum('');
    setFormOrgVorname('');
    setFormOrgNachname('');
    setFormHinweise('');
    setStep2Error(null);
    setOrderRows([newRow()]);
    setDone(false);
    setStep(1);
  };

  // ── Render ─────────────────────────────────────────────────────────────────

  const steps = [
    { label: 'Restaurant' },
    { label: 'Bestellrunde' },
    { label: 'Bestellungen' },
    { label: 'Fertig' },
  ];

  return (
    <IntentWizardShell
      title="Bestellrunde starten"
      subtitle="Wähle ein Restaurant, lege die Runde an und erfasse die Bestellungen."
      steps={steps}
      currentStep={step}
      onStepChange={setStep}
      loading={loading}
      error={error}
      onRetry={fetchAll}
    >
      {/* ── Step 1: Restaurant auswählen ─────────────────────────────────── */}
      {step === 1 && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold">Restaurant auswählen</h2>
          <p className="text-sm text-muted-foreground">
            Wähle das Restaurant aus, bei dem die Gruppe bestellen möchte.
          </p>
          <EntitySelectStep
            searchPlaceholder="Restaurant suchen..."
            emptyIcon={<IconToolsKitchen2 size={32} />}
            emptyText="Keine Restaurants gefunden."
            items={restaurantsGerichte.map(r => ({
              id: r.record_id,
              title: r.fields.restaurant_name ?? '(kein Name)',
              subtitle: r.fields.beschreibung,
              stats: [
                {
                  label: 'Lieferzeit',
                  value: r.fields.lieferzeit ?? '—',
                },
                {
                  label: 'MBW',
                  value:
                    r.fields.mindestbestellwert != null
                      ? `€${r.fields.mindestbestellwert.toFixed(2)}`
                      : '—',
                },
              ],
              icon: <IconChefHat size={20} className="text-primary" />,
            }))}
            onSelect={(id) => {
              const restaurant = restaurantsGerichte.find(r => r.record_id === id) ?? null;
              setSelectedRestaurant(restaurant);
            }}
          />
          {selectedRestaurant && (
            <div className="pt-2 flex justify-end">
              <Button onClick={() => setStep(2)} className="gap-2">
                Weiter
                <IconArrowRight size={16} stroke={2} />
              </Button>
            </div>
          )}
        </div>
      )}

      {/* ── Step 2: Bestellrunde anlegen ─────────────────────────────────── */}
      {step === 2 && selectedRestaurant && (
        <div className="space-y-5">
          {/* Context header */}
          <div className="flex items-center gap-3 p-4 rounded-xl border bg-secondary/50">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
              <IconChefHat size={20} className="text-primary" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">Ausgewähltes Restaurant</p>
              <p className="font-semibold truncate">
                {selectedRestaurant.fields.restaurant_name ?? '(kein Name)'}
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="ml-auto shrink-0 text-muted-foreground"
              onClick={() => setStep(1)}
            >
              Ändern
            </Button>
          </div>

          {/* Speisekarte */}
          <DishPanel restaurant={selectedRestaurant} />

          {/* Form */}
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Bestellrunde anlegen</h2>

            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium mb-1 block">
                  Titel <span className="text-destructive">*</span>
                </label>
                <Input
                  placeholder="z.B. Mittagessen Freitag"
                  value={formTitel}
                  onChange={e => setFormTitel(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium mb-1 block">
                    Bestellschluss <span className="text-destructive">*</span>
                  </label>
                  <div className="relative">
                    <IconClock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                    <Input
                      type="datetime-local"
                      className="pl-9"
                      value={formBestellschluss}
                      onChange={e => setFormBestellschluss(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">
                    Lieferdatum <span className="text-destructive">*</span>
                  </label>
                  <div className="relative">
                    <IconClock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                    <Input
                      type="datetime-local"
                      className="pl-9"
                      value={formLieferdatum}
                      onChange={e => setFormLieferdatum(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium mb-1 block">
                    Vorname Organisator <span className="text-destructive">*</span>
                  </label>
                  <Input
                    placeholder="Vorname"
                    value={formOrgVorname}
                    onChange={e => setFormOrgVorname(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">
                    Nachname Organisator <span className="text-destructive">*</span>
                  </label>
                  <Input
                    placeholder="Nachname"
                    value={formOrgNachname}
                    onChange={e => setFormOrgNachname(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium mb-1 block">Hinweise (optional)</label>
                <textarea
                  placeholder="Hinweise für die Teilnehmer..."
                  value={formHinweise}
                  onChange={e => setFormHinweise(e.target.value)}
                  rows={3}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
                />
              </div>
            </div>

            {step2Error && (
              <p className="text-sm text-destructive bg-destructive/10 rounded-lg px-3 py-2">
                {step2Error}
              </p>
            )}

            <div className="flex justify-between pt-2">
              <Button variant="outline" onClick={() => setStep(1)}>
                Zurück
              </Button>
              <Button
                onClick={handleStep2Submit}
                disabled={step2Submitting}
                className="gap-2"
              >
                {step2Submitting ? 'Wird angelegt...' : 'Bestellrunde anlegen'}
                {!step2Submitting && <IconArrowRight size={16} stroke={2} />}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── Step 3: Bestellungen erfassen ────────────────────────────────── */}
      {step === 3 && createdBestellrunde && (
        <div className="space-y-5">
          {/* Summary card */}
          <div className="rounded-xl border bg-card p-4 space-y-2">
            <div className="flex items-center gap-2 mb-1">
              <IconChefHat size={16} className="text-primary" />
              <span className="font-semibold text-sm">
                {createdBestellrunde.fields.titel ?? '(keine Bezeichnung)'}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-muted-foreground">
              <div>
                <span className="font-medium text-foreground">Restaurant: </span>
                {selectedRestaurant?.fields.restaurant_name ?? '—'}
              </div>
              {createdBestellrunde.fields.bestellschluss && (
                <div>
                  <span className="font-medium text-foreground">Bestellschluss: </span>
                  {createdBestellrunde.fields.bestellschluss.replace('T', ' ').slice(0, 16)}
                </div>
              )}
              {createdBestellrunde.fields.lieferdatum && (
                <div>
                  <span className="font-medium text-foreground">Lieferung: </span>
                  {createdBestellrunde.fields.lieferdatum.replace('T', ' ').slice(0, 16)}
                </div>
              )}
            </div>
          </div>

          {/* Speisekarte reference */}
          {selectedRestaurant && <DishPanel restaurant={selectedRestaurant} />}

          {/* Running total + budget */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl border bg-card p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                <IconCurrencyEuro size={20} className="text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Gesamtsumme</p>
                <p className="font-bold text-lg">€{liveBetrag.toFixed(2)}</p>
                <p className="text-xs text-muted-foreground">
                  {totalBestellungen} {totalBestellungen === 1 ? 'Bestellung' : 'Bestellungen'} gespeichert
                </p>
              </div>
            </div>
            {selectedRestaurant?.fields.mindestbestellwert != null && (
              <BudgetTracker
                budget={selectedRestaurant.fields.mindestbestellwert}
                booked={liveBetrag}
                label="Mindestbestellwert"
                showRemaining={true}
              />
            )}
          </div>

          {/* Order rows */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Bestellungen erfassen</h2>
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={() => setOrderRows(rows => [...rows, newRow()])}
              >
                <IconPlus size={15} stroke={2} />
                Bestellung hinzufügen
              </Button>
            </div>

            {orderRows.map((row) => (
              <div
                key={row.id}
                className={`rounded-xl border p-4 space-y-3 transition-colors overflow-hidden ${
                  row.submitted
                    ? 'bg-green-50 border-green-200 dark:bg-green-950/30 dark:border-green-800'
                    : 'bg-card'
                }`}
              >
                {row.submitted ? (
                  <div className="flex items-center gap-3">
                    <IconCircleCheck size={20} className="text-green-600 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm text-green-700 dark:text-green-400">
                        {row.vorname} {row.nachname} — gespeichert
                      </p>
                      <p className="text-xs text-muted-foreground truncate">{row.bestellte_gerichte}</p>
                    </div>
                    <span className="text-sm font-semibold shrink-0">
                      {row.gesamtbetrag ? `€${parseFloat(row.gesamtbetrag).toFixed(2)}` : '—'}
                    </span>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-medium mb-1 block">
                          Vorname <span className="text-destructive">*</span>
                        </label>
                        <Input
                          placeholder="Vorname"
                          value={row.vorname}
                          onChange={e => updateRow(row.id, { vorname: e.target.value })}
                          disabled={row.submitting}
                        />
                      </div>
                      <div>
                        <label className="text-xs font-medium mb-1 block">
                          Nachname <span className="text-destructive">*</span>
                        </label>
                        <Input
                          placeholder="Nachname"
                          value={row.nachname}
                          onChange={e => updateRow(row.id, { nachname: e.target.value })}
                          disabled={row.submitting}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-medium mb-1 block">
                        Bestellte Gerichte <span className="text-destructive">*</span>
                      </label>
                      <textarea
                        placeholder="z.B. Hauptgericht 1, Beilage 2"
                        value={row.bestellte_gerichte}
                        onChange={e => updateRow(row.id, { bestellte_gerichte: e.target.value })}
                        disabled={row.submitting}
                        rows={2}
                        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none disabled:opacity-50"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-medium mb-1 block">Sonderwünsche (optional)</label>
                        <Input
                          placeholder="z.B. ohne Zwiebeln"
                          value={row.sonderwuensche}
                          onChange={e => updateRow(row.id, { sonderwuensche: e.target.value })}
                          disabled={row.submitting}
                        />
                      </div>
                      <div>
                        <label className="text-xs font-medium mb-1 block">Gesamtbetrag (€)</label>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="0.00"
                          value={row.gesamtbetrag}
                          onChange={e => updateRow(row.id, { gesamtbetrag: e.target.value })}
                          disabled={row.submitting}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-medium mb-2 block">Zahlungsstatus</label>
                      <div className="flex flex-wrap gap-2">
                        {(['offen', 'bar', 'ueberwiesen', 'sonstige'] as const).map(key => (
                          <button
                            key={key}
                            type="button"
                            disabled={row.submitting}
                            onClick={() => updateRow(row.id, { zahlungsstatus: key })}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                              row.zahlungsstatus === key
                                ? 'bg-primary text-primary-foreground border-primary'
                                : 'bg-card text-foreground border-border hover:border-primary/50'
                            }`}
                          >
                            {ZAHLUNGSSTATUS_LABELS[key]}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1 gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-muted-foreground gap-1.5"
                        onClick={() => removeRow(row.id)}
                        disabled={row.submitting}
                      >
                        <IconTrash size={14} stroke={2} />
                        Entfernen
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => submitRow(row)}
                        disabled={
                          row.submitting ||
                          !row.vorname ||
                          !row.nachname ||
                          !row.bestellte_gerichte
                        }
                        className="gap-1.5"
                      >
                        {row.submitting ? 'Wird gespeichert...' : 'Bestellung absenden'}
                        {!row.submitting && <IconCircleCheck size={15} stroke={2} />}
                      </Button>
                    </div>
                  </>
                )}
              </div>
            ))}

            {orderRows.length === 0 && (
              <div className="text-center py-8 text-muted-foreground text-sm">
                Noch keine Bestellungen. Füge die erste Bestellung hinzu.
              </div>
            )}
          </div>

          <div className="flex items-center justify-between pt-2 border-t">
            <p className="text-sm text-muted-foreground">
              {totalBestellungen} {totalBestellungen === 1 ? 'Bestellung' : 'Bestellungen'} gespeichert
              {totalBetrag > 0 && ` · €${totalBetrag.toFixed(2)} Gesamtsumme`}
            </p>
            <Button onClick={handleFinish} className="gap-2">
              Fertig
              <IconCircleCheck size={16} stroke={2} />
            </Button>
          </div>
        </div>
      )}

      {/* ── Step 4: Abschluss ────────────────────────────────────────────── */}
      {step === 4 && done && (
        <div className="flex flex-col items-center justify-center py-16 gap-6 text-center">
          <div className="w-16 h-16 rounded-2xl bg-green-100 dark:bg-green-950/50 flex items-center justify-center">
            <IconCircleCheck size={32} className="text-green-600" stroke={1.5} />
          </div>
          <div>
            <h2 className="text-xl font-bold mb-2">Bestellrunde abgeschlossen!</h2>
            <p className="text-muted-foreground text-sm max-w-sm">
              Die Bestellrunde{' '}
              <span className="font-semibold text-foreground">
                {createdBestellrunde?.fields.titel ?? ''}
              </span>{' '}
              wurde erfolgreich angelegt und alle Bestellungen wurden gespeichert.
            </p>
            {totalBestellungen > 0 && (
              <p className="text-sm text-muted-foreground mt-2">
                {totalBestellungen} {totalBestellungen === 1 ? 'Bestellung' : 'Bestellungen'} ·{' '}
                €{totalBetrag.toFixed(2)} Gesamtsumme
              </p>
            )}
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <Button onClick={handleReset} variant="outline" className="gap-2">
              <IconPlus size={16} stroke={2} />
              Neue Bestellrunde starten
            </Button>
            <a href="#/" className="inline-flex items-center justify-center gap-2 rounded-md border border-transparent bg-primary text-primary-foreground hover:bg-primary/90 h-9 px-4 py-2 text-sm font-medium transition-colors">
              Zurück zum Dashboard
            </a>
          </div>
        </div>
      )}
    </IntentWizardShell>
  );
}
