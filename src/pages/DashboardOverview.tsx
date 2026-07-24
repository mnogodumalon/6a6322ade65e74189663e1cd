import { useDashboardData } from '@/hooks/useDashboardData';
import { enrichBestellrunden, enrichEinzelbestellungen } from '@/lib/enrich';
import type { EnrichedBestellrunden, EnrichedEinzelbestellungen } from '@/types/enriched';
import type { RestaurantsGerichte, Bestellrunden, Einzelbestellungen } from '@/types/app';
import { APP_IDS, LOOKUP_OPTIONS } from '@/types/app';
import { LivingAppsService, extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import { formatDateTime, displayLookup } from '@/lib/formatters';
import { useClock, gruss, namen, undoToast } from '@/lib/polish';
import { useState, useMemo } from 'react';
import { format, parseISO, isBefore, isAfter } from 'date-fns';
import { de } from 'date-fns/locale';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import {
  IconAlertCircle, IconTool, IconRefresh, IconCheck,
  IconShoppingCart, IconClock, IconCurrencyEuro, IconPlus,
  IconAlertTriangle, IconUsers, IconChefHat,
} from '@tabler/icons-react';

import { DashboardGrid } from '@/components/DashboardGrid';
import { WorkList } from '@/components/WorkList';
import { HeroBanner } from '@/components/HeroBanner';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import {
  KanbanWidget, type KanbanCard, type KanbanColumn,
} from '@/components/widgets/KanbanWidget';
import {
  RecordHeader, RecordOverlay, useRecordOverlayStack,
  RecordAttachments,
} from '@/components/widgets/RecordView';
import { BestellrundenDetails } from '@/components/details/BestellrundenDetails';
import { EinzelbestellungenDetails } from '@/components/details/EinzelbestellungenDetails';
import { RestaurantsGerichteDetails } from '@/components/details/RestaurantsGerichteDetails';
import { BestellrundenDialog } from '@/components/dialogs/BestellrundenDialog';
import { EinzelbestellungenDialog } from '@/components/dialogs/EinzelbestellungenDialog';
import { RestaurantsGerichteDialog } from '@/components/dialogs/RestaurantsGerichteDialog';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';

const APPGROUP_ID = '6a6322ade65e74189663e1cd';
const REPAIR_ENDPOINT = '/claude/build/repair';

// Overlay stack item type
type OverlayItem =
  | { type: 'bestellrunde'; record: Bestellrunden }
  | { type: 'einzelbestellung'; record: Einzelbestellungen }
  | { type: 'restaurant'; record: RestaurantsGerichte };

export default function DashboardOverview() {
  const {
    restaurantsGerichte, setRestaurantsGerichte,
    bestellrunden, setBestellrunden,
    einzelbestellungen, setEinzelbestellungen,
    restaurantsGerichteMap, bestellrundenMap,
    loading, error, fetchAll,
  } = useDashboardData();

  const clock = useClock();

  const enrichedBestellrunden = enrichBestellrunden(bestellrunden, { restaurantsGerichteMap });
  const enrichedEinzelbestellungen = enrichEinzelbestellungen(einzelbestellungen, { bestellrundenMap });

  // Overlay stack
  const overlay = useRecordOverlayStack<OverlayItem>();

  // Dialog state
  const [bestellrundeDialog, setBestellrundeDialog] = useState<{
    open: boolean;
    record?: Bestellrunden;
    defaultValues?: Partial<Bestellrunden['fields']>;
  }>({ open: false });
  const [einzelbestellungDialog, setEinzelbestellungDialog] = useState<{
    open: boolean;
    record?: Einzelbestellungen;
    defaultValues?: Partial<Einzelbestellungen['fields']>;
  }>({ open: false });
  const [restaurantDialog, setRestaurantDialog] = useState<{
    open: boolean;
    record?: RestaurantsGerichte;
  }>({ open: false });

  // KPI filter state
  const [zahlungsFilter, setZahlungsFilter] = useState<string | null>(null);

  // ── Derived data ────────────────────────────────────────────────────────────
  const heute = format(clock, 'yyyy-MM-dd');

  // Aktive Bestellrunden (Bestellschluss in der Zukunft oder heute)
  const aktiveRunden = useMemo(() =>
    enrichedBestellrunden.filter(r => {
      if (!r.fields.bestellschluss) return false;
      try {
        return !isBefore(parseISO(r.fields.bestellschluss), parseISO(heute));
      } catch { return false; }
    }).sort((a, b) => {
      const da = a.fields.bestellschluss ?? '';
      const db = b.fields.bestellschluss ?? '';
      return da.localeCompare(db);
    }),
    [enrichedBestellrunden, heute]
  );

  // Bestellrunden mit Bestellschluss in den nächsten 2 Stunden
  const dringlicheRunden = useMemo(() =>
    aktiveRunden.filter(r => {
      if (!r.fields.bestellschluss) return false;
      try {
        const schluss = parseISO(r.fields.bestellschluss);
        const inZweiStunden = new Date(clock.getTime() + 2 * 60 * 60 * 1000);
        return isBefore(schluss, inZweiStunden) && isAfter(schluss, clock);
      } catch { return false; }
    }),
    [aktiveRunden, clock]
  );

  // Abgelaufene Runden (ohne Einzelbestellungen oder mit offenen Zahlungen)
  const abgelaufeneRunden = useMemo(() =>
    enrichedBestellrunden.filter(r => {
      if (!r.fields.bestellschluss) return false;
      try {
        return isBefore(parseISO(r.fields.bestellschluss), clock);
      } catch { return false; }
    }),
    [enrichedBestellrunden, clock]
  );

  // Offene Zahlungen
  const offeneZahlungen = useMemo(() =>
    einzelbestellungen.filter(e => {
      const key = e.fields.zahlungsstatus?.key ?? e.fields.zahlungsstatus;
      return !key || key === 'offen';
    }),
    [einzelbestellungen]
  );

  // Bestellungen für aktive Runden
  const aktiveBestellungenIds = useMemo(() =>
    new Set(aktiveRunden.map(r => r.record_id)),
    [aktiveRunden]
  );

  // Kanban-Karten: Einzelbestellungen nach Zahlungsstatus
  const kanbanColumns: KanbanColumn[] = useMemo(() =>
    (LOOKUP_OPTIONS['einzelbestellungen']?.['zahlungsstatus'] ?? []).map(o => ({
      key: o.key,
      label: o.label,
      tone: o.key === 'offen' ? 'warning' as const
        : o.key === 'bar' || o.key === 'ueberwiesen' ? 'success' as const
        : 'default' as const,
    })),
    []
  );

  const kanbanCards: KanbanCard[] = useMemo(() => {
    const quelle = zahlungsFilter
      ? einzelbestellungen
      : einzelbestellungen;
    return quelle
      .filter(e => !zahlungsFilter || aktiveBestellungenIds.has(extractRecordId(e.fields.bestellrunde) ?? ''))
      .map(e => {
        const rundeName = bestellrundenMap.get(extractRecordId(e.fields.bestellrunde) ?? '')?.fields.titel ?? '';
        const statusKey = e.fields.zahlungsstatus?.key ?? (e.fields.zahlungsstatus as unknown as string) ?? 'offen';
        return {
          id: `einzelbestellung:${e.record_id}`,
          column: statusKey,
          title: `${e.fields.vorname ?? ''} ${e.fields.nachname ?? ''}`.trim() || 'Unbekannt',
          subtitle: rundeName
            ? `${rundeName}${e.fields.gesamtbetrag != null ? ` · ${e.fields.gesamtbetrag.toFixed(2)} €` : ''}`
            : e.fields.bestellte_gerichte
            ? e.fields.bestellte_gerichte.slice(0, 60)
            : undefined,
          tone: statusKey === 'offen' ? 'warning' as const
            : statusKey === 'bar' || statusKey === 'ueberwiesen' ? 'success' as const
            : 'default' as const,
        };
      });
  }, [einzelbestellungen, bestellrundenMap, zahlungsFilter, aktiveBestellungenIds]);

  // Kontext-Begrüßungszeile
  const kontextZeile = useMemo(() => {
    if (aktiveRunden.length === 0) {
      return 'Noch keine aktive Bestellrunde — starte eine, um gemeinsam zu bestellen.';
    }
    const namen_runden = namen(aktiveRunden.map(r => r.fields.titel ?? r.restaurantName ?? ''));
    if (offeneZahlungen.length > 0) {
      const zahler = namen(offeneZahlungen.map(e => `${e.fields.vorname ?? ''} ${e.fields.nachname ?? ''}`.trim()).filter(Boolean));
      return `${aktiveRunden.length} aktive Runde${aktiveRunden.length > 1 ? 'n' : ''} (${namen_runden}) — ${zahler} ${offeneZahlungen.length === 1 ? 'hat' : 'haben'} noch nicht bezahlt.`;
    }
    return `${aktiveRunden.length} aktive Bestellrunde${aktiveRunden.length > 1 ? 'n' : ''}: ${namen_runden}.`;
  }, [aktiveRunden, offeneZahlungen]);

  // ── Write helpers ───────────────────────────────────────────────────────────
  async function handleZahlungsstatusChange(cardId: string, newColumn: string) {
    const id = cardId.replace('einzelbestellung:', '');
    const prev = einzelbestellungen.find(e => e.record_id === id);
    if (!prev) return;
    const prevKey = prev.fields.zahlungsstatus?.key ?? 'offen';
    // Optimistic update
    setEinzelbestellungen(prev =>
      prev.map(e => e.record_id === id
        ? { ...e, fields: { ...e.fields, zahlungsstatus: { key: newColumn, label: displayLookup({ key: newColumn }, LOOKUP_OPTIONS['einzelbestellungen']?.['zahlungsstatus']) } } }
        : e
      )
    );
    undoToast('Zahlungsstatus aktualisiert', async () => {
      setEinzelbestellungen(prev =>
        prev.map(e => e.record_id === id
          ? { ...e, fields: { ...e.fields, zahlungsstatus: { key: prevKey, label: '' } } }
          : e
        )
      );
      await LivingAppsService.updateEinzelbestellungenEntry(id, { zahlungsstatus: prevKey });
    });
    LivingAppsService.updateEinzelbestellungenEntry(id, { zahlungsstatus: newColumn })
      .catch(() => fetchAll());
  }

  // ── Early returns (hooks above) ─────────────────────────────────────────────
  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  // ── Overlay-Rendering ───────────────────────────────────────────────────────
  const top = overlay.top;

  // ── Empty-State ─────────────────────────────────────────────────────────────
  if (einzelbestellungen.length === 0 && bestellrunden.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-6 text-center">
        <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10">
          <IconChefHat size={48} className="text-muted-foreground" stroke={1.5} />
        </div>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight mb-2">Gemeinsam essen starten</h1>
          <p className="text-muted-foreground max-w-xs">Leg zuerst ein Restaurant an, dann starte eine Bestellrunde — und alle können mitbestellen.</p>
        </div>
        <div className="flex flex-wrap gap-3 justify-center">
          <Button onClick={() => setRestaurantDialog({ open: true })}>
            <IconChefHat size={16} className="mr-2 shrink-0" />
            Erstes Restaurant anlegen
          </Button>
          <Button variant="outline" onClick={() => setBestellrundeDialog({ open: true })}>
            <IconPlus size={16} className="mr-2 shrink-0" />
            Bestellrunde starten
          </Button>
        </div>
        <RestaurantsGerichteDialog
          open={restaurantDialog.open}
          onClose={() => setRestaurantDialog({ open: false })}
          onSubmit={async (fields) => { await LivingAppsService.createRestaurantsGerichteEntry(fields); fetchAll(); }}
          enablePhotoScan={AI_PHOTO_SCAN['RestaurantsGerichte']}
          enablePhotoLocation={AI_PHOTO_LOCATION['RestaurantsGerichte']}
        />
        <BestellrundenDialog
          open={bestellrundeDialog.open}
          onClose={() => setBestellrundeDialog({ open: false })}
          onSubmit={async (fields) => { await LivingAppsService.createBestellrundenEntry(fields); fetchAll(); }}
          restaurantsGerichteList={restaurantsGerichte}
          enablePhotoScan={AI_PHOTO_SCAN['Bestellrunden']}
          enablePhotoLocation={AI_PHOTO_LOCATION['Bestellrunden']}
        />
      </div>
    );
  }

  return (
    <>
      {/* Page header */}
      <div className="flex flex-wrap items-start justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{gruss(clock)}</h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-lg">{kontextZeile}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => setRestaurantDialog({ open: true })}>
            <IconChefHat size={14} className="mr-1.5 shrink-0" />
            Restaurant
          </Button>
          <Button size="sm" onClick={() => setBestellrundeDialog({ open: true })}>
            <IconPlus size={14} className="mr-1.5 shrink-0" />
            Bestellrunde
          </Button>
        </div>
      </div>

      <DashboardGrid
        variant="wide"
        hero={
          dringlicheRunden.length > 0
            ? (
              <HeroBanner
                icon={<IconAlertTriangle size={18} />}
                tone="warning"
                action={{
                  label: 'Jetzt bestellen',
                  onClick: () => {
                    const r = dringlicheRunden[0];
                    overlay.push({ type: 'bestellrunde', record: r });
                  },
                }}
              >
                <b>{namen(dringlicheRunden.map(r => r.fields.titel ?? r.restaurantName ?? ''))}</b>{' '}
                — Bestellschluss in Kürze ({formatDateTime(dringlicheRunden[0].fields.bestellschluss)}).
              </HeroBanner>
            )
            : undefined
        }
        kpis={
          <StatStrip>
            <StatStripItem
              title="Aktive Runden"
              value={aktiveRunden.length}
              icon={<IconShoppingCart size={14} />}
              tone="default"
            />
            <StatStripItem
              title="Offene Zahlungen"
              value={offeneZahlungen.length}
              icon={<IconCurrencyEuro size={14} />}
              tone={offeneZahlungen.length > 0 ? 'warning' : 'default'}
              onClick={() => setZahlungsFilter(f => f === 'offen' ? null : 'offen')}
              active={zahlungsFilter === 'offen'}
            />
            <StatStripItem
              title="Teilnehmer"
              value={einzelbestellungen.length}
              icon={<IconUsers size={14} />}
              tone="default"
            />
            <StatStripItem
              title="Restaurants"
              value={restaurantsGerichte.length}
              icon={<IconChefHat size={14} />}
              tone="default"
            />
          </StatStrip>
        }
        primary={
          <KanbanWidget
            columns={kanbanColumns}
            cards={kanbanCards}
            onCardClick={card => {
              const id = card.id.replace('einzelbestellung:', '');
              const rec = einzelbestellungen.find(e => e.record_id === id);
              if (rec) overlay.push({ type: 'einzelbestellung', record: rec });
            }}
            onCardMove={handleZahlungsstatusChange}
            onAddCard={column => {
              setEinzelbestellungDialog({
                open: true,
                defaultValues: { zahlungsstatus: column as unknown as import('@/types/app').LookupValue },
              });
            }}
          />
        }
        aside={
          <>
            <WorkList
              title="Aktive Bestellrunden"
              icon={<IconClock size={14} />}
              items={aktiveRunden.map(r => {
                const restaurant = restaurantsGerichteMap.get(extractRecordId(r.fields.restaurant) ?? '');
                const restaurantName = restaurant?.fields.restaurant_name ?? '';
                return {
                  id: r.record_id,
                  title: r.fields.titel ?? restaurantName ?? 'Bestellrunde',
                  secondLine: (
                    <span className="text-muted-foreground text-xs">
                      {restaurantName && <span>{restaurantName} · </span>}
                      <span>Schluss: {formatDateTime(r.fields.bestellschluss)}</span>
                    </span>
                  ),
                  action: {
                    label: <><IconPlus size={12} className="shrink-0" /> Bestellen</>,
                    onClick: () => {
                      setEinzelbestellungDialog({
                        open: true,
                        defaultValues: { bestellrunde: r.record_id },
                      });
                    },
                  },
                };
              })}
              onItemClick={id => {
                const rec = bestellrunden.find(r => r.record_id === id);
                if (rec) overlay.push({ type: 'bestellrunde', record: rec });
              }}
              empty={{
                text: abgelaufeneRunden.length > 0
                  ? `${abgelaufeneRunden.length} abgelaufene Runde${abgelaufeneRunden.length > 1 ? 'n' : ''} — starte eine neue.`
                  : 'Noch keine Bestellrunde — starte jetzt eine.',
                action: { label: 'Neue Runde', onClick: () => setBestellrundeDialog({ open: true }) },
              }}
            />
            <WorkList
              title="Offene Zahlungen"
              icon={<IconCurrencyEuro size={14} />}
              items={offeneZahlungen.map(e => {
                const rundeName = bestellrundenMap.get(extractRecordId(e.fields.bestellrunde) ?? '')?.fields.titel ?? '';
                return {
                  id: e.record_id,
                  title: `${e.fields.vorname ?? ''} ${e.fields.nachname ?? ''}`.trim() || 'Unbekannt',
                  secondLine: (
                    <span className="text-muted-foreground text-xs">
                      <span className="text-amber-600 font-medium">Nicht bezahlt</span>
                      {rundeName && <span> · {rundeName}</span>}
                      {e.fields.gesamtbetrag != null && <span> · {e.fields.gesamtbetrag.toFixed(2)} €</span>}
                    </span>
                  ),
                  action: {
                    label: '✓ Bar bezahlt',
                    onClick: () => {
                      const prev = e.fields.zahlungsstatus?.key ?? 'offen';
                      setEinzelbestellungen(es =>
                        es.map(x => x.record_id === e.record_id
                          ? { ...x, fields: { ...x.fields, zahlungsstatus: { key: 'bar', label: 'Bar bezahlt' } } }
                          : x
                        )
                      );
                      undoToast('Als bar bezahlt markiert', async () => {
                        setEinzelbestellungen(es =>
                          es.map(x => x.record_id === e.record_id
                            ? { ...x, fields: { ...x.fields, zahlungsstatus: { key: prev, label: '' } } }
                            : x
                          )
                        );
                        await LivingAppsService.updateEinzelbestellungenEntry(e.record_id, { zahlungsstatus: prev });
                      });
                      LivingAppsService.updateEinzelbestellungenEntry(e.record_id, { zahlungsstatus: 'bar' })
                        .catch(() => fetchAll());
                    },
                  },
                };
              })}
              onItemClick={id => {
                const rec = einzelbestellungen.find(e => e.record_id === id);
                if (rec) overlay.push({ type: 'einzelbestellung', record: rec });
              }}
              empty={{ text: 'Alle Zahlungen sind erledigt — super!' }}
            />
          </>
        }
      />

      {/* Overlay stack — single RecordOverlay shell, one <{Entity}Details> per type */}
      <RecordOverlay
        open={overlay.open}
        onClose={overlay.close}
        onBack={overlay.canGoBack ? overlay.pop : undefined}
        onEdit={
          top?.type === 'bestellrunde'
            ? () => setBestellrundeDialog({ open: true, record: top.record as Bestellrunden })
            : top?.type === 'einzelbestellung'
            ? () => setEinzelbestellungDialog({ open: true, record: top.record as Einzelbestellungen })
            : top?.type === 'restaurant'
            ? () => setRestaurantDialog({ open: true, record: top.record as RestaurantsGerichte })
            : undefined
        }
        footer={
          top?.type === 'einzelbestellung' && (top.record as Einzelbestellungen).fields.zahlungsstatus?.key !== 'bar' && (top.record as Einzelbestellungen).fields.zahlungsstatus?.key !== 'ueberwiesen'
            ? (
              <Button size="sm" onClick={() => {
                const e = top.record as Einzelbestellungen;
                const prevKey = e.fields.zahlungsstatus?.key ?? 'offen';
                setEinzelbestellungen(es =>
                  es.map(x => x.record_id === e.record_id
                    ? { ...x, fields: { ...x.fields, zahlungsstatus: { key: 'bar', label: 'Bar bezahlt' } } }
                    : x
                  )
                );
                undoToast('Als bar bezahlt markiert', async () => {
                  setEinzelbestellungen(es =>
                    es.map(x => x.record_id === e.record_id
                      ? { ...x, fields: { ...x.fields, zahlungsstatus: { key: prevKey, label: 'Noch nicht bezahlt' } } }
                      : x
                    )
                  );
                  await LivingAppsService.updateEinzelbestellungenEntry(e.record_id, { zahlungsstatus: prevKey });
                });
                LivingAppsService.updateEinzelbestellungenEntry(e.record_id, { zahlungsstatus: 'bar' })
                  .catch(() => fetchAll());
                overlay.close();
              }}>
                ✓ Als bar bezahlt markieren
              </Button>
            )
            : undefined
        }
      >
        {top?.type === 'bestellrunde' && (
          <>
            <RecordHeader
              title={(top.record as Bestellrunden).fields.titel ?? 'Bestellrunde'}
              subtitle={restaurantsGerichteMap.get(extractRecordId((top.record as Bestellrunden).fields.restaurant) ?? '')?.fields.restaurant_name}
            />
            <BestellrundenDetails
              record={top.record as Bestellrunden}
              restaurantsGerichteList={restaurantsGerichte}
              onOpenRestaurantsGerichte={rec => overlay.push({ type: 'restaurant', record: rec })}
              einzelbestellungenList={einzelbestellungen}
              onOpenEinzelbestellungen={rec => overlay.push({ type: 'einzelbestellung', record: rec })}
              onAddEinzelbestellungen={() => setEinzelbestellungDialog({
                open: true,
                defaultValues: { bestellrunde: (top.record as Bestellrunden).record_id },
              })}
            />
            <RecordAttachments appId={APP_IDS.BESTELLRUNDEN} recordId={(top.record as Bestellrunden).record_id} />
          </>
        )}
        {top?.type === 'einzelbestellung' && (
          <>
            <RecordHeader
              title={`${(top.record as Einzelbestellungen).fields.vorname ?? ''} ${(top.record as Einzelbestellungen).fields.nachname ?? ''}`.trim() || 'Bestellung'}
              subtitle={bestellrundenMap.get(extractRecordId((top.record as Einzelbestellungen).fields.bestellrunde) ?? '')?.fields.titel}
            />
            <EinzelbestellungenDetails
              record={top.record as Einzelbestellungen}
              bestellrundenList={bestellrunden}
              onOpenBestellrunden={rec => overlay.push({ type: 'bestellrunde', record: rec })}
            />
          </>
        )}
        {top?.type === 'restaurant' && (
          <>
            <RecordHeader
              title={(top.record as RestaurantsGerichte).fields.restaurant_name ?? 'Restaurant'}
              subtitle={(top.record as RestaurantsGerichte).fields.beschreibung}
            />
            <RestaurantsGerichteDetails
              record={top.record as RestaurantsGerichte}
              bestellrundenList={bestellrunden}
              onOpenBestellrunden={rec => overlay.push({ type: 'bestellrunde', record: rec })}
              onAddBestellrunden={() => setBestellrundeDialog({
                open: true,
                defaultValues: { restaurant: (top.record as RestaurantsGerichte).record_id },
              })}
            />
            <RecordAttachments appId={APP_IDS.RESTAURANTS_GERICHTE} recordId={(top.record as RestaurantsGerichte).record_id} />
          </>
        )}
      </RecordOverlay>

      {/* Dialogs */}
      <BestellrundenDialog
        open={bestellrundeDialog.open}
        onClose={() => setBestellrundeDialog({ open: false })}
        onSubmit={async (fields) => {
          if (bestellrundeDialog.record) {
            await LivingAppsService.updateBestellrundenEntry(bestellrundeDialog.record.record_id, fields);
          } else {
            await LivingAppsService.createBestellrundenEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={bestellrundeDialog.record?.fields ?? bestellrundeDialog.defaultValues}
        recordId={bestellrundeDialog.record?.record_id}
        restaurantsGerichteList={restaurantsGerichte}
        enablePhotoScan={AI_PHOTO_SCAN['Bestellrunden']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Bestellrunden']}
      />
      <EinzelbestellungenDialog
        open={einzelbestellungDialog.open}
        onClose={() => setEinzelbestellungDialog({ open: false })}
        onSubmit={async (fields) => {
          if (einzelbestellungDialog.record) {
            await LivingAppsService.updateEinzelbestellungenEntry(einzelbestellungDialog.record.record_id, fields);
          } else {
            await LivingAppsService.createEinzelbestellungenEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={einzelbestellungDialog.record?.fields ?? einzelbestellungDialog.defaultValues}
        recordId={einzelbestellungDialog.record?.record_id}
        bestellrundenList={bestellrunden}
        enablePhotoScan={AI_PHOTO_SCAN['Einzelbestellungen']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Einzelbestellungen']}
      />
      <RestaurantsGerichteDialog
        open={restaurantDialog.open}
        onClose={() => setRestaurantDialog({ open: false })}
        onSubmit={async (fields) => {
          if (restaurantDialog.record) {
            await LivingAppsService.updateRestaurantsGerichteEntry(restaurantDialog.record.record_id, fields);
          } else {
            await LivingAppsService.createRestaurantsGerichteEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={restaurantDialog.record?.fields}
        recordId={restaurantDialog.record?.record_id}
        enablePhotoScan={AI_PHOTO_SCAN['RestaurantsGerichte']}
        enablePhotoLocation={AI_PHOTO_LOCATION['RestaurantsGerichte']}
      />
    </>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const [repairing, setRepairing] = useState(false);
  const [repairStatus, setRepairStatus] = useState('');
  const [repairDone, setRepairDone] = useState(false);
  const [repairFailed, setRepairFailed] = useState(false);

  const handleRepair = async () => {
    setRepairing(true);
    setRepairStatus('Reparatur wird gestartet...');
    setRepairFailed(false);

    const errorContext = JSON.stringify({
      type: 'data_loading',
      message: error.message,
      stack: (error.stack ?? '').split('\n').slice(0, 10).join('\n'),
      url: window.location.href,
    });

    try {
      const resp = await fetch(REPAIR_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ appgroup_id: APPGROUP_ID, error_context: errorContext }),
      });

      if (!resp.ok || !resp.body) {
        setRepairing(false);
        setRepairFailed(true);
        return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const raw of lines) {
          const line = raw.trim();
          if (!line.startsWith('data: ')) continue;
          const content = line.slice(6);
          if (content.startsWith('[STATUS]')) {
            setRepairStatus(content.replace(/^\[STATUS]\s*/, ''));
          }
          if (content.startsWith('[DONE]')) {
            setRepairDone(true);
            setRepairing(false);
          }
          if (content.startsWith('[ERROR]') && !content.includes('Dashboard-Links')) {
            setRepairFailed(true);
          }
        }
      }
    } catch {
      setRepairing(false);
      setRepairFailed(true);
    }
  };

  if (repairDone) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <div className="w-12 h-12 rounded-2xl bg-green-500/10 flex items-center justify-center">
          <IconCheck size={22} className="text-green-500" />
        </div>
        <div className="text-center">
          <h3 className="font-semibold text-foreground mb-1">Dashboard repariert</h3>
          <p className="text-sm text-muted-foreground max-w-xs">Das Problem wurde behoben. Bitte laden Sie die Seite neu.</p>
        </div>
        <Button size="sm" onClick={() => window.location.reload()}>
          <IconRefresh size={14} className="mr-1" />Neu laden
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <IconAlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">
          {repairing ? repairStatus : error.message}
        </p>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={onRetry} disabled={repairing}>Erneut versuchen</Button>
        <Button size="sm" onClick={handleRepair} disabled={repairing}>
          {repairing
            ? <span className="inline-block w-3.5 h-3.5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin mr-1" />
            : <IconTool size={14} className="mr-1" />}
          {repairing ? 'Reparatur läuft...' : 'Dashboard reparieren'}
        </Button>
      </div>
      {repairFailed && <p className="text-sm text-destructive">Automatische Reparatur fehlgeschlagen. Bitte kontaktieren Sie den Support.</p>}
    </div>
  );
}
