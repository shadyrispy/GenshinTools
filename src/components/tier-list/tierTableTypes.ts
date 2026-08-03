import type { Rarity } from "@/data/enums";

/**
 * Base interface for items displayed in the TierTable.
 * Each domain (Character, Weapon) must ensure their items conform to this.
 */
export interface TierItemData {
  id: string;
  rarity: Rarity;
  imagePath: string;
}

/**
 * Configuration for rendering a group header (element column for characters, weapon type for weapons).
 */
export interface TierGroupConfig {
  /** Tailwind background class for the header cell */
  bgClass: string;
  /** Asset path to the group icon (element icon, weapon type icon) */
  iconPath: string;
}

/** Result of `findAnchorNeighbor`: the anchor item + which side the drop lands on. */
export type AnchorPlacement = { neighborId: string; position: "left" } | null;

/**
 * Find the item occupying the slot right after `position` in `tier`. A drop
 * anchors to that neighbor's left; no neighbor means the item goes at the end.
 * Pure — testable without the DOM.
 */
export function findAnchorNeighbor<T>(
  assignments: Record<string, { tier: T; position: number }>,
  tier: T,
  position: number
): AnchorPlacement {
  const entry = Object.entries(assignments).find(
    (e) => e[1].tier === tier && e[1].position === position + 1
  );
  return entry ? { neighborId: entry[0], position: "left" } : null;
}
