import {
  DndContext,
  type DragEndEvent,
  type DragOverEvent,
  DragOverlay,
  type DragStartEvent,
  KeyboardSensor,
  MouseSensor,
  pointerWithin,
  TouchSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { ItemIcon } from "@/components/shared/ItemIcon";
import { useLanguage } from "@/contexts/LanguageContext";
import type { Tier } from "@/data/enums";
import { tiers } from "@/data/enums";
import type { TierAssignment } from "@/data/types";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { haptic } from "@/lib/haptics";
import { type LayoutMode, TierLayout } from "./TierLayout";
import type { TierGroupConfig, TierItemData } from "./tierTableTypes";

/**
 * Simplified TierTable props - minimal interface for tier list implementations.
 *
 * @typeParam T - The item type (e.g., Character, Weapon)
 * @typeParam K - The group key type (e.g., Element, WeaponType)
 */
interface TierTableProps<T extends TierItemData, K extends string> {
  // Data
  items: T[];
  itemsById: Record<string, T>;
  tierAssignments: TierAssignment;
  tierCustomization: {
    [tier: string]: { displayName?: string; hidden?: boolean };
  };
  onAssignmentsChange: (newAssignments: TierAssignment) => void;

  // Grouping configuration: either groupKey (item key) or getGroupKey (derived from item)
  groups: readonly K[];
  groupKey?: keyof T;
  getGroupKey?: (item: T) => K;
  groupConfig: Record<K, TierGroupConfig>;

  // Translation
  getGroupName: (group: K) => string;
  getItemName: (item: T) => string;

  // Customization
  getTooltip: (item: T) => React.ReactNode;
  filterItem?: (item: T) => boolean;
  getOverlayImage?: (item: T) => string | undefined;
  tableRef?: React.Ref<HTMLDivElement>;
}

export function TierTable<T extends TierItemData, K extends string>({
  items,
  itemsById,
  tierAssignments,
  tierCustomization,
  onAssignmentsChange,
  groups,
  groupKey,
  getGroupKey,
  groupConfig,
  getGroupName,
  getItemName,
  getTooltip,
  filterItem,
  getOverlayImage,
  tableRef,
}: TierTableProps<T, K>) {
  const { t } = useLanguage();

  const getItemGroup = useMemo(
    () => getGroupKey ?? ((item: T) => item[groupKey!] as K),
    [getGroupKey, groupKey]
  );

  // Responsive layout mode: desktop >= 1000px, tablet >= 560px, compact < 560px
  const isDesktop = useMediaQuery("(min-width: 1000px)");
  const isTablet = useMediaQuery("(min-width: 560px)");
  const layoutMode: LayoutMode = isDesktop
    ? "desktop"
    : isTablet
      ? "tablet"
      : "compact";

  // Responsive icon size based on mode and screen width
  const isWideScreen = useMediaQuery("(min-width: 1850px)");
  const iconSize = layoutMode === "compact" ? "sm" : isWideScreen ? "lg" : "md";

  const [activeItem, setActiveItem] = useState<T | null>(null);
  const [localAssignments, setLocalAssignments] =
    useState<typeof tierAssignments>(tierAssignments);

  /**
   * Tap-to-place fallback for touch devices. On a phone the pool sits at the
   * bottom of a long scroll container, so the drop target is usually off
   * screen — dragging to it is impractical. Tapping a card arms it, tapping a
   * tier cell places it. Drag-and-drop is unaffected.
   */
  const isTouch = useMediaQuery("(pointer: coarse)");
  const [pickedId, setPickedId] = useState<string | null>(null);

  // Sync local state with props when not dragging
  useEffect(() => {
    if (!activeItem) {
      setLocalAssignments(tierAssignments);
    }
  }, [tierAssignments, activeItem]);

  // Clear a stale pick when the item leaves the list (filter/tab change).
  useEffect(() => {
    if (pickedId && !itemsById[pickedId]) setPickedId(null);
  }, [pickedId, itemsById]);

  // Debounce ref for drag over updates
  const dragOverTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const mouseSensor = useSensor(MouseSensor, {
    activationConstraint: { distance: 5 },
  });
  const touchSensor = useSensor(TouchSensor, {
    activationConstraint: { delay: 250, tolerance: 8 },
  });
  const keyboardSensor = useSensor(KeyboardSensor, {
    coordinateGetter: sortableKeyboardCoordinates,
  });
  const sensors = useSensors(
    ...(isTouch ? [] : [mouseSensor]),
    touchSensor,
    keyboardSensor
  );

  const allTiers = useMemo(() => {
    return tiers.filter((tier) => !tierCustomization[tier]?.hidden);
  }, [tierCustomization]);

  const itemsPerTier = useMemo(() => {
    const map: { [tier: string]: T[] } = {};

    for (const tier of allTiers) {
      map[tier] = [];
    }

    for (const item of items) {
      if (filterItem && !filterItem(item)) {
        continue;
      }
      const assignment = localAssignments[item.id];
      if (assignment) {
        if (!tierCustomization[assignment.tier]?.hidden) {
          map[assignment.tier].push(item);
        } else {
          map.Pool.push(item);
        }
      } else {
        map.Pool.push(item);
      }
    }

    for (const tier of allTiers) {
      map[tier].sort((a, b) => {
        const assignmentA = localAssignments[a.id];
        const assignmentB = localAssignments[b.id];
        const posA = assignmentA?.position ?? 0;
        const posB = assignmentB?.position ?? 0;
        return posA - posB;
      });
    }

    return map;
  }, [localAssignments, tierCustomization, allTiers, items, filterItem]);

  const isValidDrop = (activeItem: T, overId: string): boolean => {
    if (itemsById[overId]) {
      return getItemGroup(itemsById[overId]) === getItemGroup(activeItem);
    }
    if (overId.includes("-")) {
      const [, group] = overId.split("-");
      return group === getItemGroup(activeItem);
    }
    return false;
  };

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    const item = itemsById[active.id as string];
    if (item) {
      // Touch drags start on a 250ms hold with no visual lead-in; the pulse is
      // what tells the user the item is now attached to their finger.
      haptic("select");
      setActiveItem(item);
    }
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;

    // Clear any pending update
    if (dragOverTimeoutRef.current) {
      clearTimeout(dragOverTimeoutRef.current);
      dragOverTimeoutRef.current = null;
    }

    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    if (activeId === overId) return;

    const activeItemLocal = itemsById[activeId];
    if (!activeItemLocal) return;

    // Check for valid drop target
    if (!isValidDrop(activeItemLocal, overId)) {
      // If invalid, reset preview to original state
      setLocalAssignments(tierAssignments);
      return;
    }

    // Debounce the state update to prevent jitter
    dragOverTimeoutRef.current = setTimeout(() => {
      // Helper to get tier from ID (item or container)
      const getTier = (id: string): Tier => {
        if (itemsById[id]) {
          return localAssignments[id]?.tier || "Pool";
        }
        if (id.includes("-")) {
          return id.split("-")[0] as Tier;
        }
        return "Pool";
      };

      const sourceTier = localAssignments[activeId]?.tier || "Pool";
      const targetTier = getTier(overId);

      setLocalAssignments((prev) => {
        const newAssignments = { ...prev };

        // Get all items in target tier, sorted
        const targetItems = Object.entries(newAssignments)
          .filter(([, val]) => val.tier === targetTier)
          .map(([id, val]) => ({ id, ...val }))
          .sort((a, b) => a.position - b.position);

        // If moving to a new tier
        if (sourceTier !== targetTier) {
          // Find insertion index
          let newIndex = targetItems.length;
          if (itemsById[overId]) {
            const overIndex = targetItems.findIndex((i) => i.id === overId);
            if (overIndex !== -1) {
              newIndex = overIndex;
            }
          }

          // Create new list for target Tier
          const newTargetList = [...targetItems];
          newTargetList.splice(newIndex, 0, {
            id: activeId,
            tier: targetTier,
            position: 0,
          });

          // Update positions
          let targetIndex = 0;
          for (const item of newTargetList) {
            newAssignments[item.id] = {
              tier: targetTier,
              position: targetIndex,
            };
            targetIndex++;
          }

          // Re-index source tier
          if (sourceTier !== "Pool") {
            const sourceItems = Object.entries(newAssignments)
              .filter(([id, val]) => val.tier === sourceTier && id !== activeId)
              .map(([id, val]) => ({ id, ...val }))
              .sort((a, b) => a.position - b.position);
            let sourceIndex = 0;
            for (const item of sourceItems) {
              newAssignments[item.id] = {
                tier: sourceTier,
                position: sourceIndex,
              };
              sourceIndex++;
            }
          }

          return newAssignments;
        }

        // Same tier reordering
        if (sourceTier === targetTier && sourceTier !== "Pool") {
          const oldIndex = targetItems.findIndex((i) => i.id === activeId);
          const newIndex = targetItems.findIndex((i) => i.id === overId);

          if (oldIndex !== -1 && newIndex !== -1 && oldIndex !== newIndex) {
            // Move item
            const [moved] = targetItems.splice(oldIndex, 1);
            targetItems.splice(newIndex, 0, moved);

            // Update positions
            let reorderIndex = 0;
            for (const item of targetItems) {
              newAssignments[item.id] = {
                tier: targetTier,
                position: reorderIndex,
              };
              reorderIndex++;
            }
            return newAssignments;
          }
        }

        return prev;
      });
    }, 20); // 20ms debounce
  };

  // Internal handler for tier assignment - computes new assignments and calls onAssignmentsChange
  const handleTierAssignmentInternal = (
    draggedItemId: string,
    dropTargetItemId: string | null,
    tier: Tier,
    direction: "left" | "right"
  ) => {
    const newAssignments = { ...tierAssignments };

    // 1. Get all items currently in the target tier (excluding the dragged one)
    const targetTierItems = Object.entries(tierAssignments)
      .filter(
        ([id, assignment]) => assignment.tier === tier && id !== draggedItemId
      )
      .map(([id, assignment]) => ({ id, ...assignment }))
      .sort((a, b) => a.position - b.position);

    // 2. Determine insertion index
    let insertIndex = targetTierItems.length; // Default to end

    if (dropTargetItemId) {
      const targetIndex = targetTierItems.findIndex(
        (item) => item.id === dropTargetItemId
      );
      if (targetIndex !== -1) {
        if (direction === "left") {
          insertIndex = targetIndex;
        } else {
          insertIndex = targetIndex + 1;
        }
      }
    } else {
      // If dropping on empty container or specifically requesting end
      if (direction === "left") insertIndex = 0;
    }

    // 3. Insert dragged item
    targetTierItems.splice(insertIndex, 0, {
      id: draggedItemId,
      tier: tier,
      position: 0, // Placeholder, will be updated
    });

    // 4. Re-assign positions for the entire tier
    let positionIndex = 0;
    for (const item of targetTierItems) {
      newAssignments[item.id] = { tier, position: positionIndex };
      positionIndex++;
    }

    onAssignmentsChange(newAssignments);

    // Show toast notification
    const movedItem = itemsById[draggedItemId];
    if (movedItem) {
      const itemName = getItemName(movedItem);
      const tierLabel = tierCustomization[tier]?.displayName || t.tier(tier);
      toast.success(t.format("messages.itemMoved", itemName, tierLabel), {
        duration: 2000,
      });
    }
  };

  // Internal handler for removing from tiers - computes new assignments and calls onAssignmentsChange
  const handleRemoveFromTiersInternal = (itemId: string) => {
    const newAssignments = { ...tierAssignments };
    const oldAssignment = tierAssignments[itemId];
    const item = itemsById[itemId];
    if (!item) return;

    if (oldAssignment) {
      const itemGroup = getItemGroup(item);
      const groupItems = Object.entries(tierAssignments)
        .filter(([id, assignment]) => {
          const otherItem = itemsById[id];
          return (
            otherItem &&
            getItemGroup(otherItem) === itemGroup &&
            assignment.tier === oldAssignment.tier
          );
        })
        .map(([id, assignment]) => ({
          id,
          position: assignment.position,
        }))
        .sort((a, b) => a.position - b.position);

      delete newAssignments[item.id];

      // Re-position remaining items in the tier
      let newPosition = 0;
      for (const groupItem of groupItems) {
        if (groupItem.id !== item.id) {
          newAssignments[groupItem.id] = {
            tier: oldAssignment.tier,
            position: newPosition,
          };
          newPosition++;
        }
      }
    } else {
      delete newAssignments[itemId];
    }

    onAssignmentsChange(newAssignments);

    // Show toast notification for removal
    const itemName = getItemName(item);
    toast.success(t.format("messages.itemRemoved", itemName), {
      duration: 2000,
    });
  };

  // Use internal handlers
  const onTierAssignment = handleTierAssignmentInternal;
  const onRemoveFromTiers = handleRemoveFromTiersInternal;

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

  const handleDragEnd = (event: DragEndEvent) => {
    // Clear any pending update
    if (dragOverTimeoutRef.current) {
      clearTimeout(dragOverTimeoutRef.current);
      dragOverTimeoutRef.current = null;
    }

    const { active, over } = event;
    setActiveItem(null);

    if (!over) return; // No drop target
    haptic("commit");

    const activeId = active.id as string;
    const overId = over.id as string;
    const activeItemLocal = itemsById[activeId];

    if (!activeItemLocal) return;

    // Validate drop target again
    if (!isValidDrop(activeItemLocal, overId)) {
      // Invalid drop, do nothing
      setLocalAssignments(tierAssignments);
      return;
    }

    const finalAssignment = localAssignments[activeId];

    if (!finalAssignment) {
      // Should be in pool or not assigned
      onRemoveFromTiers(activeId);
      return;
    }

    const { tier, position } = finalAssignment;

    if (tier === "Pool") {
      onRemoveFromTiers(activeId);
      return;
    }

    // Find the neighbor to anchor the drop
    const neighbor = Object.entries(localAssignments).find(
      (entry) => entry[1].tier === tier && entry[1].position === position + 1
    );

    if (neighbor) {
      onTierAssignment(activeId, neighbor[0], tier, "left");
    } else {
      // No neighbor after, so we are at the end
      onTierAssignment(activeId, null, tier, "right");
    }
  };

  const renderPreview = (item: T) => (
    <ItemIcon
      imagePath={item.imagePath}
      rarity={item.rarity}
      size={iconSize}
      weaponTypeBadge={getOverlayImage?.(item)}
    />
  );

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={pointerWithin}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      // Dragging a pool card to a far tier needs the pane to scroll
      // underneath. @dnd-kit enables this by default; make the intent
      // explicit so a future refactor cannot silently drop it (plan 4.4-2).
      autoScroll={{ layoutShiftCompensation: false }}
    >
      <div className="flex flex-col h-full">
        <div className="relative flex-1 h-full overflow-hidden">
          {layoutMode === "desktop" ? (
            // Desktop View - needs wrapper for padding and scroll
            <div className="h-full p-4 overflow-y-auto">
              <TierLayout
                ref={tableRef}
                mode={layoutMode}
                iconSize={iconSize}
                allTiers={allTiers}
                groups={groups}
                itemsPerTier={itemsPerTier}
                tierCustomization={tierCustomization}
                getItemGroup={getItemGroup}
                groupConfig={groupConfig}
                getGroupName={getGroupName}
                getItemName={getItemName}
                getTooltip={getTooltip}
                getOverlayImage={getOverlayImage}
                selectedItemId={pickedId}
                onSelectItem={isTouch ? handleSelectItem : undefined}
                onPlaceInTier={isTouch ? handlePlaceInTier : undefined}
              />
            </div>
          ) : (
            // Tablet/Compact View - TierLayout handles its own scroll
            <div className="h-full">
              <TierLayout
                mode={layoutMode}
                iconSize={iconSize}
                allTiers={allTiers}
                groups={groups}
                itemsPerTier={itemsPerTier}
                tierCustomization={tierCustomization}
                getItemGroup={getItemGroup}
                groupConfig={groupConfig}
                getGroupName={getGroupName}
                getItemName={getItemName}
                getTooltip={getTooltip}
                getOverlayImage={getOverlayImage}
                selectedItemId={pickedId}
                onSelectItem={isTouch ? handleSelectItem : undefined}
                onPlaceInTier={isTouch ? handlePlaceInTier : undefined}
              />
            </div>
          )}

          {/* Tap-to-place hint bar */}
          {isTouch && pickedId && itemsById[pickedId] && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-40 flex justify-center p-3">
              <div className="pointer-events-auto flex items-center gap-3 rounded-full border border-primary/40 bg-background/95 px-4 py-2 shadow-lg backdrop-blur">
                <ItemIcon
                  imagePath={itemsById[pickedId].imagePath}
                  rarity={itemsById[pickedId].rarity}
                  size="xs"
                  weaponTypeBadge={getOverlayImage?.(itemsById[pickedId])}
                />
                <span className="text-xs text-muted-foreground">
                  {t.format(
                    "messages.tapToPlaceHint",
                    getItemName(itemsById[pickedId])
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => setPickedId(null)}
                  className="min-h-11 px-2 text-xs font-medium text-primary"
                >
                  {t.ui("common.cancel")}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <DragOverlay dropAnimation={{ duration: 200 }}>
        {activeItem ? renderPreview(activeItem) : null}
      </DragOverlay>
    </DndContext>
  );
}
