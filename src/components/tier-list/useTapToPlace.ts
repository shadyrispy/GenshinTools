import { useEffect, useState } from "react";
import type { Tier } from "@/data/enums";
import type { TierItemData } from "@/components/tier-list/tierTableTypes";

interface UseTapToPlaceOptions<T extends TierItemData> {
  /** Only active on coarse pointers; on desktop this is a no-op. */
  isTouch: boolean;
  itemsById: Record<string, T>;
  onRemoveFromTiers: (itemId: string) => void;
  onTierAssignment: (
    itemId: string,
    overId: string | null,
    tier: Tier,
    position: "left" | "right"
  ) => void;
}

/**
 * Tap-to-place fallback for touch devices (plan 4.4-3): on a phone the pool
 * sits at the bottom of a long scroll container, so the drop target is usually
 * off screen and dragging to it is impractical. Tapping a card arms it,
 * tapping a tier cell places it. Drag-and-drop stays untouched.
 */
export function useTapToPlace<T extends TierItemData>({
  isTouch,
  itemsById,
  onRemoveFromTiers,
  onTierAssignment,
}: UseTapToPlaceOptions<T>) {
  const [pickedId, setPickedId] = useState<string | null>(null);

  // Clear a stale pick when the item leaves the list (filter/tab change).
  useEffect(() => {
    if (pickedId && !itemsById[pickedId]) setPickedId(null);
  }, [pickedId, itemsById]);

  /** Tap a card: arm it, or disarm if it was already armed. */
  const handleSelectItem = (id: string) => {
    if (!isTouch) return;
    setPickedId((prev) => (prev === id ? null : id));
  };

  /** Tap a tier cell: place the armed card there (append to the end). */
  const handlePlaceInTier = (tier: Tier) => {
    if (!pickedId) return;
    const item = itemsById[pickedId];
    setPickedId(null);
    if (!item) return;
    if (tier === "Pool") {
      onRemoveFromTiers(pickedId);
      return;
    }
    onTierAssignment(pickedId, null, tier, "right");
  };

  const clearPick = () => setPickedId(null);

  return { pickedId, handleSelectItem, handlePlaceInTier, clearPick };
}
