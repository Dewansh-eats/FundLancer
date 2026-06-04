import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { DollarSign, Tag } from "lucide-react";

type Props = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  listCurrency?: string;
  // Controlled fields
  name: string; setName: (v: string) => void;
  price: string; setPrice: (v: string) => void;
  unit: string; setUnit: (v: string) => void;
  tags: string; setTags: (v: string) => void;
  onAdd: () => void;
  canAdd: boolean;
};

export function AddItemDialog({
  open, onOpenChange, listCurrency,
  name, setName, price, setPrice, unit, setUnit, tags, setTags,
  onAdd, canAdd,
}: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add item</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <Input
            placeholder="Item name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <div className="flex gap-3">
            <div className="relative w-full">
              <DollarSign className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Unit price"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                inputMode="decimal"
                className="pl-8"
              />
            </div>
            <Input readOnly value={listCurrency || ""} className="w-[140px]" />
          </div>

          <div className="flex gap-3">
            <Input
              placeholder="Unit (optional)"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
            />
            <div className="relative w-full">
              <Tag className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Tags (comma-separated, optional)"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                className="pl-8"
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={onAdd} disabled={!canAdd}>Add</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}