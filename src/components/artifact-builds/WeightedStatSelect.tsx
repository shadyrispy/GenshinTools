import { Plus } from "lucide-react";
import { memo, useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  LightweightSelect,
  LightweightSelectContent,
  LightweightSelectItem,
  LightweightSelectTrigger,
  LightweightSelectValue,
} from "@/components/ui/lightweight-select";
import {
  WeightedSelect,
  WeightedSelectContent,
  WeightedSelectItem,
  WeightedSelectTrigger,
  WeightedSelectValue,
} from "@/components/ui/weighted-select";
import { useLanguage } from "@/contexts/LanguageContext";
import { cn } from "@/lib/utils";

/** Generic weighted stat item — works for both substats and main stats. */
type WeightedItem = { stat: string; weight: number };

interface WeightedStatSelectProps {
  values: WeightedItem[];
  onValuesChange: (values: WeightedItem[]) => void;
  options: readonly string[]; // All available stats
  maxLength: number;
  label?: string;
  compact?: boolean;
  weightPresets?: number[];
}

// Helper to sort weights descending
const sortWeights = (items: WeightedItem[]) => {
  return [...items].sort((a, b) => b.weight - a.weight);
};

interface WeightedStatItemProps {
  item: WeightedItem;
  onUpdate: (newItem: WeightedItem | null) => void; // null to remove
  availableOptions: string[];
  weightPresets?: number[];
  compact?: boolean;
}

function WeightedStatItem({
  item,
  onUpdate,
  availableOptions,
  weightPresets,
  compact,
}: WeightedStatItemProps) {
  const { t } = useLanguage();

  const handleStatChange = (newStat: string) => {
    if (newStat === "__DESELECT__") {
      onUpdate(null);
    } else {
      onUpdate({ ...item, stat: newStat });
    }
  };

  const handleWeightChange = (newWeight: number) => {
    onUpdate({ ...item, weight: newWeight });
  };

  // Both layouts now give the chip a fixed-width column, so the label can no
  // longer push its neighbours around and `truncate` handles the overflow.
  const statLabel = t.statShort(item.stat);

  return (
    <WeightedSelect value={item.stat} onValueChange={handleStatChange}>
      <WeightedSelectTrigger
        className={compact ? "w-full min-w-0" : "min-w-[3.5rem]"}
        weight={item.weight}
        onWeightChange={handleWeightChange}
        weightLabel={t.ui("scoreExplanation.weight.title")}
        weightPresets={weightPresets}
        decreaseLabel={t.ui("common.decrease")}
        increaseLabel={t.ui("common.increase")}
      >
        <WeightedSelectValue className="truncate">
          {statLabel}
        </WeightedSelectValue>
      </WeightedSelectTrigger>
      <WeightedSelectContent>
        <WeightedSelectItem
          value="__DESELECT__"
          className="text-muted-foreground text-xs"
        >
          {t.ui("buildCard.deselect")}
        </WeightedSelectItem>
        {availableOptions.map((option) => (
          <WeightedSelectItem key={option} value={option} className="text-sm">
            {t.stat(option)}
          </WeightedSelectItem>
        ))}
      </WeightedSelectContent>
    </WeightedSelect>
  );
}

function WeightedStatSelectComponent({
  values,
  onValuesChange,
  options,
  maxLength,
  label,
  compact = false,
  weightPresets,
}: WeightedStatSelectProps) {
  const { t } = useLanguage();
  const [isAdding, setIsAdding] = useState(false);

  const handleAddItem = useCallback(
    (stat: string) => {
      if (stat === "__DESELECT__") {
        setIsAdding(false);
        return;
      }

      // Default weight logic: use last item's weight, or 100
      const lastWeight =
        values.length > 0 ? values[values.length - 1].weight : 100;

      const newItem: WeightedItem = {
        stat,
        weight: lastWeight,
      };

      // Append then sort
      const newValues = [...values, newItem];
      onValuesChange(sortWeights(newValues));
      setIsAdding(false);
    },
    [values, onValuesChange]
  );

  // Available options for a specific item (exclude other selected stats)
  const getAvailableOptions = useCallback(
    (currentStat?: string) => {
      const selectedStats = values.map((v) => v.stat);
      return options.filter(
        (opt) => opt === currentStat || !selectedStats.includes(opt)
      );
    },
    [values, options]
  );

  const handleUpdateItem = useCallback(
    (index: number, newItem: WeightedItem | null) => {
      if (newItem === null) {
        // Remove
        const newValues = values.filter((_, i) => i !== index);
        onValuesChange(newValues);
      } else {
        // Update
        const newValues = [...values];
        newValues[index] = newItem;
        // Re-sort descending by weight
        onValuesChange(sortWeights(newValues));
      }
    },
    [values, onValuesChange]
  );

  const canAddMore =
    values.length < maxLength && getAvailableOptions().length > 0;

  return (
    <div
      className={cn(
        "min-w-0",
        label && (compact ? "space-y-0.5" : "space-y-1")
      )}
    >
      {label && (
        <div className="flex items-center gap-1">
          <Label
            className={cn(
              "font-medium text-muted-foreground select-none whitespace-nowrap",
              // A full-width row has room for the normal label size; the old
              // 10px was a symptom of the cramped 3-column layout.
              "text-xs"
            )}
          >
            {label}
          </Label>
          {canAddMore && !isAdding && (
            <Button
              variant="ghost"
              size="sm"
              aria-label={`${t.ui("triage.addCustomFlex")} ${label}`}
              onClick={() => setIsAdding(true)}
              className={cn(
                "p-0 text-primary/70 hover:text-primary bg-primary/5 hover:bg-primary/10 transition-transform hover:scale-[1.2]",
                // 20px is unhittable with a thumb.
                compact ? "h-9 w-9" : "h-5 w-5"
              )}
            >
              <Plus className={compact ? "w-4 h-4" : "w-3.5 h-3.5"} />
            </Button>
          )}
        </div>
      )}
      {/*
        Compact (below `sm`) lays the chips out in two fixed columns instead of
        wrapping a flex row. Wrapping inside a 3-column parent squeezed each
        chip to ~110px, which is why the stat label had to be shortened to two
        glyphs. Two columns of a full-width card give ~170px per chip, so the
        readable short label fits and the weight button keeps its 44px.
      */}
      <div
        className={cn(
          "min-h-8",
          compact
            ? "grid grid-cols-2 gap-1.5 items-center"
            : "flex items-center gap-1 flex-wrap"
        )}
      >
        {values.map((item, index) => (
          <WeightedStatItem
            key={item.stat}
            item={item}
            onUpdate={(newItem) => handleUpdateItem(index, newItem)}
            availableOptions={getAvailableOptions(item.stat)}
            weightPresets={weightPresets}
            compact={compact}
          />
        ))}

        {isAdding && (
          <div className="h-8 rounded-md bg-muted/40 border border-border/50 flex items-center px-0">
            <LightweightSelect
              value=""
              onValueChange={handleAddItem}
              defaultOpen={true}
              onOpenChange={(open) => !open && setIsAdding(false)}
            >
              <LightweightSelectTrigger className="border-none bg-transparent h-full px-2 text-sm focus:ring-0 w-24">
                <LightweightSelectValue placeholder="   " />
              </LightweightSelectTrigger>
              <LightweightSelectContent>
                {getAvailableOptions().map((option) => (
                  <LightweightSelectItem
                    key={option}
                    value={option}
                    className="text-sm"
                  >
                    {t.stat(option)}
                  </LightweightSelectItem>
                ))}
              </LightweightSelectContent>
            </LightweightSelect>
          </div>
        )}

        {!label && !isAdding && canAddMore && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsAdding(true)}
            className="h-6 w-6 rounded-full border border-dashed border-border/60 p-0 text-muted-foreground hover:text-foreground hover:border-border hover:bg-muted/20"
          >
            <Plus className="w-4 h-4" />
          </Button>
        )}
      </div>
    </div>
  );
}

export const WeightedStatSelect = memo(WeightedStatSelectComponent);
