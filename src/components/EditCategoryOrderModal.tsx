import { useId, useState } from "react";
import { flushSync } from "react-dom";
import { ArrowUp, ArrowDown, GripVertical } from "lucide-react";
import IconCircle from "@/components/ui/IconCircle";
import SingleCard from "@/components/ui/SingleCard";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  categories: string[];
  /** Return false or throw to fail: the card stays open. */
  onSave: (newOrder: string[]) => Promise<boolean | void>;
}

export default function EditCategoryOrderModal({ isOpen, onClose, categories, onSave }: Props) {
  const [order, setOrder] = useState<string[]>(categories);

  // Start from the current order each time the card opens, and only then:
  // a parent re-render while open must not undo a reorder in progress.
  // Derived-state reset in render (same pattern as SingleCard), no effect.
  const [prevOpen, setPrevOpen] = useState(isOpen);
  if (isOpen !== prevOpen) {
    setPrevOpen(isOpen);
    if (isOpen) setOrder(categories);
  }

  const uid = useId();
  const arrowId = (dir: "up" | "down", i: number) => `${uid}-${dir}-${i}`;

  const swap = (a: number, b: number) => {
    if (b < 0 || b >= order.length) return;
    const dir = b < a ? "up" : "down";
    const hadFocus = document.activeElement?.id === arrowId(dir, a);
    const next = [...order];
    [next[a], next[b]] = [next[b], next[a]];
    flushSync(() => setOrder(next));
    // Moving a row can drop keyboard focus: follow the category, using the
    // other arrow if this one is now greyed out at the end of the list.
    if (!hadFocus) return;
    const atEnd = dir === "up" ? b === 0 : b === next.length - 1;
    const other = dir === "up" ? "down" : "up";
    document.getElementById(arrowId(atEnd ? other : dir, b))?.focus();
  };

  return (
    <SingleCard
      open={isOpen}
      onClose={onClose}
      title="Category order"
      submitLabel="Save order"
      onSubmit={() => onSave(order)}
    >
      <div className="flex flex-col gap-2">
        {order.map((cat, i) => (
          <div
            key={cat}
            className="flex items-center justify-between rounded-card border border-border-strong bg-surface-raised py-1 pl-4 pr-1"
          >
            <div className="flex min-w-0 items-center gap-3">
              <GripVertical className="h-4 w-4 shrink-0 text-muted/50" aria-hidden="true" />
              <span className="truncate text-sm font-semibold text-foreground">{cat}</span>
            </div>
            <div className="flex items-center">
              <IconCircle
                type="button"
                id={arrowId("up", i)}
                label={`Move ${cat} up`}
                onClick={() => swap(i, i - 1)}
                disabled={i === 0}
              >
                <ArrowUp className="h-4 w-4" />
              </IconCircle>
              <IconCircle
                type="button"
                id={arrowId("down", i)}
                label={`Move ${cat} down`}
                onClick={() => swap(i, i + 1)}
                disabled={i === order.length - 1}
              >
                <ArrowDown className="h-4 w-4" />
              </IconCircle>
            </div>
          </div>
        ))}
      </div>
    </SingleCard>
  );
}
