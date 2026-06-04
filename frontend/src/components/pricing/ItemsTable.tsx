// src/components/pricing/ItemsTable.tsx
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal } from "lucide-react";
import type { PricingItem } from "@/types/pricing";

type Props = {
  items: PricingItem[];
  loading?: boolean;
  onDelete?: (itemId: number) => void;
  deletingIds?: Set<number>;
};

export function ItemsTable({ items, loading, onDelete, deletingIds }: Props) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Unit</TableHead>
          <TableHead className="text-right">Unit Price</TableHead>
          <TableHead>Currency</TableHead>
          <TableHead>Tags</TableHead>
          <TableHead className="w-[60px] text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {!loading && items.map((it) => {
          const num = typeof it.unit_price === "number"
            ? it.unit_price
            : Number(it.unit_price as any);
          const price = Number.isFinite(num) ? num.toFixed(2) : "—";
          const isDeleting = deletingIds?.has(it.id);

          return (
            <TableRow key={it.id}>
              <TableCell>{it.name}</TableCell>
              <TableCell>{it.unit ?? "-"}</TableCell>
              <TableCell className="text-right">{price}</TableCell>
              <TableCell><Badge variant="outline">{it.currency}</Badge></TableCell>
              <TableCell>{it.tags || "-"}</TableCell>
              <TableCell className="text-right">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button size="sm" variant="ghost">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem disabled>Edit</DropdownMenuItem>
                    <DropdownMenuItem disabled>Duplicate</DropdownMenuItem>
                    <DropdownMenuItem
                      className="text-red-600"
                      disabled={!onDelete || isDeleting}
                      onClick={() => {
                        if (!onDelete) return;
                        if (confirm(`Delete “${it.name}”?`)) {
                          onDelete(it.id);
                        }
                      }}
                    >
                      {isDeleting ? "Deleting…" : "Delete"}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          );
        })}
        {loading && (
          <TableRow>
            <TableCell colSpan={6} className="text-center text-muted-foreground">
              Loading…
            </TableCell>
          </TableRow>
        )}
        {!loading && items.length === 0 && (
          <TableRow>
            <TableCell colSpan={6} className="text-center text-muted-foreground">
              No items yet. Click “Add Item”.
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  );
}