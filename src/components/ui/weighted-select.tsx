import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown, Minus, Plus } from "lucide-react";
import * as React from "react";
import { useState } from "react";

/** Tap increment for the weight stepper. 1% steps are unusable with a thumb. */
const WEIGHT_STEP = 5;
const WEIGHT_MIN = 1;
const WEIGHT_MAX = 100;

// Forked primitives from LightweightSelect, simplified for specific use case
const WeightedSelectPrimitive = SelectPrimitive.Root;
const WeightedSelectGroup = SelectPrimitive.Group;
const WeightedSelectValue = SelectPrimitive.Value;

const WeightedSelectTrigger = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger> & {
    weight: number;
    onWeightChange: (val: number) => void;
    weightLabel?: string;
    weightPresets?: number[];
    /** Aria labels for the stepper. Defaults match `weightLabel`'s convention. */
    decreaseLabel?: string;
    increaseLabel?: string;
  }
>(({ className, children, weight, onWeightChange, weightLabel = "Weight", weightPresets = [50, 75, 90, 100], decreaseLabel = "Decrease", increaseLabel = "Increase", ...props }, ref) => {
  const [popoverOpen, setPopoverOpen] = useState(false);

  // Stop propagation to prevent selecting the select trigger when clicking weight
  const handleWeightClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setPopoverOpen(true);
  };

  const currentPercent = Math.round(weight);

  // Snap to the step grid so repeated taps from an off-grid value (e.g. 73
  // loaded from a preset) still land on round numbers.
  const stepWeight = (direction: 1 | -1) => {
    const snapped =
      direction > 0
        ? Math.floor(currentPercent / WEIGHT_STEP) * WEIGHT_STEP + WEIGHT_STEP
        : Math.ceil(currentPercent / WEIGHT_STEP) * WEIGHT_STEP - WEIGHT_STEP;
    onWeightChange(Math.min(WEIGHT_MAX, Math.max(WEIGHT_MIN, snapped)));
  };

  const getWeightColor = (val: number) => {
    if (val === 100) return "text-amber-500 font-bold";
    if (val >= 75) return "text-amber-400";
    if (val >= 50) return "text-amber-200";
    if (val >= 25) return "text-foreground";
    return "text-muted-foreground";
  };

  return (
    <div
      className={cn(
        // 28px is fine for a mouse but far below the comfortable touch target,
        // so the whole chip grows to the 44px floor below `sm`.
        "flex h-7 max-sm:h-11 items-center rounded-md border border-input shadow-sm ring-offset-background focus-within:ring-1 focus-within:ring-ring hover:brightness-110 transition-all",
        // Gradient background
        "bg-gradient-select",
        className
      )}
    >
      <SelectPrimitive.Trigger
        ref={ref}
        className={cn(
          "flex-1 min-w-0 flex h-full items-center justify-between whitespace-nowrap bg-transparent px-2 py-1 text-sm placeholder:text-muted-foreground focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 [&>span]:line-clamp-1 [&>span]:min-w-0 hover:bg-white/5 transition-colors rounded-l-md"
        )}
        {...props}
      >
        {children}
      </SelectPrimitive.Trigger>

      {/* Vertical Divider */}
      <div className="h-4 max-sm:h-6 w-px bg-white/10 mx-0.5" />

      {/* Weight Trigger */}
      <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            onClick={handleWeightClick}
            className={cn(
              // Weight is the most-tapped affordance on this chip — give it a
              // 44px-wide hit area on touch viewports.
              "h-full px-1.5 max-sm:px-2 flex items-center justify-center text-xs max-sm:text-sm font-mono transition-colors hover:bg-white/10 rounded-r-md min-w-[2rem] max-sm:min-w-11",
              getWeightColor(weight)
            )}
          >
            {currentPercent}
          </button>
        </PopoverTrigger>
        <PopoverContent
          className="w-64 p-4 bg-slate-950 border-slate-800 shadow-xl"
          side="bottom"
          align="end"
        >
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm font-semibold text-slate-400 uppercase tracking-wider">
                {weightLabel}
              </span>
              <div className="flex items-baseline gap-0.5">
                <span className="text-lg font-bold text-amber-100 font-mono">
                  {currentPercent}
                </span>
                <span className="text-xs text-muted-foreground">%</span>
              </div>
            </div>

            {/*
              Stepper flanks the slider: dragging a 1%-step thumb to an exact
              value with a thumb is guesswork, so −/+ give a deterministic way
              in. Both buttons clear 44px on touch.
            */}
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="icon"
                variant="outline"
                aria-label={decreaseLabel}
                disabled={currentPercent <= WEIGHT_MIN}
                onClick={() => stepWeight(-1)}
                className="size-8 max-sm:size-11 shrink-0 border-slate-700 hover:bg-slate-800 hover:text-white"
              >
                <Minus className="size-4" />
              </Button>
              <Slider
                value={[weight]}
                min={WEIGHT_MIN}
                max={WEIGHT_MAX}
                step={1}
                onValueChange={([val]) => onWeightChange(val)}
                className="flex-1 [&_.bg-primary]:bg-amber-500"
              />
              <Button
                type="button"
                size="icon"
                variant="outline"
                aria-label={increaseLabel}
                disabled={currentPercent >= WEIGHT_MAX}
                onClick={() => stepWeight(1)}
                className="size-8 max-sm:size-11 shrink-0 border-slate-700 hover:bg-slate-800 hover:text-white"
              >
                <Plus className="size-4" />
              </Button>
            </div>

            <div className="flex justify-between gap-1">
              {weightPresets.map((preset) => (
                <Button
                  key={preset}
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    onWeightChange(preset);
                    // setPopoverOpen(false); // keep open for tweaking
                  }}
                  className={cn(
                    "h-8 max-sm:h-11 flex-1 text-xs px-0 border-slate-700 hover:bg-slate-800 hover:text-white transition-colors",
                    weight === preset &&
                      "bg-amber-500/20 text-amber-100 border-amber-500/50"
                  )}
                >
                  {preset}
                </Button>
              ))}
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
});
WeightedSelectTrigger.displayName = SelectPrimitive.Trigger.displayName;

const WeightedSelectContent = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Content>
>(({ className, children, position = "popper", ...props }, ref) => (
  <SelectPrimitive.Portal>
    <SelectPrimitive.Content
      ref={ref}
      className={cn(
        "relative z-50 max-h-96 min-w-[8rem] overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-md data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2",
        position === "popper" &&
          "data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1",
        className
      )}
      position={position}
      onWheel={(e) => e.stopPropagation()}
      {...props}
    >
      <SelectPrimitive.Viewport
        className={cn(
          "p-1",
          position === "popper" &&
            "h-[var(--radix-select-trigger-height)] w-full min-w-[var(--radix-select-trigger-width)]"
        )}
      >
        {children}
      </SelectPrimitive.Viewport>
    </SelectPrimitive.Content>
  </SelectPrimitive.Portal>
));
WeightedSelectContent.displayName = SelectPrimitive.Content.displayName;

const WeightedSelectItem = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Item>
>(({ className, children, ...props }, ref) => (
  <SelectPrimitive.Item
    ref={ref}
    className={cn(
      "relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
      className
    )}
    {...props}
  >
    <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
      <SelectPrimitive.ItemIndicator>
        <Check className="h-4 w-4" />
      </SelectPrimitive.ItemIndicator>
    </span>
    <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
  </SelectPrimitive.Item>
));
WeightedSelectItem.displayName = SelectPrimitive.Item.displayName;

export {
  WeightedSelectPrimitive as WeightedSelect,
  WeightedSelectGroup,
  WeightedSelectValue,
  WeightedSelectTrigger,
  WeightedSelectContent,
  WeightedSelectItem,
};
