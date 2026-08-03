import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { memo } from "react";
import { ItemIcon } from "@/components/shared/ItemIcon";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { TierItemData } from "./tierTableTypes";

interface TierItemProps<T extends TierItemData> {
  item: T;
  tier: string;
  /** The group value for this item (e.g., "Pyro" for element, "Sword" for weapon type) */
  groupValue: string;
  disabled?: boolean;
  alt: string;
  /** Optional image path for overlay badge (e.g., weapon type icon) */
  overlayImage?: string;
  tooltip?: React.ReactNode;
  /** Icon size variant */
  size?: "sm" | "md" | "lg" | "xl";
  /** Highlighted as the pending pick in tap-to-place mode */
  selected?: boolean;
  /** Tap handler for tap-to-place mode (touch devices) */
  onSelect?: () => void;
}

function TierItemComponent<T extends TierItemData>({
  item,
  tier,
  groupValue,
  disabled,
  alt,
  overlayImage,
  tooltip,
  size = "lg",
  selected,
  onSelect,
}: TierItemProps<T>) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: item.id,
    data: {
      itemId: item.id,
      tier: tier,
      group: groupValue,
    },
    disabled: disabled,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 1000 : "auto",
    opacity: isDragging ? 0.5 : 1,
  };

  const content = (
    <ItemIcon
      imagePath={item.imagePath}
      rarity={item.rarity}
      size={size}
      weaponTypeBadge={overlayImage}
      alt={alt}
    />
  );

  const renderItemContent = () => {
    // If dragging, return content without tooltip
    if (isDragging) {
      return content;
    }

    // Wrap with tooltip if provided
    if (tooltip) {
      return (
        <Tooltip disableHoverableContent>
          <TooltipTrigger asChild>{content}</TooltipTrigger>
          <TooltipContent
            side="right"
            sideOffset={10}
            className="p-0 border-0 bg-transparent shadow-none"
          >
            {tooltip}
          </TooltipContent>
        </Tooltip>
      );
    }

    return content;
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={cn(
        "cursor-grab active:cursor-grabbing",
        "hover:scale-105",
        // Required for @dnd-kit's TouchSensor. Without it the browser treats
        // the touchmove as a scroll, fires pointercancel, and the drag never
        // starts — which is why pool cards could not be dragged on a phone.
        "touch-none select-none [-webkit-touch-callout:none]",
        // A 4px frame turns the 48px compact icon into a 56×56 touch target
        // (Apple HIG floor + plan 4.4-4). Desktop keeps the raw icon size so
        // flex-wrap line breaks and drag measurements stay unchanged.
        "max-sm:p-1",
        selected &&
          "ring-2 ring-primary ring-offset-2 ring-offset-background rounded-md",
        disabled && "opacity-50 cursor-not-allowed"
      )}
      data-item-id={item.id}
      data-selected={selected || undefined}
      onClick={
        onSelect
          ? (e) => {
              // Arm/disarm only, never bubble to the cell's tap-to-place
              // handler: tapping an item inside a target cell would otherwise
              // both place it AND re-arm a fresh pick (4.4-3 double-fire).
              e.stopPropagation();
              onSelect();
            }
          : undefined
      }
    >
      {renderItemContent()}
    </div>
  );
}

// Memoize to prevent re-renders - TierItem is rendered 100+ times in the grid
export const TierItem = memo(TierItemComponent) as typeof TierItemComponent;
