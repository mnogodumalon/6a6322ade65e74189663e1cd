import type { RestaurantsGerichte } from '@/types/app';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { APP_IDS } from '@/types/app';
import { AttachmentsSection } from '@/components/AttachmentsSection';
import { Badge } from '@/components/ui/badge';
import { IconPencil } from '@tabler/icons-react';

interface RestaurantsGerichteViewDialogProps {
  open: boolean;
  onClose: () => void;
  record: RestaurantsGerichte | null;
  onEdit: (record: RestaurantsGerichte) => void;
}

export function RestaurantsGerichteViewDialog({ open, onClose, record, onEdit }: RestaurantsGerichteViewDialogProps) {
  if (!record) return null;

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Restaurants & Gerichte anzeigen</DialogTitle>
        </DialogHeader>
        <div className="flex justify-end">
          <Button size="sm" onClick={() => { onClose(); onEdit(record); }}>
            <IconPencil className="h-3.5 w-3.5 mr-1.5" />
            Bearbeiten
          </Button>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Lieferzeit (in Minuten)</Label>
            <p className="text-sm">{record.fields.lieferzeit ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Mindestbestellwert (€)</Label>
            <p className="text-sm">{record.fields.mindestbestellwert ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Telefonnummer</Label>
            <p className="text-sm">{record.fields.telefon ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Webseite</Label>
            <p className="text-sm">{record.fields.webseite ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Gericht 1 – Name</Label>
            <p className="text-sm">{record.fields.gericht_1_name ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Gericht 1 – Kategorie</Label>
            <Badge variant="secondary">{record.fields.gericht_1_kategorie?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Gericht 1 – Preis (€)</Label>
            <p className="text-sm">{record.fields.gericht_1_preis ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Gericht 2 – Name</Label>
            <p className="text-sm">{record.fields.gericht_2_name ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Gericht 2 – Kategorie</Label>
            <Badge variant="secondary">{record.fields.gericht_2_kategorie?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Gericht 2 – Preis (€)</Label>
            <p className="text-sm">{record.fields.gericht_2_preis ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Gericht 3 – Name</Label>
            <p className="text-sm">{record.fields.gericht_3_name ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Gericht 3 – Kategorie</Label>
            <Badge variant="secondary">{record.fields.gericht_3_kategorie?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Gericht 3 – Preis (€)</Label>
            <p className="text-sm">{record.fields.gericht_3_preis ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Gericht 4 – Name</Label>
            <p className="text-sm">{record.fields.gericht_4_name ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Gericht 4 – Kategorie</Label>
            <Badge variant="secondary">{record.fields.gericht_4_kategorie?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Restaurantname</Label>
            <p className="text-sm">{record.fields.restaurant_name ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Beschreibung</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.beschreibung ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Gericht 4 – Preis (€)</Label>
            <p className="text-sm">{record.fields.gericht_4_preis ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Gericht 5 – Name</Label>
            <p className="text-sm">{record.fields.gericht_5_name ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Gericht 5 – Kategorie</Label>
            <Badge variant="secondary">{record.fields.gericht_5_kategorie?.label ?? '—'}</Badge>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Gericht 5 – Preis (€)</Label>
            <p className="text-sm">{record.fields.gericht_5_preis ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Weitere Gerichte (Freitext)</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.weitere_gerichte ?? '—'}</p>
          </div>
          <div className="pt-2 border-t border-border">
            <AttachmentsSection appId={APP_IDS.RESTAURANTS_GERICHTE} recordId={record.record_id} readOnly />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}