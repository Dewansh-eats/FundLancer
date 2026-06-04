import type { PricingList } from "@/types/pricing";
import { ListCard } from "./ListCard";

type Props = {
  lists: PricingList[];
  activeListId?: number | null;
  onSelect: (list: PricingList) => void;
};

export function ListsStrip({ lists, activeListId, onSelect }: Props) {
  return (
    <div className="flex gap-4 overflow-x-auto pb-2 snap-x -mx-6 px-6 scroll-px-6 overscroll-contain">
      {lists.map((l) => (
        <ListCard
          key={l.id}
          list={l}
          selected={activeListId === l.id}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
}