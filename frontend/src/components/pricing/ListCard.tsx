// src/components/pricing/ListCard.tsx
import { ListPlus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { PricingList } from "@/types/pricing";

type Props = {
  list: PricingList;
  selected?: boolean;
  onSelect?: (list: PricingList) => void;
};

export function ListCard({ list, selected, onSelect }: Props) {
  return (
    <button
      onClick={() => onSelect?.(list)}
      className="snap-start shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 [-webkit-tap-highlight-color:transparent]"
    >
      <div
        className={[
          "w-[260px] shrink-0 rounded-2xl border bg-card text-card-foreground overflow-hidden transition-all",
          "shadow-sm hover:shadow-md",
          selected ? "border-primary/60 bg-primary/5" : "hover:border-muted-foreground/40",
        ].join(" ")}
      >
        <div className="p-4 pb-2 flex items-start gap-3">
          <div
            className={
              selected
                ? "h-8 w-8 rounded-full grid place-items-center bg-primary/10 text-primary"
                : "h-8 w-8 rounded-full grid place-items-center bg-muted text-muted-foreground"
            }
          >
            <ListPlus className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <h3 className="truncate font-medium">{list.name}</h3>
              <Badge variant="secondary" className="shrink-0">
                {list.items_count ?? 0}
              </Badge>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Currency: {list.currency}
            </p>
          </div>
        </div>
        <div className="px-4 pb-4 pt-2 flex items-center justify-between">
          <span className={selected ? "text-xs text-primary" : "text-xs text-muted-foreground"}>
            {selected ? "Selected" : "Tap to select"}
          </span>
          <span className="text-xs rounded-full border px-2 py-0.5 text-muted-foreground">
            {list.currency}
          </span>
        </div>
      </div>
    </button>
  );
}